export type AllowedImageOrPdfMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'application/pdf';
export interface DetectedFileType {
    mime: AllowedImageOrPdfMime;
    ext: '.jpg' | '.png' | '.webp' | '.gif' | '.pdf';
}
/**
 * Deteksi tipe file dari magic bytes (header biner aktual di disk),
 * bukan dari header Content-Type atau ekstensi nama file kiriman klien.
 */
export declare function detectMagicFileType(filePath: string): DetectedFileType | null;
/**
 * Validasi magic bytes terhadap daftar MIME yang diizinkan.
 * Mengembalikan metadata tipe terverifikasi atau null jika tidak cocok / korup.
 */
export declare function validateUploadedFileMagic(filePath: string, allowedMimes: readonly AllowedImageOrPdfMime[]): DetectedFileType | null;
/**
 * Sanitasi nama file untuk header Content-Disposition agar bebas karakter kontrol/CRLF/quote.
 */
export declare function sanitizeDownloadFilename(name: string | null | undefined, fallback?: string): string;
//# sourceMappingURL=fileMagic.d.ts.map