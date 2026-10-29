"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// GET /api/penulis — daftar seluruh penulis
router.get('/', (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    try {
        const [rows] = await connection_1.default.query('SELECT id, nama, peran, bio, foto_url, created_at, updated_at FROM penulis ORDER BY nama ASC');
        res.json({ success: true, data: rows });
    }
    catch {
        res.json({ success: true, data: [] });
    }
}));
// POST /api/penulis — tambah penulis baru (admin only)
router.post('/', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { nama, peran, bio, foto_url } = req.body;
    if (!nama || !nama.trim()) {
        res.status(400).json({ success: false, message: 'Nama penulis wajib diisi' });
        return;
    }
    try {
        const [result] = await connection_1.default.query('INSERT INTO penulis (nama, peran, bio, foto_url) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE peran = VALUES(peran), bio = VALUES(bio), foto_url = VALUES(foto_url)', [nama.trim(), peran || 'Dewan Asatidz & Pengajar', bio || null, foto_url || null]);
        const insertId = result.insertId;
        res.status(201).json({
            success: true,
            message: 'Penulis berhasil ditambahkan',
            data: { id: insertId, nama: nama.trim(), peran, bio, foto_url },
        });
    }
    catch (err) {
        res.status(400).json({ success: false, message: err.message || 'Gagal menyimpan penulis' });
    }
}));
// PUT /api/penulis/:id — update profil penulis (admin only)
router.put('/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    const { nama, peran, bio, foto_url } = req.body;
    if (!nama || !nama.trim()) {
        res.status(400).json({ success: false, message: 'Nama penulis wajib diisi' });
        return;
    }
    await connection_1.default.query('UPDATE penulis SET nama = ?, peran = ?, bio = ?, foto_url = ?, updated_at = NOW() WHERE id = ?', [nama.trim(), peran || 'Dewan Asatidz & Pengajar', bio || null, foto_url || null, id]);
    res.json({ success: true, message: 'Profil penulis berhasil diperbarui' });
}));
exports.default = router;
//# sourceMappingURL=penulis.js.map