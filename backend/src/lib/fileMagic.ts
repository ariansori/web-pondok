import fs from 'fs';

export type AllowedImageOrPdfMime =
  | 'image/jpeg'
  | 'image/png'
  | 'image/webp'
  | 'image/gif'
  | 'application/pdf';

export interface DetectedFileType {
  mime: AllowedImageOrPdfMime;
  ext: '.jpg' | '.png' | '.webp' | '.gif' | '.pdf';
}

/**
 * Deteksi tipe file dari magic bytes (header biner aktual di disk),
 * bukan dari header Content-Type atau ekstensi nama file kiriman klien.
 */
export function detectMagicFileType(filePath: string): DetectedFileType | null {
  let fd: number | null = null;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0) return null;

    const header = Buffer.alloc(16);
    fd = fs.openSync(filePath, 'r');
    const bytesRead = fs.readSync(fd, header, 0, header.length, 0);
    if (bytesRead < 4) return null;

    // JPEG: FF D8 FF
    if (header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff) {
      return { mime: 'image/jpeg', ext: '.jpg' };
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytesRead >= 8 &&
      header[0] === 0x89 &&
      header[1] === 0x50 &&
      header[2] === 0x4e &&
      header[3] === 0x47 &&
      header[4] === 0x0d &&
      header[5] === 0x0a &&
      header[6] === 0x1a &&
      header[7] === 0x0a
    ) {
      return { mime: 'image/png', ext: '.png' };
    }

    // WEBP: RIFF....WEBP
    if (
      bytesRead >= 12 &&
      header.subarray(0, 4).toString('ascii') === 'RIFF' &&
      header.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { mime: 'image/webp', ext: '.webp' };
    }

    // GIF: GIF87a or GIF89a
    if (bytesRead >= 6) {
      const gifHeader = header.subarray(0, 6).toString('ascii');
      if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
        return { mime: 'image/gif', ext: '.gif' };
      }
    }

    // PDF: %PDF-
    if (bytesRead >= 5 && header.subarray(0, 5).toString('ascii') === '%PDF-') {
      return { mime: 'application/pdf', ext: '.pdf' };
    }

    return null;
  } catch {
    return null;
  } finally {
    if (fd !== null) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Validasi magic bytes terhadap daftar MIME yang diizinkan.
 * Mengembalikan metadata tipe terverifikasi atau null jika tidak cocok / korup.
 */
export function validateUploadedFileMagic(
  filePath: string,
  allowedMimes: readonly AllowedImageOrPdfMime[],
): DetectedFileType | null {
  const detected = detectMagicFileType(filePath);
  if (!detected) return null;
  if (!allowedMimes.includes(detected.mime)) return null;
  return detected;
}

/**
 * Sanitasi nama file untuk header Content-Disposition agar bebas karakter kontrol/CRLF/quote.
 */
export function sanitizeDownloadFilename(name: string | null | undefined, fallback = 'file'): string {
  const cleaned = String(name || '')
    .replace(/[\r\n\0"\\\/<>:|?*]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim()
    .slice(0, 180);
  return cleaned || fallback;
}
