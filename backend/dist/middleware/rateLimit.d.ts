/** Batas untuk endpoint publik yang menerima data (PSMB, tanya jawab, dst). */
export declare const submitLimiter: import("express-rate-limit").RateLimitRequestHandler;
/** Login: batasi tebak password dan spam email OTP. */
export declare const loginLimiter: import("express-rate-limit").RateLimitRequestHandler;
/** Verifikasi OTP: kode 6 digit hanya 1 juta kemungkinan. Yang berhasil tidak dihitung. */
export declare const otpLimiter: import("express-rate-limit").RateLimitRequestHandler;
/** Kirim ulang OTP: tiap panggilan mengirim email, jadi lebih ketat. */
export declare const resendOtpLimiter: import("express-rate-limit").RateLimitRequestHandler;
/** Hitungan unduhan: lebih longgar karena pengguna sah bisa mengunduh beberapa dokumen. */
export declare const downloadLimiter: import("express-rate-limit").RateLimitRequestHandler;
/** Upload berkas / bukti transfer / cek status PSMB: 1 pendaftar bisa mengunggah hingga 8 berkas + 1 bukti TF. */
export declare const psmbUploadLimiter: import("express-rate-limit").RateLimitRequestHandler;
//# sourceMappingURL=rateLimit.d.ts.map