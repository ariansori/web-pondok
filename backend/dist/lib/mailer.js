"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSmtpConfigured = isSmtpConfigured;
exports.sendOtpEmail = sendOtpEmail;
exports.sendMail = sendMail;
const nodemailer_1 = __importDefault(require("nodemailer"));
const FROM_NAME = process.env.SMTP_FROM_NAME || 'PP Al-Fatich';
const FROM_EMAIL = process.env.SMTP_FROM || process.env.SMTP_USER || '';
let cachedTransporter = null;
let transporterResolved = false;
/** True bila kredensial SMTP lengkap. */
function isSmtpConfigured() {
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}
/**
 * Transporter nodemailer (di-cache). Return null bila SMTP belum dikonfigurasi.
 */
function getTransporter() {
    if (transporterResolved)
        return cachedTransporter;
    transporterResolved = true;
    if (!isSmtpConfigured()) {
        cachedTransporter = null;
        return null;
    }
    const port = Number(process.env.SMTP_PORT) || 587;
    // SMTP_SECURE=true untuk port 465 (SSL langsung), false untuk 587 (STARTTLS).
    const secure = process.env.SMTP_SECURE
        ? process.env.SMTP_SECURE === 'true'
        : port === 465;
    cachedTransporter = nodemailer_1.default.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
        },
    });
    return cachedTransporter;
}
function escapeHtml(input) {
    return String(input)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function buildOtpHtml(otpCode, nama) {
    const safeNama = escapeHtml(nama);
    const safeOtp = escapeHtml(otpCode);
    return `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 580px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb; box-shadow: 0 4px 20px rgba(0,0,0,0.05);">
      <div style="background: linear-gradient(135deg, #0D5C2B, #169645); padding: 32px 24px; text-align: center; color: #ffffff;">
        <div style="display: inline-block; width: 48px; height: 48px; line-height: 48px; border-radius: 50%; background-color: #F4B41A; color: #1A1A1A; font-weight: bold; font-size: 20px; margin-bottom: 12px;">AF</div>
        <h1 style="margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.5px;">Pondok Pesantren Salafi Al-Fatich</h1>
        <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.85;">Sistem Keamanan &amp; Otentikasi Admin Portal</p>
      </div>

      <div style="padding: 32px 24px;">
        <p style="font-size: 15px; color: #374151; margin-top: 0;">Assalamu'alaikum Warahmatullahi Wabarakatuh,</p>
        <p style="font-size: 14px; color: #4b5563; line-height: 1.6;">Yth. <strong>${safeNama}</strong>,<br/>Berikut adalah kode verifikasi 2FA (One-Time Password) untuk masuk ke panel administrasi website resmi PP Al-Fatich:</p>

        <div style="background-color: #f0fdf4; border: 2px dashed #169645; border-radius: 12px; padding: 20px; text-align: center; margin: 28px 0;">
          <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0D5C2B; font-family: monospace;">${safeOtp}</span>
          <p style="margin: 8px 0 0; font-size: 12px; color: #059669; font-weight: 600;">Berlaku selama 10 menit</p>
        </div>

        <p style="font-size: 13px; color: #6b7280; line-height: 1.5;">Jika Anda tidak merasa melakukan permintaan login ini, abaikan email ini atau segera hubungi Super Admin untuk mengamankan akun Anda.</p>

        <hr style="border: none; border-top: 1px solid #f3f4f6; margin: 28px 0;" />
        <p style="font-size: 12px; color: #9ca3af; text-align: center; margin: 0;">Pondok Pesantren Salafi Al-Fatich Surabaya &bull; Jl. Tambak Osowilangun No. 98</p>
      </div>
    </div>
  `;
}
/**
 * Kirim email OTP. Tidak pernah melempar error: kegagalan dikembalikan sebagai
 * { sent: false } agar pemanggil bisa memutuskan respons ke pengguna.
 */
async function sendOtpEmail(toEmail, otpCode, nama) {
    const subject = `[PP Al-Fatich] Kode Verifikasi Keamanan (OTP): ${otpCode}`;
    const html = buildOtpHtml(otpCode, nama);
    const transporter = getTransporter();
    const allowDevOtp = process.env.ALLOW_DEV_OTP === 'true';
    // Saat ALLOW_DEV_OTP=true (staging/dev), langsung gunakan mode dev-log bila SMTP tidak diset
    if (transporter && !allowDevOtp) {
        try {
            await transporter.sendMail({
                from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
                to: toEmail,
                subject,
                html,
            });
            console.log(`✅ OTP terkirim via SMTP ke ${toEmail}`);
            return { sent: true, channel: 'smtp' };
        }
        catch (err) {
            console.error(`❌ Gagal mengirim OTP ke ${toEmail}:`, err.message);
            return { sent: false, channel: 'none' };
        }
    }
    // Jika SMTP dikonfigurasi di staging (ALLOW_DEV_OTP=true), coba kirim dulu; bila gagal/diblokir portnya, fallback ke dev-log
    if (transporter && allowDevOtp) {
        try {
            await transporter.sendMail({
                from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
                to: toEmail,
                subject,
                html,
            });
            console.log(`✅ OTP terkirim via SMTP ke ${toEmail}`);
            return { sent: true, channel: 'smtp' };
        }
        catch (err) {
            console.warn(`⚠️ SMTP gagal (${err.message}), fallback ke mode dev-log karena ALLOW_DEV_OTP=true.`);
        }
    }
    // Tanpa SMTP (atau gagal di production): fail closed kecuali NODE_ENV !== 'production' atau ALLOW_DEV_OTP=true
    if (process.env.NODE_ENV === 'production' && !allowDevOtp) {
        console.error(`❌ SMTP belum dikonfigurasi. OTP untuk ${toEmail} TIDAK terkirim. ` +
            'Isi SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS di .env.');
        return { sent: false, channel: 'none' };
    }
    console.log(`\n======================================================`);
    console.log(`📧 [DEV MODE] OTP tidak dikirim ke email. To: ${toEmail}`);
    console.log(`🔑 [OTP CODE]: ${otpCode} (berlaku 10 menit)`);
    console.log(`======================================================\n`);
    return { sent: false, channel: 'dev-log' };
}
/** Kirim email umum (dipakai bila nanti perlu notifikasi selain OTP). */
async function sendMail(options) {
    const transporter = getTransporter();
    if (!transporter) {
        return { sent: false, channel: 'none' };
    }
    try {
        await transporter.sendMail({
            from: `"${FROM_NAME}" <${FROM_EMAIL}>`,
            to: options.to,
            subject: options.subject,
            html: options.html,
        });
        return { sent: true, channel: 'smtp' };
    }
    catch (err) {
        console.error(`❌ Gagal mengirim email ke ${options.to}:`, err.message);
        return { sent: false, channel: 'none' };
    }
}
//# sourceMappingURL=mailer.js.map