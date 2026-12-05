"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.psmbUploadLimiter = exports.downloadLimiter = exports.resendOtpLimiter = exports.otpLimiter = exports.loginLimiter = exports.submitLimiter = void 0;
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const createLimiter = (windowMs, limit, message, skipSuccessfulRequests = false) => (0, express_rate_limit_1.default)({
    windowMs,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { success: false, message },
});
const MINUTE = 60 * 1000;
/** Batas untuk endpoint publik yang menerima data (PSMB, tanya jawab, dst). */
exports.submitLimiter = createLimiter(15 * MINUTE, 10, 'Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.');
/** Login: batasi tebak password dan spam email OTP. */
exports.loginLimiter = createLimiter(15 * MINUTE, 10, 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.');
/** Verifikasi OTP: kode 6 digit hanya 1 juta kemungkinan. Yang berhasil tidak dihitung. */
exports.otpLimiter = createLimiter(15 * MINUTE, 10, 'Terlalu banyak percobaan verifikasi. Coba lagi dalam 15 menit.', true);
/** Kirim ulang OTP: tiap panggilan mengirim email, jadi lebih ketat. */
exports.resendOtpLimiter = createLimiter(15 * MINUTE, 5, 'Terlalu banyak permintaan kode. Coba lagi dalam 15 menit.');
/** Hitungan unduhan: lebih longgar karena pengguna sah bisa mengunduh beberapa dokumen. */
exports.downloadLimiter = createLimiter(60 * MINUTE, 60, 'Terlalu banyak permintaan. Coba lagi nanti.');
/** Upload berkas / bukti transfer / cek status PSMB: 1 pendaftar bisa mengunggah hingga 8 berkas + 1 bukti TF. */
exports.psmbUploadLimiter = createLimiter(15 * MINUTE, 40, 'Terlalu banyak unggahan atau pengecekan status. Silakan coba lagi beberapa menit lagi.');
//# sourceMappingURL=rateLimit.js.map