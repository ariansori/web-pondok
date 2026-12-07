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
async function isWebProfileAdmin(authHeader) {
    const user = await (0, auth_1.authenticateBearerHeader)(authHeader);
    return Boolean(user && (user.role === 'admin' || user.role === 'superadmin'));
}
// GET /api/artikel?kategori=Pendidikan&published=true
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { kategori, published } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const offset = (page - 1) * limit;
    // Hanya admin terautentikasi yang boleh membaca draft (published=all atau published=false/0)
    const wantsNonPublic = published === 'all' || published === 'false' || published === '0';
    const allowDrafts = wantsNonPublic ? await isWebProfileAdmin(req.headers.authorization) : false;
    let query = `
    SELECT 
      a.id, a.judul, a.slug, a.ringkasan, a.konten, a.penulis, a.penulis_id, a.kategori, a.thumbnail, a.tags, a.published, a.published_at, a.view_count, a.created_at, a.updated_at,
      COALESCE(p.nama, a.penulis) AS penulis_nama,
      p.peran AS penulis_peran,
      p.bio AS penulis_bio,
      p.foto_url AS penulis_foto
    FROM artikel a
    LEFT JOIN penulis p ON a.penulis_id = p.id OR a.penulis = p.nama
    WHERE 1=1
  `;
    let countWhere = 'WHERE 1=1';
    const params = [];
    const countParams = [];
    if (allowDrafts && (published === 'false' || published === '0')) {
        query += ' AND a.published = FALSE';
        countWhere += ' AND published = FALSE';
    }
    else if (!(allowDrafts && published === 'all')) {
        query += ' AND a.published = TRUE';
        countWhere += ' AND published = TRUE';
    }
    if (kategori && kategori !== 'Semua' && kategori !== 'all') {
        const cleanKategori = (0, validate_1.text)(kategori, 100);
        if (cleanKategori) {
            query += ' AND a.kategori = ?';
            countWhere += ' AND kategori = ?';
            params.push(cleanKategori);
            countParams.push(cleanKategori);
        }
    }
    query += ' ORDER BY a.published_at DESC, a.id DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);
    try {
        const [rows] = await connection_1.default.query(query, params);
        const [countRows] = await connection_1.default.query(`SELECT COUNT(*) as total FROM artikel ${countWhere}`, countParams);
        const total = countRows[0]?.total || rows.length;
        res.json({ success: true, data: rows, meta: { total, page, limit } });
    }
    catch {
        res.json({ success: true, data: [], meta: { total: 0, page: 1, limit } });
    }
}));
// GET /api/artikel/:slug
router.get('/:slug', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const rawParam = String(req.params.slug || '').trim();
        const numericId = (0, validate_1.parseId)(rawParam);
        const canViewDraft = await isWebProfileAdmin(req.headers.authorization);
        const publishedFilter = canViewDraft ? '' : ' AND a.published = TRUE';
        // Pisahkan lookup numeric ID vs slug agar bebas MySQL implicit type coercion
        const whereSql = numericId ? `a.id = ?${publishedFilter}` : `a.slug = ?${publishedFilter}`;
        const lookupValue = numericId ?? rawParam;
        const query = `
      SELECT 
        a.*,
        COALESCE(p.nama, a.penulis) AS penulis_nama,
        p.peran AS penulis_peran,
        p.bio AS penulis_bio,
        p.foto_url AS penulis_foto
      FROM artikel a
      LEFT JOIN penulis p ON a.penulis_id = p.id OR a.penulis = p.nama
      WHERE ${whereSql}
      LIMIT 1
    `;
        const [rows] = await connection_1.default.query(query, [lookupValue]);
        const data = rows[0];
        if (!data) {
            res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
            return;
        }
        await connection_1.default.query('UPDATE artikel SET view_count = view_count + 1 WHERE id = ?', [data.id]);
        res.json({ success: true, data });
    }
    catch {
        res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
    }
}));
// POST /api/artikel (Create new article - admin only)
router.post('/', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { judul, konten, ringkasan, penulis = 'Dewan Asatidz PP Al-Fatich', penulis_id, kategori = 'Keislaman', tags, thumbnail, published = true, } = req.body ?? {};
    const cleanJudul = (0, validate_1.text)(judul, 250);
    const cleanKonten = typeof konten === 'string' ? konten.trim() : '';
    if (!cleanJudul || !cleanKonten) {
        (0, validate_1.fail)(res, 400, 'Judul dan konten wajib diisi');
        return;
    }
    const cleanThumb = (0, validate_1.text)(thumbnail, 500);
    if (cleanThumb && !(0, validate_1.isSafeAssetUrl)(cleanThumb)) {
        (0, validate_1.fail)(res, 400, 'URL thumbnail tidak valid');
        return;
    }
    const rawSlug = (0, validate_1.text)(req.body?.slug, 200);
    const slug = rawSlug ||
        cleanJudul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
    const [result] = await connection_1.default.query('INSERT INTO artikel (judul, slug, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())', [
        cleanJudul,
        slug,
        cleanKonten,
        (0, validate_1.text)(ringkasan, 500) || cleanKonten.slice(0, 160),
        (0, validate_1.text)(penulis, 150) || 'Dewan Asatidz PP Al-Fatich',
        penulis_id ? (0, validate_1.parseId)(String(penulis_id)) : null,
        (0, validate_1.text)(kategori, 100) || 'Keislaman',
        (0, validate_1.text)(tags, 300),
        cleanThumb || null,
        published ? 1 : 0,
    ]);
    res.status(201).json({
        success: true,
        message: 'Artikel berhasil diterbitkan',
        data: { id: result.insertId, slug },
    });
}));
// PUT /api/artikel/:id (Update article - admin only)
router.put('/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID artikel tidak valid');
        return;
    }
    const { judul, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published } = req.body ?? {};
    let query = 'UPDATE artikel SET updated_at = NOW()';
    const params = [];
    if (judul !== undefined) {
        query += ', judul = ?';
        params.push((0, validate_1.text)(judul, 250));
    }
    if (konten !== undefined) {
        query += ', konten = ?';
        params.push(typeof konten === 'string' ? konten.trim() : '');
    }
    if (ringkasan !== undefined) {
        query += ', ringkasan = ?';
        params.push((0, validate_1.text)(ringkasan, 500));
    }
    if (penulis !== undefined) {
        query += ', penulis = ?';
        params.push((0, validate_1.text)(penulis, 150));
    }
    if (penulis_id !== undefined) {
        query += ', penulis_id = ?';
        params.push(penulis_id ? (0, validate_1.parseId)(String(penulis_id)) : null);
    }
    if (kategori !== undefined) {
        query += ', kategori = ?';
        params.push((0, validate_1.text)(kategori, 100));
    }
    if (tags !== undefined) {
        query += ', tags = ?';
        params.push((0, validate_1.text)(tags, 300));
    }
    if (thumbnail !== undefined) {
        const cleanThumb = (0, validate_1.text)(thumbnail, 500);
        if (cleanThumb && !(0, validate_1.isSafeAssetUrl)(cleanThumb)) {
            (0, validate_1.fail)(res, 400, 'URL thumbnail tidak valid');
            return;
        }
        query += ', thumbnail = ?';
        params.push(cleanThumb || null);
    }
    if (published !== undefined) {
        query += ', published = ?';
        params.push(published ? 1 : 0);
    }
    query += ' WHERE id = ?';
    params.push(id);
    await connection_1.default.query(query, params);
    res.json({ success: true, message: 'Artikel berhasil diperbarui' });
}));
// DELETE /api/artikel/:id (Delete article - admin only)
router.delete('/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID artikel tidak valid');
        return;
    }
    await connection_1.default.query('DELETE FROM artikel WHERE id = ?', [id]);
    res.json({ success: true, message: 'Artikel berhasil dihapus' });
}));
exports.default = router;
//# sourceMappingURL=artikel.js.map