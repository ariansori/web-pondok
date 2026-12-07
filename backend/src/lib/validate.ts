import { Response } from 'express';

/** Ambil string dari input bebas: trim dan potong sesuai batas. Selain string → ''. */
export const text = (value: unknown, max = 255): string =>
    typeof value === 'string' ? value.trim().slice(0, max) : '';

/** Type guard: nilai harus salah satu dari daftar. */
export const isOneOf = <T extends readonly string[]>(list: T, value: unknown): value is T[number] =>
    typeof value === 'string' && (list as readonly string[]).includes(value);

/** Kirim response error seragam: { success: false, message }. */
export const fail = (res: Response, status: number, message: string): void => {
    res.status(status).json({ success: false, message });
};

/** ID dari parameter URL: bilangan bulat positif, selain itu null. */
export const parseId = (value: string): number | null => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};

/** Hanya http/https. Menolak javascript:, data:, dan skema lain yang bisa dipakai untuk XSS. */
export const isHttpUrl = (value: string): boolean => {
    try {
        const { protocol } = new URL(value);
        return protocol === 'http:' || protocol === 'https:';
    } catch {
        return false;
    }
};

/**
 * URL media/lampiran aman: path relatif lokal (/uploads/... atau /images/...) atau http(s)://.
 * Menolak protocol-relative (//evil.com), javascript:, data:, vbscript:, dll.
 */
export const isSafeAssetUrl = (value: string): boolean => {
    const trimmed = value.trim();
    if (!trimmed) return true;
    if (trimmed.startsWith('//')) return false;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) return true;
    return isHttpUrl(trimmed);
};

/** Hanya URL embed Google Maps resmi (https). */
export const isSafeGoogleMapsEmbedUrl = (value: string): boolean => {
    const trimmed = value.trim();
    if (!trimmed) return true;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:') return false;
        const allowedHosts = new Set(['www.google.com', 'maps.google.com', 'google.com']);
        return allowedHosts.has(parsed.hostname.toLowerCase()) && parsed.pathname.startsWith('/maps');
    } catch {
        return false;
    }
};
