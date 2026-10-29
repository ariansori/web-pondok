/**
 * Email Notification Service for Al-Fatich Admin System
 *
 * Dua mode pengiriman OTP:
 *  1. SMTP (produksi) — aktif bila SMTP_HOST, SMTP_USER, dan SMTP_PASS diisi.
 *  2. Fallback dev — bila SMTP belum dikonfigurasi DAN NODE_ENV bukan 'production',
 *     OTP hanya ditulis ke log server dan ditandai sebagai mode dev.
 *
 * Di production tanpa SMTP, pengiriman dianggap GAGAL (bukan sukses diam-diam)
 * supaya tidak ada admin yang terkunci tanpa kode verifikasi.
 */
export interface MailOptions {
    to: string;
    subject: string;
    html: string;
}
export interface SendOtpResult {
    /** true hanya bila email benar-benar terkirim lewat SMTP. */
    sent: boolean;
    /** 'smtp' = terkirim, 'dev-log' = hanya log (dev), 'none' = gagal. */
    channel: 'smtp' | 'dev-log' | 'none';
}
/** True bila kredensial SMTP lengkap. */
export declare function isSmtpConfigured(): boolean;
/**
 * Kirim email OTP. Tidak pernah melempar error: kegagalan dikembalikan sebagai
 * { sent: false } agar pemanggil bisa memutuskan respons ke pengguna.
 */
export declare function sendOtpEmail(toEmail: string, otpCode: string, nama: string): Promise<SendOtpResult>;
/** Kirim email umum (dipakai bila nanti perlu notifikasi selain OTP). */
export declare function sendMail(options: MailOptions): Promise<SendOtpResult>;
//# sourceMappingURL=mailer.d.ts.map