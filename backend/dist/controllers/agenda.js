"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAgenda = exports.updateAgenda = exports.createAgenda = exports.getAgendaById = exports.getAgendas = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
const STATUSES = ['upcoming', 'ongoing', 'done'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
// GET /api/agenda?status=&kategori=&limit=
exports.getAgendas = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { status, kategori } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const conditions = [];
    const params = [];
    if (status) {
        conditions.push('status = ?');
        params.push(String(status));
    }
    if (kategori && kategori !== 'Semua') {
        conditions.push('kategori = ?');
        params.push(String(kategori));
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await connection_1.default.query(`SELECT * FROM agenda ${where}
     ORDER BY FIELD(status, 'ongoing', 'upcoming', 'done'),
              IF(status = 'done', -TO_DAYS(tanggal_mulai), TO_DAYS(tanggal_mulai))
     LIMIT ?`, [...params, limit]);
    res.json({ success: true, data: rows });
});
// GET /api/agenda/:id
exports.getAgendaById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [rows] = await connection_1.default.query('SELECT * FROM agenda WHERE id = ?', [id]);
    if (rows.length === 0) {
        (0, validate_1.fail)(res, 404, 'Agenda tidak ditemukan');
        return;
    }
    res.json({ success: true, data: rows[0] });
});
// POST /api/agenda (admin)
exports.createAgenda = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const judul = (0, validate_1.text)(body.judul, 200);
    const mulai = (0, validate_1.text)(body.tanggal_mulai, 10);
    const selesai = (0, validate_1.text)(body.tanggal_selesai, 10) || null;
    const status = body.status ?? 'upcoming';
    if (!judul || !mulai) {
        (0, validate_1.fail)(res, 400, 'Judul dan tanggal mulai wajib diisi');
        return;
    }
    if (!DATE_REGEX.test(mulai) || (selesai && !DATE_REGEX.test(selesai))) {
        (0, validate_1.fail)(res, 400, 'Format tanggal harus YYYY-MM-DD');
        return;
    }
    if (selesai && selesai < mulai) {
        (0, validate_1.fail)(res, 400, 'Tanggal selesai tidak boleh sebelum tanggal mulai');
        return;
    }
    if (!(0, validate_1.isOneOf)(STATUSES, status)) {
        (0, validate_1.fail)(res, 400, 'Status tidak valid');
        return;
    }
    const gambarUrl = (0, validate_1.text)(body.gambar_url, 500) || null;
    if (gambarUrl && !(0, validate_1.isSafeAssetUrl)(gambarUrl)) {
        (0, validate_1.fail)(res, 400, 'URL gambar agenda tidak valid');
        return;
    }
    const [result] = await connection_1.default.query(`INSERT INTO agenda (judul, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, kategori, status, gambar_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
        judul,
        (0, validate_1.text)(body.deskripsi, 5000),
        mulai,
        selesai,
        (0, validate_1.text)(body.lokasi, 200),
        (0, validate_1.text)(body.kategori, 50) || 'Umum',
        status,
        gambarUrl,
    ]);
    res.status(201).json({ success: true, message: 'Agenda berhasil ditambahkan', data: { id: result.insertId } });
});
// PUT /api/agenda/:id (admin) — hanya field yang dikirim yang diubah
exports.updateAgenda = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const body = req.body ?? {};
    const fields = [];
    const params = [];
    const textFields = { judul: 200, deskripsi: 5000, lokasi: 200, kategori: 50, gambar_url: 500 };
    for (const [name, max] of Object.entries(textFields)) {
        if (body[name] === undefined)
            continue;
        const value = (0, validate_1.text)(body[name], max);
        if (name === 'judul' && !value) {
            (0, validate_1.fail)(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        if (name === 'gambar_url' && value && !(0, validate_1.isSafeAssetUrl)(value)) {
            (0, validate_1.fail)(res, 400, 'URL gambar agenda tidak valid');
            return;
        }
        fields.push(`${name} = ?`);
        params.push(value);
    }
    if (body.tanggal_mulai !== undefined) {
        const mulai = (0, validate_1.text)(body.tanggal_mulai, 10);
        if (!DATE_REGEX.test(mulai)) {
            (0, validate_1.fail)(res, 400, 'Format tanggal mulai harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal_mulai = ?');
        params.push(mulai);
    }
    if (body.tanggal_selesai !== undefined) {
        const selesai = (0, validate_1.text)(body.tanggal_selesai, 10) || null; // '' atau null = hapus tanggal selesai
        if (selesai && !DATE_REGEX.test(selesai)) {
            (0, validate_1.fail)(res, 400, 'Format tanggal selesai harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal_selesai = ?');
        params.push(selesai);
    }
    if (body.status !== undefined) {
        if (!(0, validate_1.isOneOf)(STATUSES, body.status)) {
            (0, validate_1.fail)(res, 400, 'Status tidak valid');
            return;
        }
        fields.push('status = ?');
        params.push(body.status);
    }
    if (fields.length === 0) {
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    const [result] = await connection_1.default.query(`UPDATE agenda SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, [...params, id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Agenda tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Agenda berhasil diperbarui' });
});
// DELETE /api/agenda/:id (admin)
exports.deleteAgenda = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM agenda WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Agenda tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Agenda berhasil dihapus' });
});
//# sourceMappingURL=agenda.js.map