"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.logout = exports.resendOtp = exports.verifyOtp = exports.login = void 0;
const crypto_1 = __importDefault(require("crypto"));
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const authUtils_1 = require("../lib/authUtils");
const mailer_1 = require("../lib/mailer");
const validate_1 = require("../lib/validate");
const OTP_TTL_MS = 10 * 60 * 1000; // 10 menit
const MAX_OTP_ATTEMPTS = 5;
const OTP_INVALID_MESSAGE = 'Kode OTP tidak valid atau telah kedaluwarsa';
/**
 * Kode OTP boleh dikirim ke response saat mode dev (NODE_ENV !== 'production')
 * atau diaktifkan eksplisit via ALLOW_DEV_OTP=true (misal staging Railway sebelum pindah ke Hostinger).
 * Di produksi resmi (Hostinger), pastikan NODE_ENV=production dan ALLOW_DEV_OTP=false (atau kosong).
 */
const EXPOSE_DEV_OTP = process.env.ALLOW_DEV_OTP === 'true' || process.env.NODE_ENV !== 'production';
// Fallback counter percobaan OTP di memori jika migrasi 016 (otp_attempts) belum dijalankan
const memoryOtpAttempts = new Map();
// Perbandingan waktu-konstan agar tidak bocor lewat timing
function safeEqual(a, b) {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto_1.default.timingSafeEqual(bufA, bufB);
}
async function findActiveUserByEmail(email) {
    const [rows] = await connection_1.default.query('SELECT * FROM users WHERE email = ? AND aktif = TRUE LIMIT 1', [email]);
    return rows[0];
}
async function clearUserOtp(userId) {
    memoryOtpAttempts.delete(userId);
    try {
        await connection_1.default.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL, otp_attempts = 0 WHERE id = ?', [userId]);
    }
    catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            await connection_1.default.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?', [userId]);
        }
        else {
            throw err;
        }
    }
}
async function recordFailedOtpAttempt(user) {
    const current = (typeof user.otp_attempts === 'number' ? user.otp_attempts : memoryOtpAttempts.get(user.id) ?? 0) + 1;
    if (current >= MAX_OTP_ATTEMPTS) {
        await clearUserOtp(user.id);
        return true; // OTP dihanguskan
    }
    memoryOtpAttempts.set(user.id, current);
    try {
        await connection_1.default.query('UPDATE users SET otp_attempts = ? WHERE id = ?', [current, user.id]);
    }
    catch (err) {
        if (err.code !== 'ER_BAD_FIELD_ERROR')
            throw err;
    }
    return false;
}
async function issueOtp(user) {
    const otp = (0, authUtils_1.generateOtp)();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    memoryOtpAttempts.set(user.id, 0);
    try {
        await connection_1.default.query('UPDATE users SET otp_code = ?, otp_expires_at = ?, otp_attempts = 0 WHERE id = ?', [otp, expiresAt, user.id]);
    }
    catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            await connection_1.default.query('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?', [
                otp,
                expiresAt,
                user.id,
            ]);
        }
        else {
            throw err;
        }
    }
    const result = await (0, mailer_1.sendOtpEmail)(user.email, otp, user.nama);
    return { ...result, otp };
}
/**
 * Field respons OTP. Di production `devOtp` tidak pernah ikut dikirim.
 */
