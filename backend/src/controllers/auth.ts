import crypto from 'crypto';
import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import {
    verifyPassword,
    needsRehash,
    hashPassword,
    generateOtp,
    createToken,
    verifyToken,
    type UserRole,
} from '../lib/authUtils';
import { sendOtpEmail } from '../lib/mailer';
import { text, fail } from '../lib/validate';

interface UserRow extends RowDataPacket {
    id: number;
    nama: string;
    email: string;
    password: string | null;
    role: UserRole;
    aktif: number;
    otp_code: string | null;
    otp_expires_at: Date | string | null;
}

const OTP_TTL_MS = 10 * 60 * 1000; // 10 menit
const OTP_INVALID_MESSAGE = 'Kode OTP tidak valid atau telah kedaluwarsa';

// Perbandingan waktu-konstan agar tidak bocor lewat timing
function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

async function findActiveUserByEmail(email: string): Promise<UserRow | undefined> {
    const [rows] = await pool.query<UserRow[]>(
        'SELECT * FROM users WHERE email = ? AND aktif = TRUE LIMIT 1',
        [email],
    );
    return rows[0];
}

async function issueOtp(user: UserRow): Promise<void> {
    const otp = generateOtp();
    const expiresAt = new Date(Date.now() + OTP_TTL_MS);

    await pool.query('UPDATE users SET otp_code = ?, otp_expires_at = ? WHERE id = ?', [
        otp,
        expiresAt,
        user.id,
    ]);
    await sendOtpEmail(user.email, otp, user.nama);
}

// Contoh: pondokputraaf@gmail.com -> pon***f@gmail.com
function maskEmail(email: string): string {
    const [localPart, domain] = email.split('@');
    const maskedLocal =
        localPart.length > 3
            ? `${localPart.slice(0, 3)}***${localPart.slice(-1)}`
            : `${localPart.slice(0, 1)}***`;
    return `${maskedLocal}@${domain}`;
}

// POST /api/auth/login
export const login = asyncHandler(async (req: Request, res: Response) => {
    const email = text(req.body?.email, 150).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!email || !password) {
        fail(res, 400, 'Email dan password wajib diisi');
        return;
    }

    const user = await findActiveUserByEmail(email);

    // Pesan sama untuk user tidak ada / password salah / password kosong di DB
    if (!user || !user.password || !verifyPassword(password, user.password)) {
        fail(res, 401, 'Email atau kata sandi tidak sesuai');
        return;
    }

    // Upgrade hash lama ke format baru secara diam-diam (kegagalan tidak menghalangi login)
    if (needsRehash(user.password)) {
        try {
            await pool.query('UPDATE users SET password = ? WHERE id = ?', [
                hashPassword(password),
                user.id,
            ]);
        } catch (err) {
            console.error('Gagal memperbarui hash password:', err);
        }
    }

    try {
        await issueOtp(user);
    } catch (err) {
        console.error('Gagal mengirim OTP:', err);
        fail(res, 502, 'Gagal mengirim kode verifikasi. Silakan coba lagi.');
        return;
    }

    res.json({
        success: true,
        requireOtp: true,
        email: user.email,
        maskedEmail: maskEmail(user.email),
        role: user.role,
        nama: user.nama,
        message: 'Kode verifikasi 6 digit telah dikirimkan ke email Anda',
    });
});

// POST /api/auth/verify-otp
export const verifyOtp = asyncHandler(async (req: Request, res: Response) => {
    const email = text(req.body?.email, 150).toLowerCase();
    const otp = text(req.body?.otp, 10);

    if (!email || !otp) {
        fail(res, 400, 'Email dan kode OTP wajib diisi');
        return;
    }

    const user = await findActiveUserByEmail(email);

    const expired =
        !user?.otp_expires_at || new Date(user.otp_expires_at).getTime() < Date.now();

    if (!user || !user.otp_code || expired || !safeEqual(user.otp_code, otp)) {
        fail(res, 400, OTP_INVALID_MESSAGE);
        return;
    }

    // OTP sekali pakai
    await pool.query('UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = ?', [user.id]);

    const token = createToken({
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
export const resendOtp = asyncHandler(async (req: Request, res: Response) => {
    const email = text(req.body?.email, 150).toLowerCase();
    if (!email) {
        fail(res, 400, 'Email wajib diisi');
        return;
    }

    // Hanya kirim ke akun aktif, tetapi respons selalu sama
    // agar endpoint ini tidak bisa dipakai untuk menebak email terdaftar.
    const user = await findActiveUserByEmail(email);
    if (user) {
        try {
            await issueOtp(user);
        } catch (err) {
            console.error('Gagal mengirim ulang OTP:', err);
        }
    }

    res.json({
        success: true,
        message: 'Jika email terdaftar, kode verifikasi baru telah dikirimkan',
    });
});

// GET /api/auth/me
export const getMe = asyncHandler(async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        fail(res, 401, 'Token otentikasi tidak ditemukan');
        return;
    }

    const payload = verifyToken(authHeader.split(' ')[1]);
    if (!payload) {
        fail(res, 401, 'Sesi login telah kedaluwarsa. Silakan login kembali.');
        return;
    }

    // Ambil dari DB agar akun yang sudah dinonaktifkan / diubah rolenya langsung berlaku
    const [rows] = await pool.query<UserRow[]>(
        'SELECT id, nama, email, role FROM users WHERE id = ? AND aktif = TRUE LIMIT 1',
        [payload.id],
    );
    const user = rows[0];
    if (!user) {
        fail(res, 401, 'Akun tidak ditemukan atau dinonaktifkan');
        return;
    }

    res.json({
        success: true,
        user: { id: user.id, nama: user.nama, email: user.email, role: user.role },
    });
});