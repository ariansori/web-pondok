import crypto from 'crypto';

// ── Konfigurasi ──

function resolveJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 32) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET wajib diset (minimal 32 karakter) di production');
  }
  // Development: secret acak per proses. Token lama tidak berlaku setelah restart.
  console.warn('JWT_SECRET belum diset, memakai secret acak sementara (hanya untuk development).');
  return crypto.randomBytes(48).toString('hex');
}

const JWT_SECRET = resolveJwtSecret();
// Default 24 jam (dapat diatur lewat JWT_TTL_SECONDS, maks 7 hari)
const RAW_TTL = Number(process.env.JWT_TTL_SECONDS);
const TOKEN_TTL_SECONDS =
  Number.isInteger(RAW_TTL) && RAW_TTL >= 300 && RAW_TTL <= 7 * 24 * 60 * 60
    ? RAW_TTL
    : 24 * 60 * 60;
const OTP_CHALLENGE_TTL_SECONDS = 10 * 60; // 10 menit

const LEGACY_ITERATIONS = 10_000; // format lama "salt:hash"
const PBKDF2_ITERATIONS = 210_000; // format baru "pbkdf2$iter$salt$hash"
const KEY_LENGTH = 64;
const DIGEST = 'sha512';

// ── Tipe ──

export type UserRole = 'superadmin' | 'admin' | 'admin_psmb';

export interface TokenPayload {
  id: number;
  email: string;
  nama: string;
  role: UserRole;
  tv?: number;
  exp: number;
}

export interface OtpChallengePayload {
  uid: number;
  email: string;
  purpose: 'otp_challenge';
  exp: number;
}

// ── Util ──

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  return bufA.length > 0 && bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualText(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

// ── Password hashing (PBKDF2) ──

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash) return false;

  // Format baru: pbkdf2$iterasi$salt$hash
  if (storedHash.startsWith('pbkdf2$')) {
    const [, iterations, salt, originalHash] = storedHash.split('$');
    const iter = Number(iterations);
    if (!iter || !salt || !originalHash) return false;
    const hashToTest = crypto.pbkdf2Sync(password, salt, iter, KEY_LENGTH, DIGEST).toString('hex');
    return safeEqualHex(hashToTest, originalHash);
  }

  // Format lama: salt:hash (tetap diterima agar akun yang sudah ada bisa login)
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false; // teks biasa TIDAK diterima lagi
  const [salt, originalHash] = parts;
  const hashToTest = crypto.pbkdf2Sync(password, salt, LEGACY_ITERATIONS, KEY_LENGTH, DIGEST).toString('hex');
  return safeEqualHex(hashToTest, originalHash);
}

/** True jika hash masih format lama dan sebaiknya di-hash ulang setelah login berhasil. */
export function needsRehash(storedHash: string): boolean {
  return !storedHash.startsWith('pbkdf2$');
}

// ── OTP 6 digit ──

export function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

// ── Token HMAC-SHA256 (format JWT HS256) ──

const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

function sign(data: string): string {
  return crypto.createHmac('sha256', JWT_SECRET).update(data).digest('base64url');
}

export function createToken(user: {
  id: number;
  email: string;
  nama: string;
  role: UserRole;
  tokenVersion?: number;
}): string {
  const payload: TokenPayload = {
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

export function createOtpChallengeToken(user: { id: number; email: string }): string {
  const payload: OtpChallengePayload = {
    uid: user.id,
    email: user.email.toLowerCase(),
    purpose: 'otp_challenge',
    exp: Math.floor(Date.now() / 1000) + OTP_CHALLENGE_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${HEADER}.${body}.${sign(`${HEADER}.${body}`)}`;
}

export function verifyOtpChallengeToken(token: string): OtpChallengePayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    if (header !== HEADER) return null;
    if (!safeEqualText(signature, sign(`${header}.${body}`))) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as OtpChallengePayload;
    if (payload.purpose !== 'otp_challenge') return null;
    if (typeof payload.uid !== 'number' || typeof payload.email !== 'string') return null;
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [header, body, signature] = parts;

    // Hanya terima header yang kita buat sendiri
    if (header !== HEADER) return null;
    if (!safeEqualText(signature, sign(`${header}.${body}`))) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;

    // exp wajib ada dan belum lewat
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.role !== 'superadmin' && payload.role !== 'admin' && payload.role !== 'admin_psmb') return null;

    return payload;
  } catch {
    return null;
  }
}