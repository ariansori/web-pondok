"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const crypto_1 = __importDefault(require("crypto"));
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const auth_1 = require("../middleware/auth");
const fileMagic_1 = require("../lib/fileMagic");
const router = (0, express_1.Router)();
// Pastikan direktori uploads tersedia (mendukung UPLOAD_DIR eksternal untuk Hostinger/production)
const uploadsDir = process.env.UPLOAD_DIR
    ? path_1.default.resolve(process.env.UPLOAD_DIR)
    : path_1.default.resolve(__dirname, '../../uploads');
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
// Daftar MIME yang diizinkan (SVG ditolak untuk mencegah Stored XSS / active content)
const PUBLIC_ALLOWED_MIMES = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'application/pdf': '.pdf',
};
const MAGIC_ALLOWED_LIST = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
];
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        // Jangan pernah pakai ekstensi dari file.originalname; ambil dari allowlist MIME
        const ext = PUBLIC_ALLOWED_MIMES[file.mimetype] || '.bin';
        const cleanBaseName = path_1.default
            .basename(file.originalname, path_1.default.extname(file.originalname))
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '')
            .slice(0, 30);
        const uniqueSuffix = `${Date.now()}-${crypto_1.default.randomUUID().slice(0, 8)}`;
        cb(null, `${cleanBaseName || 'file'}-${uniqueSuffix}${ext}`);
    },
});
const fileFilter = (_req, file, cb) => {
    if (Object.prototype.hasOwnProperty.call(PUBLIC_ALLOWED_MIMES, file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Hanya file gambar (JPEG, PNG, WEBP, GIF) atau PDF yang diperbolehkan'));
    }
};
const upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
    },
});
function safeUnlink(filePath) {
    try {
        if (fs_1.default.existsSync(filePath))
            fs_1.default.unlinkSync(filePath);
    }
    catch {
        // ignore cleanup error
    }
}
// POST /api/upload — unggah satu media publik (khusus admin Web Profile & superadmin)
router.post('/', ...auth_1.requireAdmin, (req, res) => {
    upload.single('file')(req, res, (err) => {
        if (err instanceof multer_1.default.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                res.status(400).json({ success: false, message: 'Ukuran file maksimal 10MB' });
                return;
            }
            res.status(400).json({ success: false, message: err.message });
            return;
        }
        else if (err) {
            res.status(400).json({ success: false, message: err.message || 'Gagal mengunggah file' });
            return;
        }
        if (!req.file) {
            res.status(400).json({ success: false, message: 'Tidak ada file yang diunggah' });
            return;
        }
        // Verifikasi magic bytes file aktual di disk
        const detected = (0, fileMagic_1.validateUploadedFileMagic)(req.file.path, MAGIC_ALLOWED_LIST);
        if (!detected) {
            safeUnlink(req.file.path);
            res.status(400).json({
                success: false,
                message: 'Isi file tidak cocok dengan format JPEG, PNG, WEBP, GIF, atau PDF yang valid',
            });
            return;
        }
        // Pastikan ekstensi di disk selaras dengan hasil deteksi magic bytes
        let finalFilename = req.file.filename;
        if (path_1.default.extname(finalFilename).toLowerCase() !== detected.ext) {
            const renamed = `${finalFilename.slice(0, -path_1.default.extname(finalFilename).length)}${detected.ext}`;
            const newPath = path_1.default.join(uploadsDir, renamed);
            try {
                fs_1.default.renameSync(req.file.path, newPath);
                finalFilename = renamed;
            }
            catch {
                safeUnlink(req.file.path);
                res.status(500).json({ success: false, message: 'Gagal memproses file yang diunggah' });
                return;
            }
        }
        res.json({
            success: true,
            message: 'File berhasil diunggah',
            data: {
                url: `/uploads/${finalFilename}`,
                filename: finalFilename,
                mimetype: detected.mime,
                size: req.file.size,
            },
        });
    });
});
exports.default = router;
//# sourceMappingURL=upload.js.map