"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteGaleri = exports.updateGaleri = exports.createGaleri = exports.getGaleriById = exports.getGaleri = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
const TIPE = ['foto', 'video'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALL_VALUES = ['', 'Semua', 'all'];
// GET /api/galeri?tipe=foto&kategori=Kegiatan&limit=50
exports.getGaleri = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const tipe = (0, validate_1.text)(req.query.tipe, 10).toLowerCase();
    const kategori = (0, validate_1.text)(req.query.kategori, 50);
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
    const conditions = [];
    const params = [];
    if ((0, validate_1.isOneOf)(TIPE, tipe)) {
        conditions.push('tipe = ?');
        params.push(tipe);
    }
    if (!ALL_VALUES.includes(kategori)) {
        conditions.push('kategori = ?');
        params.push(kategori);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await connection_1.default.query(`SELECT * FROM galeri ${where} ORDER BY tanggal DESC, id DESC LIMIT ?`, [...params, limit]);
    res.json({ success: true, data: rows });
});
// GET /api/galeri/:id
exports.getGaleriById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [rows] = await connection_1.default.query('SELECT * FROM galeri WHERE id = ?', [id]);
    if (rows.length === 0) {
        (0, validate_1.fail)(res, 404, 'Item galeri tidak ditemukan');
        return;
    }
    res.json({ success: true, data: rows[0] });
});
const isSafeMediaUrl = (val) => {
    const trimmed = val.trim();
    if (!trimmed || trimmed.startsWith('//'))
        return false;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) {
        return true;
    }
    return (0, validate_1.isHttpUrl)(trimmed);
};
// POST /api/galeri (admin)
exports.createGaleri = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const judul = (0, validate_1.text)(body.judul, 150);
    const url = (0, validate_1.text)(body.url, 500);
    const tipe = body.tipe ?? 'foto';
    const thumbnailInput = (0, validate_1.text)(body.thumbnail, 500);
    const tanggal = (0, validate_1.text)(body.tanggal, 10) || null;
    if (!judul || !url) {
        (0, validate_1.fail)(res, 400, 'Judul dan URL foto/video wajib diisi');
        return;
    }
    if (!isSafeMediaUrl(url) || (thumbnailInput && !isSafeMediaUrl(thumbnailInput))) {
        (0, validate_1.fail)(res, 400, 'URL tidak valid. Gunakan tautan http/https atau upload file gambar/video');
        return;
    }
    if (!(0, validate_1.isOneOf)(TIPE, tipe)) {
        (0, validate_1.fail)(res, 400, 'Tipe harus foto atau video');
        return;
    }
    if (tanggal && !DATE_REGEX.test(tanggal)) {
        (0, validate_1.fail)(res, 400, 'Format tanggal harus YYYY-MM-DD');
        return;
    }
    // Foto: gambar itu sendiri jadi thumbnail. Video: gunakan thumbnailInput jika ada.
    const thumbnail = thumbnailInput || (tipe === 'foto' ? url : '');
    const [result] = await connection_1.default.query(`INSERT INTO galeri (judul, deskripsi, tipe, url, thumbnail, kategori, tanggal)
     VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURDATE()))`, [judul, (0, validate_1.text)(body.deskripsi, 1000), tipe, url, thumbnail, (0, validate_1.text)(body.kategori, 50) || 'Kegiatan', tanggal]);
    res.status(201).json({ success: true, message: 'Item galeri berhasil ditambahkan', data: { id: result.insertId } });
});
// PUT /api/galeri/:id (admin) — hanya field yang dikirim yang diubah
exports.updateGaleri = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const body = req.body ?? {};
    const fields = [];
    const params = [];
    if (body.judul !== undefined) {
        const judul = (0, validate_1.text)(body.judul, 150);
        if (!judul) {
            (0, validate_1.fail)(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fields.push('judul = ?');
        params.push(judul);
    }
    if (body.deskripsi !== undefined) {
        fields.push('deskripsi = ?');
        params.push((0, validate_1.text)(body.deskripsi, 1000));
    }
    if (body.kategori !== undefined) {
        const kategori = (0, validate_1.text)(body.kategori, 50);
        if (!kategori) {
            (0, validate_1.fail)(res, 400, 'Kategori tidak boleh kosong');
            return;
        }
        fields.push('kategori = ?');
        params.push(kategori);
    }
    if (body.tipe !== undefined) {
        if (!(0, validate_1.isOneOf)(TIPE, body.tipe)) {
            (0, validate_1.fail)(res, 400, 'Tipe harus foto atau video');
            return;
        }
        fields.push('tipe = ?');
        params.push(body.tipe);
    }
    if (body.url !== undefined) {
        const url = (0, validate_1.text)(body.url, 500);
        if (!isSafeMediaUrl(url)) {
            (0, validate_1.fail)(res, 400, 'URL tidak valid. Gunakan tautan http/https atau upload file gambar/video');
            return;
        }
        fields.push('url = ?');
        params.push(url);
    }
    if (body.thumbnail !== undefined) {
        const thumbnail = (0, validate_1.text)(body.thumbnail, 500); // '' = hapus thumbnail
        if (thumbnail && !isSafeMediaUrl(thumbnail)) {
            (0, validate_1.fail)(res, 400, 'URL thumbnail tidak valid. Gunakan tautan http/https atau upload file gambar');
            return;
        }
        fields.push('thumbnail = ?');
        params.push(thumbnail);
    }
    if (body.tanggal !== undefined) {
        const tanggal = (0, validate_1.text)(body.tanggal, 10);
        if (!DATE_REGEX.test(tanggal)) {
            (0, validate_1.fail)(res, 400, 'Format tanggal harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal = ?');
        params.push(tanggal);
    }
    if (fields.length === 0) {
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    const [result] = await connection_1.default.query(`UPDATE galeri SET ${fields.join(', ')} WHERE id = ?`, [
        ...params,
        id,
    ]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Item galeri tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Item galeri berhasil diperbarui' });
});
// DELETE /api/galeri/:id (admin)
exports.deleteGaleri = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM galeri WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Item galeri tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Item galeri berhasil dihapus' });
});
//# sourceMappingURL=galeri.js.map