function otpResponseFields(delivery, otp) {
    if (EXPOSE_DEV_OTP && delivery.channel === 'dev-log') {
        return {
            devOtp: otp,
            message: 'SMTP belum dikonfigurasi — kode OTP ditampilkan langsung (mode dev).',
        };
    }
    return { message: 'Kode verifikasi 6 digit telah dikirimkan ke email Anda' };
}
// Contoh: pondokputraaf@gmail.com -> pon***f@gmail.com
function maskEmail(email) {
    const [localPart, domain] = email.split('@');
    const maskedLocal = localPart.length > 3
        ? `${localPart.slice(0, 3)}***${localPart.slice(-1)}`
        : `${localPart.slice(0, 1)}***`;
    return `${maskedLocal}@${domain}`;
}
// POST /api/auth/login
exports.login = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const email = (0, validate_1.text)(req.body?.email, 150).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!email || !password) {
        (0, validate_1.fail)(res, 400, 'Email dan password wajib diisi');
        return;
    }
    const user = await findActiveUserByEmail(email);
    // Pesan sama untuk user tidak ada / password salah / password kosong di DB
    if (!user || !user.password || !(0, authUtils_1.verifyPassword)(password, user.password)) {
        (0, validate_1.fail)(res, 401, 'Email atau kata sandi tidak sesuai');
        return;
    }
    // Upgrade hash lama ke format baru secara diam-diam
    if ((0, authUtils_1.needsRehash)(user.password)) {
        try {
            await connection_1.default.query('UPDATE users SET password = ? WHERE id = ?', [
                (0, authUtils_1.hashPassword)(password),
                user.id,
            ]);
        }
        catch (err) {
            console.error('Gagal memperbarui hash password:', err);
        }
    }
    let delivery;
    try {
        delivery = await issueOtp(user);
    }
    catch (err) {
        console.error('Gagal membuat OTP:', err);
        (0, validate_1.fail)(res, 502, 'Gagal mengirim kode verifikasi. Silakan coba lagi.');
        return;
    }
    if (delivery.channel === 'none') {
        await clearUserOtp(user.id);
        (0, validate_1.fail)(res, 502, 'Kode verifikasi tidak dapat dikirim. Hubungi Super Admin untuk memeriksa konfigurasi email server.');
        return;
    }
    const otpChallengeToken = (0, authUtils_1.createOtpChallengeToken)({ id: user.id, email: user.email });
    res.json({
        success: true,
        requireOtp: true,
        otpChallengeToken,
        email: user.email,
        maskedEmail: maskEmail(user.email),
        role: user.role,
        nama: user.nama,
        ...otpResponseFields(delivery, delivery.otp),
    });
});
// POST /api/auth/verify-otp
exports.verifyOtp = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const email = (0, validate_1.text)(req.body?.email, 150).toLowerCase();
    const otp = (0, validate_1.text)(req.body?.otp, 10);
    const challengeRaw = (0, validate_1.text)(req.body?.otpChallengeToken, 500);
    if (!email || !otp) {
        (0, validate_1.fail)(res, 400, 'Email dan kode OTP wajib diisi');
        return;
    }
    // Jika klien mengirim otpChallengeToken, wajib valid dan cocok dengan email
    if (challengeRaw) {
        const challenge = (0, authUtils_1.verifyOtpChallengeToken)(challengeRaw);
        if (!challenge || challenge.email !== email) {
            (0, validate_1.fail)(res, 400, OTP_INVALID_MESSAGE);
            return;
        }
    }
    const user = await findActiveUserByEmail(email);
    const expired = !user?.otp_expires_at || new Date(user.otp_expires_at).getTime() < Date.now();
    if (!user || !user.otp_code || expired) {
        (0, validate_1.fail)(res, 400, OTP_INVALID_MESSAGE);
        return;
    }
    if (!safeEqual(user.otp_code, otp)) {
        const invalidated = await recordFailedOtpAttempt(user);
        (0, validate_1.fail)(res, 400, invalidated
            ? 'Terlalu banyak percobaan OTP salah. Silakan ulangi login dari awal.'
            : OTP_INVALID_MESSAGE);
        return;
    }
    // OTP sekali pakai
    await clearUserOtp(user.id);
    const token = (0, authUtils_1.createToken)({
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
        tokenVersion: typeof user.token_version === 'number' ? user.token_version : 1,
    });
    res.json({
        success: true,
        message: 'Verifikasi berhasil. Selamat datang di Panel Admin!',
        token,
        user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
});
// POST /api/auth/resend-otp
exports.resendOtp = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const email = (0, validate_1.text)(req.body?.email, 150).toLowerCase();
    const challengeRaw = (0, validate_1.text)(req.body?.otpChallengeToken, 500);
    if (!email) {
        (0, validate_1.fail)(res, 400, 'Email wajib diisi');
        return;
    }
    // Jika challenge token dikirim, pastikan valid dan sesuai email
    const parsedChallenge = challengeRaw ? (0, authUtils_1.verifyOtpChallengeToken)(challengeRaw) : null;
    if (challengeRaw && (!parsedChallenge || parsedChallenge.email !== email)) {
        (0, validate_1.fail)(res, 400, 'Sesi verifikasi OTP tidak valid atau telah kedaluwarsa. Silakan login ulang.');
        return;
    }
    const user = await findActiveUserByEmail(email);
    let delivery = null;
    // PENTING: Hanya terbitkan ulang OTP bila user MEMILIKI sesi login OTP aktif (sudah lolos cek password)
    // atau memiliki otpChallengeToken yang sah. Mencegah pembuatan OTP tanpa password.
    const hasActiveOtpSession = Boolean(user &&
        user.otp_code &&
        user.otp_expires_at &&
        new Date(user.otp_expires_at).getTime() > Date.now());
    const authorizedByChallenge = Boolean(user && parsedChallenge && parsedChallenge.uid === user.id);
    if (user && (authorizedByChallenge || hasActiveOtpSession)) {
        try {
            delivery = await issueOtp(user);
        }
        catch (err) {
            console.error('Gagal mengirim ulang OTP:', err);
            (0, validate_1.fail)(res, 502, 'Gagal mengirim kode verifikasi. Silakan coba lagi.');
            return;
        }
    }
    if (delivery && EXPOSE_DEV_OTP && delivery.channel === 'dev-log') {
        res.json({
            success: true,
            devOtp: delivery.otp,
            message: 'SMTP belum dikonfigurasi — kode OTP baru ditampilkan langsung (mode dev).',
        });
        return;
    }
    res.json({
        success: true,
        message: 'Jika sesi login aktif, kode verifikasi baru telah dikirimkan ke email Anda',
    });
});
// POST /api/auth/logout — Revokasi seluruh token aktif milik akun ini
exports.logout = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const userId = req.user?.id;
    if (userId) {
        try {
            await connection_1.default.query('UPDATE users SET token_version = token_version + 1 WHERE id = ?', [userId]);
        }
        catch (err) {
            if (err.code !== 'ER_BAD_FIELD_ERROR') {
                throw err;
            }
        }
    }
    res.json({ success: true, message: 'Berhasil keluar dari sesi admin' });
});
// GET /api/auth/me
exports.getMe = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    if (!req.user) {
        (0, validate_1.fail)(res, 401, 'Sesi login telah kedaluwarsa. Silakan login kembali.');
        return;
    }
    res.json({
        success: true,
        user: {
            id: req.user.id,
            nama: req.user.nama,
            email: req.user.email,
            role: req.user.role,
        },
    });
});
//# sourceMappingURL=auth.js.map