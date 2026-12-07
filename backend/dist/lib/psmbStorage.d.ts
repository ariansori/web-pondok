import multer from 'multer';
export declare const PSMB_PRIVATE_DIR: string;
export declare const psmbPrivateUpload: multer.Multer;
/** Resolve path file privat dengan proteksi path traversal. */
export declare function resolvePrivateFile(storedFilename: string | null | undefined): string | null;
/** Hapus file privat di disk secara aman (diam bila file sudah tidak ada). */
export declare function removePrivateFile(storedFilename: string | null | undefined): void;
/** Generate kode akses 10 karakter (tanpa huruf ambigu I/O/0/1; ~50-bit entropi) untuk tracking & upload susulan. */
export declare function generateAccessCode(): string;
/** Format nomor pendaftaran unik, misal: PSMB-2627-0042 */
export declare function formatRegistrationNumber(tahunAjaran: string | null | undefined, id: number): string;
/** Format nomor kwitansi pembayaran lunas, misal: KW-PSMB-2026-0042 */
export declare function formatReceiptNumber(registrationId: number): string;
//# sourceMappingURL=psmbStorage.d.ts.map