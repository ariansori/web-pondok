"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSafeGoogleMapsEmbedUrl = exports.isSafeAssetUrl = exports.isHttpUrl = exports.parseId = exports.fail = exports.isOneOf = exports.text = void 0;
/** Ambil string dari input bebas: trim dan potong sesuai batas. Selain string → ''. */
const text = (value, max = 255) => typeof value === 'string' ? value.trim().slice(0, max) : '';
exports.text = text;
/** Type guard: nilai harus salah satu dari daftar. */
const isOneOf = (list, value) => typeof value === 'string' && list.includes(value);
exports.isOneOf = isOneOf;
/** Kirim response error seragam: { success: false, message }. */
const fail = (res, status, message) => {
    res.status(status).json({ success: false, message });
};
exports.fail = fail;
/** ID dari parameter URL: bilangan bulat positif, selain itu null. */
const parseId = (value) => {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
};
exports.parseId = parseId;
/** Hanya http/https. Menolak javascript:, data:, dan skema lain yang bisa dipakai untuk XSS. */
const isHttpUrl = (value) => {
    try {
        const { protocol } = new URL(value);
        return protocol === 'http:' || protocol === 'https:';
    }
    catch {
        return false;
    }
};
exports.isHttpUrl = isHttpUrl;
/**
 * URL media/lampiran aman: path relatif lokal (/uploads/... atau /images/...) atau http(s)://.
 * Menolak protocol-relative (//evil.com), javascript:, data:, vbscript:, dll.
 */
const isSafeAssetUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed)
        return true;
    if (trimmed.startsWith('//'))
        return false;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/'))
        return true;
    return (0, exports.isHttpUrl)(trimmed);
};
exports.isSafeAssetUrl = isSafeAssetUrl;
/** Hanya URL embed Google Maps resmi (https). */
const isSafeGoogleMapsEmbedUrl = (value) => {
    const trimmed = value.trim();
    if (!trimmed)
        return true;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'https:')
            return false;
        const allowedHosts = new Set(['www.google.com', 'maps.google.com', 'google.com']);
        return allowedHosts.has(parsed.hostname.toLowerCase()) && parsed.pathname.startsWith('/maps');
    }
    catch {
        return false;
    }
};
exports.isSafeGoogleMapsEmbedUrl = isSafeGoogleMapsEmbedUrl;
//# sourceMappingURL=validate.js.map