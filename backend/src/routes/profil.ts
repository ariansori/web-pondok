import { Router } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/profil — all key-value pairs
router.get('/', asyncHandler(async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT key_name, value FROM profil');
    const data = (rows as { key_name: string; value: string }[]).reduce((acc, row) => {
      acc[row.key_name] = row.value;
      return acc;
    }, {} as Record<string, string>);
    res.json({ success: true, data });
  } catch {
    res.json({ success: true, data: {} });
  }
}));

// PUT /api/profil — update or insert key-value pairs (admin only)
router.put('/', ...requireAdmin, asyncHandler(async (req, res) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object') {
    res.status(400).json({ success: false, message: 'Data tidak valid' });
    return;
  }

  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      await pool.query(
        'INSERT INTO profil (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
        [key, String(value)]
      );
    }
  }

  res.json({ success: true, message: 'Profil pesantren berhasil diperbarui' });
}));

// GET /api/profil/sejarah
router.get('/sejarah', asyncHandler(async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM sejarah ORDER BY sort_order ASC, tahun ASC');
    res.json({ success: true, data: rows });
  } catch {
    res.json({ success: true, data: [] });
  }
}));

// POST /api/profil/sejarah — tambah milestone sejarah (admin only)
router.post('/sejarah', ...requireAdmin, asyncHandler(async (req, res) => {
  const { tahun, judul, deskripsi, sort_order, foto_url } = req.body;

  if (!tahun || !judul) {
    res.status(400).json({ success: false, message: 'Tahun dan judul wajib diisi' });
    return;
  }

  await pool.query(
    'INSERT INTO sejarah (tahun, judul, deskripsi, sort_order, foto_url) VALUES (?, ?, ?, ?, ?)',
    [Number(tahun), judul, deskripsi || null, sort_order || 0, foto_url || null]
  );

  res.json({ success: true, message: 'Milestone sejarah berhasil ditambahkan' });
}));

// PUT /api/profil/sejarah/:id — update milestone sejarah (admin only)
router.put('/sejarah/:id', ...requireAdmin, asyncHandler(async (req, res) => {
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

  await pool.query(
    'UPDATE sejarah SET tahun=?, judul=?, deskripsi=?, sort_order=?, foto_url=? WHERE id=?',
    [Number(tahun), judul, deskripsi || null, sort_order || 0, foto_url || null, id]
  );

  res.json({ success: true, message: 'Milestone sejarah berhasil diperbarui' });
}));

// DELETE /api/profil/sejarah/:id — hapus milestone sejarah (admin only)
router.delete('/sejarah/:id', ...requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: 'ID tidak valid' });
    return;
  }

  await pool.query('DELETE FROM sejarah WHERE id = ?', [id]);
  res.json({ success: true, message: 'Milestone sejarah berhasil dihapus' });
}));

// GET /api/profil/filosofi
router.get('/filosofi', asyncHandler(async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM filosofi_lambang ORDER BY sort_order ASC, id ASC');
    res.json({ success: true, data: rows });
  } catch {
    res.json({ success: true, data: [] });
  }
}));

// POST /api/profil/filosofi — tambah elemen filosofi lambang (admin only)
router.post('/filosofi', ...requireAdmin, asyncHandler(async (req, res) => {
  const { simbol, makna, icon, gambar, sort_order } = req.body;
  if (!simbol || !simbol.trim() || !makna || !makna.trim()) {
    res.status(400).json({ success: false, message: 'Simbol dan makna filosofi wajib diisi' });
    return;
  }
  const [result] = await pool.query(
    'INSERT INTO filosofi_lambang (simbol, makna, icon, gambar, sort_order) VALUES (?, ?, ?, ?, ?)',
    [simbol.trim(), makna.trim(), icon || null, gambar || null, sort_order ? Number(sort_order) : 0]
  );
  res.status(201).json({
    success: true,
    message: 'Elemen filosofi lambang berhasil ditambahkan',
    data: { id: (result as any).insertId },
  });
}));

// PUT /api/profil/filosofi/:id — update elemen filosofi lambang (admin only)
router.put('/filosofi/:id', ...requireAdmin, asyncHandler(async (req, res) => {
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
  await pool.query(
    'UPDATE filosofi_lambang SET simbol = ?, makna = ?, icon = ?, gambar = ?, sort_order = ? WHERE id = ?',
    [simbol.trim(), makna.trim(), icon || null, gambar || null, sort_order ? Number(sort_order) : 0, id]
  );
  res.json({ success: true, message: 'Elemen filosofi lambang berhasil diperbarui' });
}));

// DELETE /api/profil/filosofi/:id — hapus elemen filosofi lambang (admin only)
router.delete('/filosofi/:id', ...requireAdmin, asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: 'ID tidak valid' });
    return;
  }
  await pool.query('DELETE FROM filosofi_lambang WHERE id = ?', [id]);
  res.json({ success: true, message: 'Elemen filosofi lambang berhasil dihapus' });
}));

export default router;
