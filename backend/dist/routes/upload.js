"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Pastikan direktori uploads tersedia (mendukung UPLOAD_DIR eksternal untuk Hostinger/production)
const uploadsDir = process.env.UPLOAD_DIR
    ? path_1.default.resolve(process.env.UPLOAD_DIR)
    : path_1.default.resolve(__dirname, '../../uploads');
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
// Konfigurasi penyimpanan multer
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname).toLowerCase();
        const cleanBaseName = path_1.default
            .basename(file.originalname, ext)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '-')
            .slice(0, 30);
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `${cleanBaseName || 'file'}-${uniqueSuffix}${ext}`);
    },
});
// Filter tipe file (gambar)
const fileFilter = (_req, file, cb) => {
    const allowedMimes = [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'image/svg+xml',
        'application/pdf',
    ];
    if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Hanya file gambar (JPEG, PNG, WEBP, GIF, SVG) yang diperbolehkan'));
    }
};
const upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB
    },
});
// POST /api/upload — unggah satu gambar publik (Web Profile admin & PSMB admin untuk brosur/CMS)
router.post('/', ...auth_1.requireAnyAdmin, (req, res) => {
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
        const fileUrl = `/uploads/${req.file.filename}`;
        res.json({
            success: true,
            message: 'File berhasil diunggah',
            data: {
                url: fileUrl,
                filename: req.file.filename,
                mimetype: req.file.mimetype,
                size: req.file.size,
            },
        });
    });
});
exports.default = router;
//# sourceMappingURL=upload.js.map