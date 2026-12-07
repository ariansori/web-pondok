"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hashPassword = hashPassword;
exports.verifyPassword = verifyPassword;
exports.needsRehash = needsRehash;
exports.generateOtp = generateOtp;
exports.createToken = createToken;
exports.createOtpChallengeToken = createOtpChallengeToken;
exports.verifyOtpChallengeToken = verifyOtpChallengeToken;
exports.verifyToken = verifyToken;
const crypto_1 = __importDefault(require("crypto"));
// ── Konfigurasi ──
function resolveJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (secret && secret.length >= 32)
        return secret;
    if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET wajib diset (minimal 32 karakter) di production');
    }
    // Development: secret acak per proses. Token lama tidak berlaku setelah restart.
    console.warn('JWT_SECRET belum diset, memakai secret acak sementara (hanya untuk development).');
    return crypto_1.default.randomBytes(48).toString('hex');
}
const JWT_SECRET = resolveJwtSecret();
// Default 24 jam (dapat diatur lewat JWT_TTL_SECONDS, maks 7 hari)
const RAW_TTL = Number(process.env.JWT_TTL_SECONDS);
const TOKEN_TTL_SECONDS = Number.isInteger(RAW_TTL) && RAW_TTL >= 300 && RAW_TTL <= 7 * 24 * 60 * 60
    ? RAW_TTL
    : 24 * 60 * 60;
const OTP_CHALLENGE_TTL_SECONDS = 10 * 60; // 10 menit
const LEGACY_ITERATIONS = 10000; // format lama "salt:hash"
const PBKDF2_ITERATIONS = 210000; // format baru "pbkdf2$iter$salt$hash"
const KEY_LENGTH = 64;
const DIGEST = 'sha512';
// ── Util ──
function safeEqualHex(a, b) {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    return bufA.length > 0 && bufA.length === bufB.length && crypto_1.default.timingSafeEqual(bufA, bufB);
}
function safeEqualText(a, b) {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && crypto_1.default.timingSafeEqual(bufA, bufB);
}
// ── Password hashing (PBKDF2) ──
function hashPassword(password) {
    const salt = crypto_1.default.randomBytes(16).toString('hex');
    const hash = crypto_1.default.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
    return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}
function verifyPassword(password, storedHash) {
    if (!storedHash)
        return false;
    // Format baru: pbkdf2$iterasi$salt$hash
    if (storedHash.startsWith('pbkdf2$')) {
        const [, iterations, salt, originalHash] = storedHash.split('$');
        const iter = Number(iterations);
        if (!iter || !salt || !originalHash)
            return false;
        const hashToTest = crypto_1.default.pbkdf2Sync(password, salt, iter, KEY_LENGTH, DIGEST).toString('hex');
        return safeEqualHex(hashToTest, originalHash);
    }
    // Format lama: salt:hash (tetap diterima agar akun yang sudah ada bisa login)
    const parts = storedHash.split(':');
    if (parts.length !== 2)
        return false; // teks biasa TIDAK diterima lagi
    const [salt, originalHash] = parts;
    const hashToTest = crypto_1.default.pbkdf2Sync(password, salt, LEGACY_ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
    return safeEqualHex(hashToTest, originalHash);
}
/** True jika hash masih format lama dan sebaiknya di-hash ulang setelah login berhasil. */
function needsRehash(storedHash) {
    return !storedHash.startsWith('pbkdf2$');
}
// ── OTP 6 digit ──
function generateOtp() {
    return crypto_1.default.randomInt(100000, 1000000).toString();
}
// ── Token HMAC-SHA256 (format JWT HS256) ──
const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
function sign(data) {
    return crypto_1.default.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
}
function createToken(user) {
    const payload = {
        id: user.id,
        email: user.email,
        nama: user.nama,
        role: user.role,
        tv: user.tokenVersion ?? 1,
        exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${HEADER}.${body}.${sign(`${HEADER}.${body}`)}`;
}
function createOtpChallengeToken(user) {
    const payload = {
        uid: user.id,
        email: user.email.toLowerCase(),
        purpose: 'otp_challenge',
        exp: Math.floor(Date.now() / 1000) + OTP_CHALLENGE_TTL_SECONDS,
    };
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${HEADER}.${body}.${sign(`${HEADER}.${body}`)}`;
}
function verifyOtpChallengeToken(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3)
            return null;
        const [header, body, signature] = parts;
        if (header !== HEADER)
            return null;
        if (!safeEqualText(signature, sign(`${header}.${body}`)))
            return null;
        const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        if (payload.purpose !== 'otp_challenge')
            return null;
        if (typeof payload.uid !== 'number' || typeof payload.email !== 'string')
            return null;
        if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000))
            return null;
        return payload;
    }
    catch {
        return null;
    }
}
function verifyToken(token) {
    try {
        const parts = token.split('.');
        if (parts.length !== 3)
            return null;
        const [header, body, signature] = parts;
        // Hanya terima header yang kita buat sendiri
        if (header !== HEADER)
            return null;
        if (!safeEqualText(signature, sign(`${header}.${body}`)))
            return null;
        const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        // exp wajib ada dan belum lewat
        if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000))
            return null;
        if (payload.role !== 'superadmin' && payload.role !== 'admin' && payload.role !== 'admin_psmb')
            return null;
        return payload;
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=authUtils.js.map