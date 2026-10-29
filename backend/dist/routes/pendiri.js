"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const validate_1 = require("../lib/validate");
const router = (0, express_1.Router)();
// GET /api/pendiri — daftar pendiri (publik & admin)
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { admin } = req.query;
    const query = admin === 'true'
        ? 'SELECT * FROM pendiri ORDER BY sort_order ASC, id ASC'
        : 'SELECT * FROM pendiri WHERE aktif = TRUE ORDER BY sort_order ASC, id ASC';
    try {
        const [rows] = await connection_1.default.query(query);
        res.json({ success: true, data: rows });
    }
    catch {
        res.json({ success: true, data: [] });
    }
}));
// GET /api/pendiri/:id — detail pendiri by id
router.get('/:id', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
        return (0, validate_1.fail)(res, 400, 'ID tidak valid');
    const [rows] = await connection_1.default.query('SELECT * FROM pendiri WHERE id = ? LIMIT 1', [id]);
    const data = rows[0];
    if (!data)
        return (0, validate_1.fail)(res, 404, 'Data pendiri tidak ditemukan');
    res.json({ success: true, data });
}));
// POST /api/pendiri — tambah pendiri baru (admin only)
router.post('/', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { nama, gelar, jabatan, periode, tempat_tanggal_lahir, foto_url, bio_singkat, riwayat_pendidikan, perjuangan, visi_misi, kutipan, sort_order, aktif, } = req.body;
    if (!(0, validate_1.text)(nama))
        return (0, validate_1.fail)(res, 400, 'Nama pendiri wajib diisi');
    const [result] = await connection_1.default.query(`INSERT INTO pendiri (
        nama, gelar, jabatan, periode, tempat_tanggal_lahir, foto_url,
        bio_singkat, riwayat_pendidikan, perjuangan, visi_misi, kutipan,
        sort_order, aktif
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        nama.trim(),
        gelar || null,
        jabatan || null,
        periode || null,
        tempat_tanggal_lahir || null,
        foto_url || null,
        bio_singkat || null,
        riwayat_pendidikan || null,
        perjuangan || null,
        visi_misi || null,
        kutipan || null,
        sort_order ? Number(sort_order) : 0,
        aktif !== false,
    ]);
    const insertId = result.insertId;
    res.status(201).json({
        success: true,
        message: 'Data pendiri berhasil ditambahkan',
        data: { id: insertId, nama: nama.trim() },
    });
}));
// PUT /api/pendiri/:id — perbarui pendiri (admin only)
router.put('/:id', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
        return (0, validate_1.fail)(res, 400, 'ID tidak valid');
    const { nama, gelar, jabatan, periode, tempat_tanggal_lahir, foto_url, bio_singkat, riwayat_pendidikan, perjuangan, visi_misi, kutipan, sort_order, aktif, } = req.body;
    if (!(0, validate_1.text)(nama))
        return (0, validate_1.fail)(res, 400, 'Nama pendiri wajib diisi');
    await connection_1.default.query(`UPDATE pendiri SET
        nama = ?,
        gelar = ?,
        jabatan = ?,
        periode = ?,
        tempat_tanggal_lahir = ?,
        foto_url = ?,
        bio_singkat = ?,
        riwayat_pendidikan = ?,
        perjuangan = ?,
        visi_misi = ?,
        kutipan = ?,
        sort_order = ?,
        aktif = ?
      WHERE id = ?`, [
        nama.trim(),
        gelar || null,
        jabatan || null,
        periode || null,
        tempat_tanggal_lahir || null,
        foto_url || null,
        bio_singkat || null,
        riwayat_pendidikan || null,
        perjuangan || null,
        visi_misi || null,
        kutipan || null,
        sort_order ? Number(sort_order) : 0,
        aktif !== false,
        id,
    ]);
    res.json({ success: true, message: 'Data pendiri berhasil diperbarui' });
}));
// DELETE /api/pendiri/:id — hapus pendiri (admin only)
router.delete('/:id', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
        return (0, validate_1.fail)(res, 400, 'ID tidak valid');
    await connection_1.default.query('DELETE FROM pendiri WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data pendiri berhasil dihapus' });
}));
exports.default = router;
//# sourceMappingURL=pendiri.js.map