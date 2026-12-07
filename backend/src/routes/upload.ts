import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAdmin } from '../middleware/auth';
import { validateUploadedFileMagic, type AllowedImageOrPdfMime } from '../lib/fileMagic';

const router = Router();

// Pastikan direktori uploads tersedia (mendukung UPLOAD_DIR eksternal untuk Hostinger/production)
const uploadsDir = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Daftar MIME yang diizinkan (SVG ditolak untuk mencegah Stored XSS / active content)
const PUBLIC_ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

const MAGIC_ALLOWED_LIST: readonly AllowedImageOrPdfMime[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    // Jangan pernah pakai ekstensi dari file.originalname; ambil dari allowlist MIME
    const ext = PUBLIC_ALLOWED_MIMES[file.mimetype] || '.bin';
    const cleanBaseName = path
      .basename(file.originalname, path.extname(file.originalname))
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 30);
    const uniqueSuffix = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    cb(null, `${cleanBaseName || 'file'}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  if (Object.prototype.hasOwnProperty.call(PUBLIC_ALLOWED_MIMES, file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Hanya file gambar (JPEG, PNG, WEBP, GIF) atau PDF yang diperbolehkan'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

function safeUnlink(filePath: string) {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // ignore cleanup error
  }
}

// POST /api/upload — unggah satu media publik (khusus admin Web Profile & superadmin)
router.post('/', ...requireAdmin, (req: Request, res: Response): void => {
  upload.single('file')(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ success: false, message: 'Ukuran file maksimal 10MB' });
        return;
      }
      res.status(400).json({ success: false, message: err.message });
      return;
    } else if (err) {
      res.status(400).json({ success: false, message: (err as Error).message || 'Gagal mengunggah file' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
      return;
    }

    // Verifikasi magic bytes file aktual di disk
    const detected = validateUploadedFileMagic(req.file.path, MAGIC_ALLOWED_LIST);
    if (!detected) {
      safeUnlink(req.file.path);
      res.status(400).json({
        success: false,
        message: 'Isi file tidak cocok dengan format JPEG, PNG, WEBP, GIF, atau PDF yang valid',
      });
      return;
    }

    // Pastikan ekstensi di disk selaras dengan hasil deteksi magic bytes
    let finalFilename = req.file.filename;
    if (path.extname(finalFilename).toLowerCase() !== detected.ext) {
      const renamed = `${finalFilename.slice(0, -path.extname(finalFilename).length)}${detected.ext}`;
      const newPath = path.join(uploadsDir, renamed);
      try {
        fs.renameSync(req.file.path, newPath);
        finalFilename = renamed;
      } catch {
        safeUnlink(req.file.path);
        res.status(500).json({ success: false, message: 'Gagal memproses file yang diunggah' });
        return;
      }
    }

    res.json({
      success: true,
      message: 'File berhasil diunggah',
      data: {
        url: `/uploads/${finalFilename}`,
        filename: finalFilename,
        mimetype: detected.mime,
        size: req.file.size,
      },
    });
  });
});

export default router;
