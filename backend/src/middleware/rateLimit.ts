import rateLimit from 'express-rate-limit';

const createLimiter = (windowMs: number, limit: number, message: string, skipSuccessfulRequests = false) =>
    rateLimit({
        windowMs,
        limit,
        skipSuccessfulRequests,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        message: { success: false, message },
    });

const MINUTE = 60 * 1000;

/** Batas untuk endpoint publik yang menerima data (PSMB, tanya jawab, dst). */
export const submitLimiter = createLimiter(
    15 * MINUTE,
    10,
    'Terlalu banyak percobaan. Silakan coba lagi beberapa menit lagi.',
);

/** Login: batasi tebak password dan spam email OTP. */
export const loginLimiter = createLimiter(
    15 * MINUTE,
    10,
    'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.',
);

/** Verifikasi OTP: kode 6 digit hanya 1 juta kemungkinan. Yang berhasil tidak dihitung. */
export const otpLimiter = createLimiter(
    15 * MINUTE,
    10,
    'Terlalu banyak percobaan verifikasi. Coba lagi dalam 15 menit.',
    true,
);

/** Kirim ulang OTP: tiap panggilan mengirim email, jadi lebih ketat. */
export const resendOtpLimiter = createLimiter(
    15 * MINUTE,
    5,
    'Terlalu banyak permintaan kode. Coba lagi dalam 15 menit.',
);

/** Hitungan unduhan: lebih longgar karena pengguna sah bisa mengunduh beberapa dokumen. */
export const downloadLimiter = createLimiter(60 * MINUTE, 60, 'Terlalu banyak permintaan. Coba lagi nanti.');

/** Upload berkas / bukti transfer / cek status PSMB: 1 pendaftar bisa mengunggah hingga 8 berkas + 1 bukti TF. */
export const psmbUploadLimiter = createLimiter(
    15 * MINUTE,
    40,
    'Terlalu banyak unggahan atau pengecekan status. Silakan coba lagi beberapa menit lagi.',
);