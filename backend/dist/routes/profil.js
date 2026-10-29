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
// GET /api/profil — all key-value pairs
router.get('/', (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    try {
        const [rows] = await connection_1.default.query('SELECT key_name, value FROM profil');
        const data = rows.reduce((acc, row) => {
            acc[row.key_name] = row.value;
            return acc;
        }, {});
        res.json({ success: true, data });
    }
    catch {
        res.json({ success: true, data: {} });
    }
}));
// PUT /api/profil — update or insert key-value pairs (admin only)
router.put('/', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const updates = req.body;
    if (!updates || typeof updates !== 'object') {
        res.status(400).json({ success: false, message: 'Data tidak valid' });
        return;
    }
    for (const [key, value] of Object.entries(updates)) {
        if (value !== undefined) {
            await connection_1.default.query('INSERT INTO profil (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [key, String(value)]);
        }
    }
    res.json({ success: true, message: 'Profil pesantren berhasil diperbarui' });
}));
// GET /api/profil/sejarah
router.get('/sejarah', (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    try {
        const [rows] = await connection_1.default.query('SELECT * FROM sejarah ORDER BY sort_order ASC, tahun ASC');
        res.json({ success: true, data: rows });
    }
    catch {
        res.json({ success: true, data: [] });
    }
}));
// POST /api/profil/sejarah — tambah milestone sejarah (admin only)
router.post('/sejarah', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { tahun, judul, deskripsi, sort_order, foto_url } = req.body;
    if (!tahun || !judul) {
        res.status(400).json({ success: false, message: 'Tahun dan judul wajib diisi' });
        return;
    }
    await connection_1.default.query('INSERT INTO sejarah (tahun, judul, deskripsi, sort_order, foto_url) VALUES (?, ?, ?, ?, ?)', [Number(tahun), judul, deskripsi || null, sort_order || 0, foto_url || null]);
    res.json({ success: true, message: 'Milestone sejarah berhasil ditambahkan' });
}));
// PUT /api/profil/sejarah/:id — update milestone sejarah (admin only)
router.put('/sejarah/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
    }
    const { tahun, judul, deskripsi, sort_order, foto_url } = req.body;
    if (!tahun || !judul) {
        res.status(400).json({ success: false, message: 'Tahun dan judul wajib diisi' });
        return;
    }
    await connection_1.default.query('UPDATE sejarah SET tahun=?, judul=?, deskripsi=?, sort_order=?, foto_url=? WHERE id=?', [Number(tahun), judul, deskripsi || null, sort_order || 0, foto_url || null, id]);
    res.json({ success: true, message: 'Milestone sejarah berhasil diperbarui' });
}));
// DELETE /api/profil/sejarah/:id — hapus milestone sejarah (admin only)
router.delete('/sejarah/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
    }
    await connection_1.default.query('DELETE FROM sejarah WHERE id = ?', [id]);
    res.json({ success: true, message: 'Milestone sejarah berhasil dihapus' });
}));
// GET /api/profil/filosofi
router.get('/filosofi', (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    try {
        const [rows] = await connection_1.default.query('SELECT * FROM filosofi_lambang ORDER BY sort_order ASC, id ASC');
        res.json({ success: true, data: rows });
    }
    catch {
        res.json({ success: true, data: [] });
    }
}));
// POST /api/profil/filosofi — tambah elemen filosofi lambang (admin only)
router.post('/filosofi', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { simbol, makna, icon, gambar, sort_order } = req.body;
    if (!simbol || !simbol.trim() || !makna || !makna.trim()) {
        res.status(400).json({ success: false, message: 'Simbol dan makna filosofi wajib diisi' });
        return;
    }
    const [result] = await connection_1.default.query('INSERT INTO filosofi_lambang (simbol, makna, icon, gambar, sort_order) VALUES (?, ?, ?, ?, ?)', [simbol.trim(), makna.trim(), icon || null, gambar || null, sort_order ? Number(sort_order) : 0]);
    res.status(201).json({
        success: true,
        message: 'Elemen filosofi lambang berhasil ditambahkan',
        data: { id: result.insertId },
    });
}));
// PUT /api/profil/filosofi/:id — update elemen filosofi lambang (admin only)
router.put('/filosofi/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
    }
    const { simbol, makna, icon, gambar, sort_order } = req.body;
    if (!simbol || !simbol.trim() || !makna || !makna.trim()) {
        res.status(400).json({ success: false, message: 'Simbol dan makna filosofi wajib diisi' });
        return;
    }
    await connection_1.default.query('UPDATE filosofi_lambang SET simbol = ?, makna = ?, icon = ?, gambar = ?, sort_order = ? WHERE id = ?', [simbol.trim(), makna.trim(), icon || null, gambar || null, sort_order ? Number(sort_order) : 0, id]);
    res.json({ success: true, message: 'Elemen filosofi lambang berhasil diperbarui' });
}));
// DELETE /api/profil/filosofi/:id — hapus elemen filosofi lambang (admin only)
router.delete('/filosofi/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ success: false, message: 'ID tidak valid' });
        return;
    }
    await connection_1.default.query('DELETE FROM filosofi_lambang WHERE id = ?', [id]);
    res.json({ success: true, message: 'Elemen filosofi lambang berhasil dihapus' });
}));
exports.default = router;
//# sourceMappingURL=profil.js.map