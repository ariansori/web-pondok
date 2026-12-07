"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteMaklumat = exports.updateMaklumat = exports.createMaklumat = exports.getMaklumatById = exports.getMaklumats = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
const KATEGORI_LIST = ['pengumuman', 'maklumat', 'berita'];
exports.getMaklumats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { kategori } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);
    const conditions = [];
    const params = [];
    let query = 'SELECT * FROM maklumat';
    if (kategori && kategori !== 'all') {
        const cleanKat = (0, validate_1.text)(kategori, 50);
        if (cleanKat) {
            conditions.push('kategori = ?');
            params.push(cleanKat);
        }
    }
    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY penting DESC, published_at DESC LIMIT ?';
    params.push(limit);
    const [rows] = await connection_1.default.query(query, params);
    res.json({ success: true, data: rows });
});
exports.getMaklumatById = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID maklumat tidak valid');
        return;
    }
    const [rows] = await connection_1.default.query('SELECT * FROM maklumat WHERE id = ?', [id]);
    if (rows.length === 0) {
        (0, validate_1.fail)(res, 404, 'Maklumat tidak ditemukan');
        return;
    }
    res.json({ success: true, data: rows[0] });
});
exports.createMaklumat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const judul = (0, validate_1.text)(body.judul, 250);
    const konten = (0, validate_1.text)(body.konten, 20000);
    const kategori = (0, validate_1.isOneOf)(KATEGORI_LIST, body.kategori) ? body.kategori : 'pengumuman';
    const penting = Boolean(body.penting);
    const fileUrl = (0, validate_1.text)(body.file_url, 500) || null;
    if (!judul || !konten) {
        (0, validate_1.fail)(res, 400, 'Judul dan isi maklumat wajib diisi');
        return;
    }
    if (fileUrl && !(0, validate_1.isSafeAssetUrl)(fileUrl)) {
        (0, validate_1.fail)(res, 400, 'URL berkas maklumat tidak valid');
        return;
    }
    let insertId;
    try {
        const [result] = await connection_1.default.query('INSERT INTO maklumat (judul, konten, kategori, penting, file_url, published_at) VALUES (?, ?, ?, ?, ?, NOW())', [judul, konten, kategori, penting ? 1 : 0, fileUrl]);
        insertId = result.insertId;
    }
    catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR') {
            const [result] = await connection_1.default.query('INSERT INTO maklumat (judul, konten, kategori, penting, published_at) VALUES (?, ?, ?, ?, NOW())', [judul, konten, kategori, penting ? 1 : 0]);
            insertId = result.insertId;
        }
        else {
            throw err;
        }
    }
    res.status(201).json({ success: true, message: 'Maklumat berhasil diterbitkan', data: { id: insertId } });
});
exports.updateMaklumat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID maklumat tidak valid');
        return;
    }
    const updates = req.body ?? {};
    const fieldsToUpdate = [];
    const params = [];
    if (updates.judul !== undefined) {
        const judul = (0, validate_1.text)(updates.judul, 250);
        if (!judul) {
            (0, validate_1.fail)(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fieldsToUpdate.push('judul = ?');
        params.push(judul);
    }
    if (updates.konten !== undefined) {
        const konten = (0, validate_1.text)(updates.konten, 20000);
        if (!konten) {
            (0, validate_1.fail)(res, 400, 'Konten tidak boleh kosong');
            return;
        }
        fieldsToUpdate.push('konten = ?');
        params.push(konten);
    }
    if (updates.kategori !== undefined) {
        if (!(0, validate_1.isOneOf)(KATEGORI_LIST, updates.kategori)) {
            (0, validate_1.fail)(res, 400, 'Kategori maklumat tidak valid');
            return;
        }
        fieldsToUpdate.push('kategori = ?');
        params.push(updates.kategori);
    }
    if (updates.penting !== undefined) {
        fieldsToUpdate.push('penting = ?');
        params.push(updates.penting ? 1 : 0);
    }
    if (updates.file_url !== undefined) {
        const fileUrl = (0, validate_1.text)(updates.file_url, 500) || null;
        if (fileUrl && !(0, validate_1.isSafeAssetUrl)(fileUrl)) {
            (0, validate_1.fail)(res, 400, 'URL berkas maklumat tidak valid');
            return;
        }
        fieldsToUpdate.push('file_url = ?');
        params.push(fileUrl);
    }
    if (fieldsToUpdate.length === 0) {
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    fieldsToUpdate.push('updated_at = NOW()');
    params.push(id);
    const query = `UPDATE maklumat SET ${fieldsToUpdate.join(', ')} WHERE id = ?`;
    try {
        await connection_1.default.query(query, params);
    }
    catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && fieldsToUpdate.some(f => f.startsWith('file_url'))) {
            const safeFields = fieldsToUpdate.filter(f => !f.startsWith('file_url'));
            const safeParams = params.filter((_, idx) => fieldsToUpdate[idx] && !fieldsToUpdate[idx].startsWith('file_url'));
            safeParams.push(id);
            await connection_1.default.query(`UPDATE maklumat SET ${safeFields.join(', ')} WHERE id = ?`, safeParams);
        }
        else {
            throw err;
        }
    }
    res.json({ success: true, message: 'Maklumat berhasil diperbarui' });
});
exports.deleteMaklumat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID maklumat tidak valid');
        return;
    }
    await connection_1.default.query('DELETE FROM maklumat WHERE id = ?', [id]);
    res.json({ success: true, message: 'Maklumat berhasil dihapus' });
});
//# sourceMappingURL=maklumat.js.map