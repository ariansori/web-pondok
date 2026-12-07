"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.psmbPrivateUpload = exports.PSMB_PRIVATE_DIR = void 0;
exports.resolvePrivateFile = resolvePrivateFile;
exports.removePrivateFile = removePrivateFile;
exports.generateAccessCode = generateAccessCode;
exports.formatRegistrationNumber = formatRegistrationNumber;
exports.formatReceiptNumber = formatReceiptNumber;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
// Direktori penyimpanan PRIVAT untuk berkas pendaftar & bukti transfer (TIDAK di-expose via express.static)
// Mendukung PRIVATE_UPLOAD_DIR eksternal agar tidak terhapus saat redeploy Git di Hostinger
exports.PSMB_PRIVATE_DIR = process.env.PRIVATE_UPLOAD_DIR
    ? path_1.default.resolve(process.env.PRIVATE_UPLOAD_DIR)
    : path_1.default.resolve(__dirname, '../../private_uploads/psmb');
if (!fs_1.default.existsSync(exports.PSMB_PRIVATE_DIR)) {
    fs_1.default.mkdirSync(exports.PSMB_PRIVATE_DIR, { recursive: true });
}
const ALLOWED_MIMES = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
};
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        if (!fs_1.default.existsSync(exports.PSMB_PRIVATE_DIR)) {
            fs_1.default.mkdirSync(exports.PSMB_PRIVATE_DIR, { recursive: true });
        }
        cb(null, exports.PSMB_PRIVATE_DIR);
    },
    filename: (_req, file, cb) => {
        const ext = ALLOWED_MIMES[file.mimetype] || '.bin';
        const randomName = `${Date.now()}-${crypto_1.default.randomUUID()}${ext}`;
        cb(null, randomName);
    },
});
const fileFilter = (_req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(ALLOWED_MIMES, file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Format file harus berupa JPG, PNG, WEBP, atau PDF'));
    }
};
exports.psmbPrivateUpload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // Maksimal 5MB per berkas/bukti transfer
    },
});
/** Resolve path file privat dengan proteksi path traversal. */
function resolvePrivateFile(storedFilename) {
    if (!storedFilename)
        return null;
    const safeName = path_1.default.basename(storedFilename);
    const fullPath = path_1.default.resolve(exports.PSMB_PRIVATE_DIR, safeName);
    const rootWithSep = exports.PSMB_PRIVATE_DIR.endsWith(path_1.default.sep) ? exports.PSMB_PRIVATE_DIR : `${exports.PSMB_PRIVATE_DIR}${path_1.default.sep}`;
    if (!fullPath.startsWith(rootWithSep))
        return null;
    return fullPath;
}
/** Hapus file privat di disk secara aman (diam bila file sudah tidak ada). */
function removePrivateFile(storedFilename) {
    const fullPath = resolvePrivateFile(storedFilename);
    if (!fullPath)
        return;
    try {
        if (fs_1.default.existsSync(fullPath)) {
            fs_1.default.unlinkSync(fullPath);
        }
    }
    catch {
        // Abaikan error IO saat cleanup agar tidak menggagalkan transaksi utama
    }
}
/** Generate kode akses 10 karakter (tanpa huruf ambigu I/O/0/1; ~50-bit entropi) untuk tracking & upload susulan. */
function generateAccessCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const length = 10;
    const bytes = crypto_1.default.randomBytes(length);
    let code = '';
    for (let i = 0; i < length; i++) {
        code += chars[bytes[i] % chars.length];
    }
    return code;
}
/** Format nomor pendaftaran unik, misal: PSMB-2627-0042 */
function formatRegistrationNumber(tahunAjaran, id) {
    const digits = (tahunAjaran || '').match(/\d{4}/g);
    const yearCode = digits && digits.length >= 2
        ? `${digits[0].slice(-2)}${digits[1].slice(-2)}`
        : String(new Date().getFullYear());
    return `PSMB-${yearCode}-${String(id).padStart(4, '0')}`;
}
/** Format nomor kwitansi pembayaran lunas, misal: KW-PSMB-2026-0042 */
function formatReceiptNumber(registrationId) {
    const year = new Date().getFullYear();
    return `KW-PSMB-${year}-${String(registrationId).padStart(4, '0')}`;
}
//# sourceMappingURL=psmbStorage.js.map