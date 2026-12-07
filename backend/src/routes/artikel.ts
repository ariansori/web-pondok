import { Router } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAdmin, authenticateBearerHeader } from '../middleware/auth';
import { fail, parseId, isSafeAssetUrl, text } from '../lib/validate';

const router = Router();

async function isWebProfileAdmin(authHeader?: string): Promise<boolean> {
  const user = await authenticateBearerHeader(authHeader);
  return Boolean(user && (user.role === 'admin' || user.role === 'superadmin'));
}

// GET /api/artikel?kategori=Pendidikan&published=true
router.get('/', asyncHandler(async (req, res) => {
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
  const params: unknown[] = [];
  const countParams: unknown[] = [];

  if (allowDrafts && (published === 'false' || published === '0')) {
    query += ' AND a.published = FALSE';
    countWhere += ' AND published = FALSE';
  } else if (!(allowDrafts && published === 'all')) {
    query += ' AND a.published = TRUE';
    countWhere += ' AND published = TRUE';
  }

  if (kategori && kategori !== 'Semua' && kategori !== 'all') {
    const cleanKategori = text(kategori, 100);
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
    const [rows] = await pool.query(query, params);
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM artikel ${countWhere}`, countParams);
    const total = (countRows as { total: number }[])[0]?.total || (rows as unknown[]).length;
    res.json({ success: true, data: rows, meta: { total, page, limit } });
  } catch {
    res.json({ success: true, data: [], meta: { total: 0, page: 1, limit } });
  }
}));

// GET /api/artikel/:slug
router.get('/:slug', asyncHandler(async (req, res) => {
  try {
    const rawParam = String(req.params.slug || '').trim();
    const numericId = parseId(rawParam);
    const canViewDraft = await isWebProfileAdmin(req.headers.authorization);
    const publishedFilter = canViewDraft ? '' : ' AND a.published = TRUE';

    // Pisahkan lookup numeric ID vs slug agar bebas MySQL implicit type coercion
    const whereSql = numericId ? `a.id = ?${publishedFilter}` : `a.slug = ?${publishedFilter}`;
    const lookupValue: string | number = numericId ?? rawParam;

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
    const [rows] = await pool.query(query, [lookupValue]);
    const data = (rows as { id: number }[])[0];
    if (!data) {
      res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
      return;
    }
    await pool.query('UPDATE artikel SET view_count = view_count + 1 WHERE id = ?', [data.id]);
    res.json({ success: true, data });
  } catch {
    res.status(404).json({ success: false, message: 'Artikel tidak ditemukan' });
  }
}));

// POST /api/artikel (Create new article - admin only)
router.post('/', ...requireAdmin, asyncHandler(async (req, res) => {
  const {
    judul,
    konten,
    ringkasan,
    penulis = 'Dewan Asatidz PP Al-Fatich',
    penulis_id,
    kategori = 'Keislaman',
    tags,
    thumbnail,
    published = true,
  } = req.body ?? {};

  const cleanJudul = text(judul, 250);
  const cleanKonten = typeof konten === 'string' ? konten.trim() : '';

  if (!cleanJudul || !cleanKonten) {
    fail(res, 400, 'Judul dan konten wajib diisi');
    return;
  }
  const cleanThumb = text(thumbnail, 500);
  if (cleanThumb && !isSafeAssetUrl(cleanThumb)) {
    fail(res, 400, 'URL thumbnail tidak valid');
    return;
  }

  const rawSlug = text(req.body?.slug, 200);
  const slug =
    rawSlug ||
    cleanJudul.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') + '-' + Date.now().toString().slice(-4);
  const [result] = await pool.query(
    'INSERT INTO artikel (judul, slug, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published, published_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())',
    [
      cleanJudul,
      slug,
      cleanKonten,
      text(ringkasan, 500) || cleanKonten.slice(0, 160),
      text(penulis, 150) || 'Dewan Asatidz PP Al-Fatich',
      penulis_id ? parseId(String(penulis_id)) : null,
      text(kategori, 100) || 'Keislaman',
      text(tags, 300),
      cleanThumb || null,
      published ? 1 : 0,
    ],
  );
  res.status(201).json({
    success: true,
    message: 'Artikel berhasil diterbitkan',
    data: { id: (result as { insertId: number }).insertId, slug },
  });
}));

// PUT /api/artikel/:id (Update article - admin only)
router.put('/:id', ...requireAdmin, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID artikel tidak valid');
    return;
  }

  const { judul, konten, ringkasan, penulis, penulis_id, kategori, tags, thumbnail, published } = req.body ?? {};
  let query = 'UPDATE artikel SET updated_at = NOW()';
  const params: unknown[] = [];

  if (judul !== undefined) { query += ', judul = ?'; params.push(text(judul, 250)); }
  if (konten !== undefined) { query += ', konten = ?'; params.push(typeof konten === 'string' ? konten.trim() : ''); }
  if (ringkasan !== undefined) { query += ', ringkasan = ?'; params.push(text(ringkasan, 500)); }
  if (penulis !== undefined) { query += ', penulis = ?'; params.push(text(penulis, 150)); }
  if (penulis_id !== undefined) { query += ', penulis_id = ?'; params.push(penulis_id ? parseId(String(penulis_id)) : null); }
  if (kategori !== undefined) { query += ', kategori = ?'; params.push(text(kategori, 100)); }
  if (tags !== undefined) { query += ', tags = ?'; params.push(text(tags, 300)); }
  if (thumbnail !== undefined) {
    const cleanThumb = text(thumbnail, 500);
    if (cleanThumb && !isSafeAssetUrl(cleanThumb)) {
      fail(res, 400, 'URL thumbnail tidak valid');
      return;
    }
    query += ', thumbnail = ?';
    params.push(cleanThumb || null);
  }
  if (published !== undefined) { query += ', published = ?'; params.push(published ? 1 : 0); }

  query += ' WHERE id = ?';
  params.push(id);
  await pool.query(query, params);
  res.json({ success: true, message: 'Artikel berhasil diperbarui' });
}));

// DELETE /api/artikel/:id (Delete article - admin only)
router.delete('/:id', ...requireAdmin, asyncHandler(async (req, res) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID artikel tidak valid');
    return;
  }
  await pool.query('DELETE FROM artikel WHERE id = ?', [id]);
  res.json({ success: true, message: 'Artikel berhasil dihapus' });
}));

export default router;
