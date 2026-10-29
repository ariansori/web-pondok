"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.resendOtp = exports.verifyOtp = exports.login = void 0;
const crypto_1 = __importDefault(require("crypto"));
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const authUtils_1 = require("../lib/authUtils");
const mailer_1 = require("../lib/mailer");
const validate_1 = require("../lib/validate");
const OTP_TTL_MS = 10 * 60 * 1000; // 10 menit
const OTP_INVALID_MESSAGE = 'Kode OTP tidak valid atau telah kedaluwarsa';
/**
 * Kode OTP boleh dibocorkan ke response HANYA di luar production, dan hanya
 * sebagai fallback saat SMTP belum dikonfigurasi (mode dev tanpa email).
 */
const EXPOSE_DEV_OTP = process.env.NODE_ENV !== 'production';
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
async function issueOtp(user) {
    const otp = (0, authUtils_1.generateOtp)();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);
    await connection_1.default.query('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?', [
        otp,
        expiresAt,
        user.id,
    ]);
    const result = await (0, mailer_1.sendOtpEmail)(user.email, otp, user.nama);
    return { ...result, otp };
}
/**
 * Field respons OTP. Di production `devOtp` tidak pernah ikut dikirim.
 * Saat SMTP aktif, kode juga tidak perlu dibocorkan ke browser.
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
    // Upgrade hash lama ke format baru secara diam-diam (kegagalan tidak menghalangi login)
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
    // OTP sudah tersimpan di DB tapi tidak mungkin sampai ke pengguna
    // (production tanpa SMTP, atau SMTP error). Jangan bilang "terkirim".
    if (delivery.channel === 'none') {
        (0, validate_1.fail)(res, 502, 'Kode verifikasi tidak dapat dikirim. Hubungi Super Admin untuk memeriksa konfigurasi email server.');
        return;
    }
    res.json({
        success: true,
        requireOtp: true,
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
    if (!email || !otp) {
        (0, validate_1.fail)(res, 400, 'Email dan kode OTP wajib diisi');
        return;
    }
    const user = await findActiveUserByEmail(email);
    const expired = !user?.otp_expires_at || new Date(user.otp_expires_at).getTime() < Date.now();
    if (!user || !user.otp_code || expired || !safeEqual(user.otp_code, otp)) {
        (0, validate_1.fail)(res, 400, OTP_INVALID_MESSAGE);
        return;
    }
    // OTP sekali pakai
    await connection_1.default.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?', [user.id]);
    const token = (0, authUtils_1.createToken)({
        id: user.id,
        nama: user.nama,
        email: user.email,
        role: user.role,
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
    if (!email) {
        (0, validate_1.fail)(res, 400, 'Email wajib diisi');
        return;
    }
    // Hanya kirim ke akun aktif, tetapi respons selalu sama
    // agar endpoint ini tidak bisa dipakai untuk menebak email terdaftar.
    const user = await findActiveUserByEmail(email);
    let delivery = null;
    if (user) {
        try {
            delivery = await issueOtp(user);
        }
        catch (err) {
            console.error('Gagal mengirim ulang OTP:', err);
            (0, validate_1.fail)(res, 502, 'Gagal mengirim kode verifikasi. Silakan coba lagi.');
            return;
        }
    }
    // Di luar production tanpa SMTP, tampilkan kode agar admin tidak terkunci.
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
        message: 'Jika email terdaftar, kode verifikasi baru telah dikirimkan',
    });
});
// GET /api/auth/me
exports.getMe = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        (0, validate_1.fail)(res, 401, 'Token otentikasi tidak ditemukan');
        return;
    }
    const payload = (0, authUtils_1.verifyToken)(authHeader.split(' ')[1]);
    if (!payload) {
        (0, validate_1.fail)(res, 401, 'Sesi login telah kedaluwarsa. Silakan login kembali.');
        return;
    }
    // Ambil dari DB agar akun yang sudah dinonaktifkan / diubah rolenya langsung berlaku
    const [rows] = await connection_1.default.query('SELECT id, nama, email, role FROM users WHERE id = ? AND aktif = TRUE LIMIT 1', [payload.id]);
    const user = rows[0];
    if (!user) {
        (0, validate_1.fail)(res, 401, 'Akun tidak ditemukan atau dinonaktifkan');
        return;
    }
    res.json({
        success: true,
        user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
});
//# sourceMappingURL=auth.js.map