import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { Request } from 'express';

// Direktori penyimpanan PRIVAT untuk berkas pendaftar & bukti transfer (TIDAK di-expose via express.static)
// Mendukung PRIVATE_UPLOAD_DIR eksternal agar tidak terhapus saat redeploy Git di Hostinger
export const PSMB_PRIVATE_DIR = process.env.PRIVATE_UPLOAD_DIR
  ? path.resolve(process.env.PRIVATE_UPLOAD_DIR)
  : path.resolve(__dirname, '../../private_uploads/psmb');

if (!fs.existsSync(PSMB_PRIVATE_DIR)) {
  fs.mkdirSync(PSMB_PRIVATE_DIR, { recursive: true });
}

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(PSMB_PRIVATE_DIR)) {
      fs.mkdirSync(PSMB_PRIVATE_DIR, { recursive: true });
    }
    cb(null, PSMB_PRIVATE_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIMES[file.mimetype] || '.bin';
    const randomName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, randomName);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (Object.prototype.hasOwnProperty.call(ALLOWED_MIMES, file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format file harus berupa JPG, PNG, WEBP, atau PDF'));
  }
};

export const psmbPrivateUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maksimal 5MB per berkas/bukti transfer
  },
});

/** Resolve path file privat dengan proteksi path traversal. */
export function resolvePrivateFile(storedFilename: string | null | undefined): string | null {
  if (!storedFilename) return null;
  const safeName = path.basename(storedFilename);
  const fullPath = path.resolve(PSMB_PRIVATE_DIR, safeName);
  const rootWithSep = PSMB_PRIVATE_DIR.endsWith(path.sep) ? PSMB_PRIVATE_DIR : `${PSMB_PRIVATE_DIR}${path.sep}`;
  if (!fullPath.startsWith(rootWithSep)) return null;
  return fullPath;
}

/** Hapus file privat di disk secara aman (diam bila file sudah tidak ada). */
export function removePrivateFile(storedFilename: string | null | undefined): void {
  const fullPath = resolvePrivateFile(storedFilename);
  if (!fullPath) return;
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  } catch {
    // Abaikan error IO saat cleanup agar tidak menggagalkan transaksi utama
  }
}

/** Generate kode akses 10 karakter (tanpa huruf ambigu I/O/0/1; ~50-bit entropi) untuk tracking & upload susulan. */
export function generateAccessCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const length = 10;
  const bytes = crypto.randomBytes(length);
  let code = '';
  for (let i = 0; i < length; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

/** Format nomor pendaftaran unik, misal: PSMB-2627-0042 */
export function formatRegistrationNumber(tahunAjaran: string | null | undefined, id: number): string {
  const digits = (tahunAjaran || '').match(/\d{4}/g);
  const yearCode =
    digits && digits.length >= 2
      ? `${digits[0].slice(-2)}${digits[1].slice(-2)}`
      : String(new Date().getFullYear());
  return `PSMB-${yearCode}-${String(id).padStart(4, '0')}`;
}

/** Format nomor kwitansi pembayaran lunas, misal: KW-PSMB-2026-0042 */
export function formatReceiptNumber(registrationId: number): string {
  const year = new Date().getFullYear();
  return `KW-PSMB-${year}-${String(registrationId).padStart(4, '0')}`;
}
