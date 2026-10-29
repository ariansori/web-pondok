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
// GET /api/artikel?kategori=Pendidikan&published=true
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { kategori, published, limit = '20', page = '1' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);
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
    const params = [];
    if (published === 'true' || published === '1') {
        query += ' AND a.published = TRUE';
    }
    else if (published === 'false' || published === '0') {
        query += ' AND a.published = FALSE';
    }
    else if (!published || published === 'default') {
        // Default public: published = true
        query += ' AND a.published = TRUE';
    }
    // If published === 'all', no published filter applied (for admin view)
    if (kategori && kategori !== 'Semua' && kategori !== 'all') {
        query += ' AND a.kategori = ?';
        params.push(kategori);
    }
    query += ' ORDER BY a.published_at DESC, a.id DESC LIMIT ? OFFSET ?';
    params.push(Number(limit), offset);
    try {
        const [rows] = await connection_1.default.query(query, params);
        const [countRows] = await connection_1.default.query('SELECT COUNT(*) as total FROM artikel');
        const total = countRows[0]?.total || rows.length;
        res.json({ success: true, data: rows, meta: { total, page: Number(page), limit: Number(limit) } });
    }
    catch {
        res.json({ success: true, data: [], meta: { total: 0, page: 1, limit: Number(limit) } });
    }
}));
// GET /api/artikel/:slug
router.get('/:slug', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    try {
        const query = `
      SELECT 
        a.*,
        COALESCE(p.nama, a.penulis) AS penulis_nama,
        p.peran AS penulis_peran,
        p.bio AS penulis_bio,
        p.foto_url AS penulis_foto
      FROM artikel a
      LEFT JOIN penulis p ON a.penulis_id = p.id OR a.penulis = p.nama
      WHERE a.slug = ? OR a.id = ?
      LIMIT 1
    `;
        const [rows] = await connection_1.default.query(query, [req.params.slug, req.params.slug]);
        const data = rows[0];
        if (!data) {
            res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
            return;
        }
        await connection_1.default.query('UPDATE artikel SET view_count = view_count + 1 WHERE slug = ? OR id = ?', [req.params.slug, req.params.slug]);
        res.json({ success: true, data });
    }
    catch {
        res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
    }
}));
// POST /api/artikel (Create new article - admin only)
router.post('/', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { judul, konten, ringkasan, penulis = 'Dewan Asatidz PP Al-Fatich', penulis_id, kategori = 'Keislaman', tags, thumbnail, published = true, } = req.body;
    if (!judul || !konten) {
        res.status(400).json({ success: false, message: 'Judul dan konten wajib diisi' });
        return;
    }
    const slug = req.body.slug || judul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
    const [result] = await connection_1.default.query('INSERT INTO artikel (judul, slug, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())', [judul, slug, konten, ringkasan || konten.slice(0, 160), penulis, penulis_id || null, kategori, tags || '', thumbnail || null, published ? 1 : 0]);
    res.status(201).json({ success: true, message: 'Artikel berhasil diterbitkan', data: { id: result.insertId, slug } });
}));
// PUT /api/artikel/:id (Update article - admin only)
router.put('/:id', ...auth_1.requireAdmin, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const { judul, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published } = req.body;
    let query = 'UPDATE artikel SET updated_at = NOW()';
    const params = [];
    if (judul !== undefined) {
        query += ', judul = ?';
        params.push(judul);
    }
    if (konten !== undefined) {
        query += ', konten = ?';
        params.push(konten);
    }
    if (ringkasan !== undefined) {
        query += ', ringkasan = ?';
        params.push(ringkasan);
    }
    if (penulis !== undefined) {
        query += ', penulis = ?';
        params.push(penulis);
    }
    if (penulis_id !== undefined) {
        query += ', penulis_id = ?';
        params.push(penulis_id || null);
    }
    if (kategori !== undefined) {
        query += ', kategori = ?';
        params.push(kategori);
    }
    if (tags !== undefined) {
        query += ', tags = ?';
        params.push(tags);
    }
    if (thumbnail !== undefined) {
        query += ', thumbnail = ?';
        params.push(thumbnail);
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
    const { id } = req.params;
    await connection_1.default.query('DELETE FROM artikel WHERE id = ?', [id]);
    res.json({ success: true, message: 'Artikel berhasil dihapus' });
}));
exports.default = router;
//# sourceMappingURL=artikel.js.map