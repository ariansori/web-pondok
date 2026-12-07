"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.countBahtsuDownload = exports.deleteBahtsu = exports.updateBahtsu = exports.createBahtsu = exports.getBahtsu = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
// Rakit deskripsi dari field terstruktur jika deskripsi tidak dikirim
function buildDeskripsi(body) {
    if (body.deskripsi)
        return String(body.deskripsi);
    const { tashawwur, hukum, dalil, referensi } = body;
    if (!tashawwur && !hukum)
        return undefined;
    return [
        tashawwur ? `Tashawwur: ${tashawwur}` : '',
        hukum ? `Hukum: ${hukum}` : '',
        dalil ? `Dalil: ${dalil}` : '',
        referensi ? `Referensi: ${referensi}` : '',
    ]
        .filter(Boolean)
        .join('\n\n');
}
// GET /api/forum/bahtsu?kategori=&tahun=&search=&limit=
exports.getBahtsu = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { kategori, tahun, search } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const conditions = [];
    const params = [];
    if (kategori && kategori !== 'Semua Kategori' && kategori !== 'all') {
        conditions.push('kategori = ?');
        params.push(String(kategori));
    }
    if (tahun && tahun !== 'Semua Tahun' && tahun !== 'all') {
        conditions.push('tahun = ?');
        params.push(Number(tahun));
    }
    if (search) {
        conditions.push('(judul LIKE ? OR deskripsi LIKE ?)');
        const s = `%${String(search)}%`;
        params.push(s, s);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    try {
        const [rows] = await connection_1.default.query(`SELECT * FROM bahtsu_masail ${where} ORDER BY tahun DESC, id DESC LIMIT ?`, [...params, limit]);
        res.json({ success: true, data: rows });
    }
    catch {
        res.json({ success: true, data: [] });
    }
});
// POST /api/forum/bahtsu (admin)
exports.createBahtsu = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const judul = (0, validate_1.text)(body.judul, 200);
    const kategori = (0, validate_1.text)(body.kategori, 50) || 'Fiqih Ibadah';
    const tahun = Number(body.tahun) || new Date().getFullYear();
    const deskripsi = buildDeskripsi(body);
    if (!judul || !deskripsi) {
        (0, validate_1.fail)(res, 400, 'Judul dan pembahasan bahtsu masail wajib diisi');
        return;
    }
    const fileUrl = (0, validate_1.text)(body.file_url, 500) || null;
    if (fileUrl && !(0, validate_1.isSafeAssetUrl)(fileUrl)) {
        (0, validate_1.fail)(res, 400, 'URL dokumen tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('INSERT INTO bahtsu_masail (judul, kategori, tahun, deskripsi, file_url) VALUES (?, ?, ?, ?, ?)', [judul, kategori, tahun, deskripsi, fileUrl]);
    res.status(201).json({
        success: true,
        message: 'Data Bahtsu Masail berhasil ditambahkan',
        data: { id: result.insertId },
    });
});
// PUT /api/forum/bahtsu/:id (admin) — hanya field yang dikirim yang diubah
exports.updateBahtsu = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const body = req.body ?? {};
    const fields = [];
    const params = [];
    if (body.judul !== undefined) {
        const judul = (0, validate_1.text)(body.judul, 200);
        if (!judul) {
            (0, validate_1.fail)(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fields.push('judul = ?');
        params.push(judul);
    }
    if (body.kategori !== undefined) {
        fields.push('kategori = ?');
        params.push((0, validate_1.text)(body.kategori, 50));
    }
    if (body.tahun !== undefined) {
        fields.push('tahun = ?');
        params.push(Number(body.tahun));
    }
    const deskripsi = buildDeskripsi(body);
    if (deskripsi !== undefined) {
        fields.push('deskripsi = ?');
        params.push(deskripsi);
    }
    if (body.file_url !== undefined) {
        const fileUrl = (0, validate_1.text)(body.file_url, 500) || null;
        if (fileUrl && !(0, validate_1.isSafeAssetUrl)(fileUrl)) {
            (0, validate_1.fail)(res, 400, 'URL dokumen tidak valid');
            return;
        }
        fields.push('file_url = ?');
        params.push(fileUrl);
    }
    if (fields.length === 0) {
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    const [result] = await connection_1.default.query(`UPDATE bahtsu_masail SET ${fields.join(', ')} WHERE id = ?`, [...params, id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Dokumen tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Dokumen Bahtsu Masail berhasil diperbarui' });
});
// DELETE /api/forum/bahtsu/:id (admin)
exports.deleteBahtsu = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM bahtsu_masail WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Dokumen tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Dokumen Bahtsu Masail berhasil dihapus' });
});
// POST /api/forum/bahtsu/:id/download (publik) — tambah hitungan unduhan
exports.countBahtsuDownload = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    await connection_1.default.query('UPDATE bahtsu_masail SET download_count = download_count + 1 WHERE id = ?', [id]);
    res.json({ success: true });
});
//# sourceMappingURL=bahtsu.js.map