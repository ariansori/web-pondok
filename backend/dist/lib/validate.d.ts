import { Response } from 'express';
/** Ambil string dari input bebas: trim dan potong sesuai batas. Selain string → ''. */
export declare const text: (value: unknown, max?: number) => string;
/** Type guard: nilai harus salah satu dari daftar. */
export declare const isOneOf: <T extends readonly string[]>(list: T, value: unknown) => value is T[number];
/** Kirim response error seragam: { success: false, message }. */
export declare const fail: (res: Response, status: number, message: string) => void;
/** ID dari parameter URL: bilangan bulat positif, selain itu null. */
export declare const parseId: (value: string) => number | null;
/** Hanya http/https. Menolak javascript:, data:, dan skema lain yang bisa dipakai untuk XSS. */
export declare const isHttpUrl: (value: string) => boolean;
/**
 * URL media/lampiran aman: path relatif lokal (/uploads/... atau /images/...) atau http(s)://.
 * Menolak protocol-relative (//evil.com), javascript:, data:, vbscript:, dll.
 */
export declare const isSafeAssetUrl: (value: string) => boolean;
/** Hanya URL embed Google Maps resmi (https). */
export declare const isSafeGoogleMapsEmbedUrl: (value: string) => boolean;
//# sourceMappingURL=validate.d.ts.map