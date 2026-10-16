import { Router } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// GET /api/lembaga
router.get('/', asyncHandler(async (req, res) => {
  const { kategori } = req.query;
  let query = 'SELECT * FROM lembaga WHERE aktif = TRUE';
  const params: string[] = [];
  if (kategori && (kategori === 'dloruriyat' || kategori === 'hajiyat')) {
    query += ' AND kategori = ?';
    params.push(kategori as string);
  }
  query += ' ORDER BY sort_order ASC';
  const [rows] = await pool.query(query, params);
  res.json({ success: true, data: rows });
}));

// GET /api/lembaga/:idOrSlug — menerima ID angka maupun singkatan (mis. "maq").
// Dipakai halaman /lembaga/<singkatan>.
router.get('/:idOrSlug', asyncHandler(async (req, res) => {
  const key = String(req.params.idOrSlug).trim();
  const numericId = Number(key);

  const [rows] = await pool.query(
    Number.isInteger(numericId) && numericId > 0
      ? 'SELECT * FROM lembaga WHERE id = ? LIMIT 1'
      : 'SELECT * FROM lembaga WHERE LOWER(singkatan) = LOWER(?) LIMIT 1',
    [Number.isInteger(numericId) && numericId > 0 ? numericId : key],
  );

  const data = (rows as unknown[])[0];
  if (!data) {
    res.status(404).json({ success: false, message: 'Lembaga tidak ditemukan' });
    return;
  }
  res.json({ success: true, data });
}));

export default router;
