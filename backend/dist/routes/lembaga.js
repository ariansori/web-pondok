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
// GET /api/lembaga — publik (aktif saja) + admin terautentikasi (semua termasuk non-aktif)
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { kategori, admin } = req.query;
    const authUser = admin === 'true' ? await (0, auth_1.authenticateBearerHeader)(req.headers.authorization) : null;
    const includeInactive = Boolean(authUser && (authUser.role === 'admin' || authUser.role === 'superadmin'));
    let query = includeInactive ? 'SELECT * FROM lembaga' : 'SELECT * FROM lembaga WHERE aktif = TRUE';
    const params = [];
    if (kategori && (kategori === 'dloruriyat' || kategori === 'hajiyat')) {
        query += includeInactive ? ' WHERE kategori = ?' : ' AND kategori = ?';
        params.push(kategori);
    }
    query += ' ORDER BY sort_order ASC, id ASC';
    const [rows] = await connection_1.default.query(query, params);
    res.json({ success: true, data: rows });
}));
// GET /api/lembaga/:idOrSlug — menerima ID angka maupun singkatan (mis. "maq").
router.get('/:idOrSlug', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const key = String(req.params.idOrSlug).trim();
    const numericId = Number(key);
    const [rows] = await connection_1.default.query(Number.isInteger(numericId) && numericId > 0
        ? 'SELECT * FROM lembaga WHERE id = ? LIMIT 1'
        : 'SELECT * FROM lembaga WHERE LOWER(singkatan) = LOWER(?) LIMIT 1', [Number.isInteger(numericId) && numericId > 0 ? numericId : key]);
    const data = rows[0];
    if (!data) {
        res.status(404).json({ success: false, message: 'Lembaga tidak ditemukan' });
        return;
    }
    res.json({ success: true, data });
}));
// POST /api/lembaga — tambah lembaga baru (admin only)
router.post('/', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { nama, singkatan, kategori, deskripsi, kurikulum, kegiatan, galeri, info_pendaftaran, icon, sort_order, aktif } = req.body;
    if (!(0, validate_1.text)(nama))
        return (0, validate_1.fail)(res, 400, 'Nama lembaga wajib diisi');
    if (!kategori || !['dloruriyat', 'hajiyat'].includes(kategori)) {
        return (0, validate_1.fail)(res, 400, 'Kategori harus dloruriyat atau hajiyat');
    }
    await connection_1.default.query(`INSERT INTO lembaga (nama, singkatan, kategori, deskripsi, kurikulum, kegiatan, galeri, info_pendaftaran, icon, sort_order, aktif)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
        nama,
        singkatan || null,
        kategori,
        deskripsi || null,
        kurikulum || null,
        kegiatan || null,
        galeri || null,
        info_pendaftaran || null,
        icon || null,
        sort_order || 0,
        aktif !== false,
    ]);
    res.json({ success: true, message: 'Lembaga berhasil ditambahkan' });
}));
// PUT /api/lembaga/:id — update lembaga (admin only)
router.put('/:id', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
        return (0, validate_1.fail)(res, 400, 'ID tidak valid');
    const { nama, singkatan, kategori, deskripsi, kurikulum, kegiatan, galeri, info_pendaftaran, icon, sort_order, aktif } = req.body;
    if (!(0, validate_1.text)(nama))
        return (0, validate_1.fail)(res, 400, 'Nama lembaga wajib diisi');
    if (!kategori || !['dloruriyat', 'hajiyat'].includes(kategori)) {
        return (0, validate_1.fail)(res, 400, 'Kategori harus dloruriyat atau hajiyat');
    }
    await connection_1.default.query(`UPDATE lembaga SET nama=?, singkatan=?, kategori=?, deskripsi=?, kurikulum=?, kegiatan=?, galeri=?, info_pendaftaran=?, icon=?, sort_order=?, aktif=?
     WHERE id=?`, [
        nama,
        singkatan || null,
        kategori,
        deskripsi || null,
        kurikulum || null,
        kegiatan || null,
        galeri || null,
        info_pendaftaran || null,
        icon || null,
        sort_order || 0,
        aktif !== false,
        id,
    ]);
    res.json({ success: true, message: 'Lembaga berhasil diperbarui' });
}));
// DELETE /api/lembaga/:id — hapus lembaga (admin only)
router.delete('/:id', auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0)
        return (0, validate_1.fail)(res, 400, 'ID tidak valid');
    await connection_1.default.query('DELETE FROM lembaga WHERE id = ?', [id]);
    res.json({ success: true, message: 'Lembaga berhasil dihapus' });
}));
exports.default = router;
//# sourceMappingURL=lembaga.js.map