import { Router } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAdmin, authenticateBearerHeader } from '../middleware/auth';
import { text, fail, isSafeAssetUrl } from '../lib/validate';

const router = Router();

// GET /api/pendiri — daftar pendiri (publik aktif saja; admin terautentikasi lihat semua)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { admin } = req.query;
    const authUser = admin === 'true' ? await authenticateBearerHeader(req.headers.authorization) : null;
    const includeInactive = Boolean(authUser && (authUser.role === 'admin' || authUser.role === 'superadmin'));
    const query = includeInactive
      ? 'SELECT * FROM pendiri ORDER BY sort_order ASC, id ASC'
      : 'SELECT * FROM pendiri WHERE aktif = TRUE ORDER BY sort_order ASC, id ASC';

    try {
      const [rows] = await pool.query(query);
      res.json({ success: true, data: rows });
    } catch {
      res.json({ success: true, data: [] });
    }
  })
);

// GET /api/pendiri/:id — detail pendiri by id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(res, 400, 'ID tidak valid');

    const [rows] = await pool.query('SELECT * FROM pendiri WHERE id = ? LIMIT 1', [id]);
    const data = (rows as unknown[])[0];
    if (!data) return fail(res, 404, 'Data pendiri tidak ditemukan');

    res.json({ success: true, data });
  })
);

// POST /api/pendiri — tambah pendiri baru (admin only)
router.post(
  '/',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const {
      nama,
      gelar,
      jabatan,
      periode,
      tempat_tanggal_lahir,
      foto_url,
      bio_singkat,
      riwayat_pendidikan,
      perjuangan,
      visi_misi,
      kutipan,
      sort_order,
      aktif,
    } = req.body;

    if (!text(nama)) return fail(res, 400, 'Nama pendiri wajib diisi');
    if (foto_url && !isSafeAssetUrl(String(foto_url))) {
      return fail(res, 400, 'URL foto pendiri tidak valid');
    }

    const [result] = await pool.query(
      `INSERT INTO pendiri (
        nama, gelar, jabatan, periode, tempat_tanggal_lahir, foto_url,
        bio_singkat, riwayat_pendidikan, perjuangan, visi_misi, kutipan,
        sort_order, aktif
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nama.trim(),
        gelar || null,
        jabatan || null,
        periode || null,
        tempat_tanggal_lahir || null,
        foto_url || null,
        bio_singkat || null,
        riwayat_pendidikan || null,
        perjuangan || null,
        visi_misi || null,
        kutipan || null,
        sort_order ? Number(sort_order) : 0,
        aktif !== false,
      ]
    );

    const insertId = (result as any).insertId;
    res.status(201).json({
      success: true,
      message: 'Data pendiri berhasil ditambahkan',
      data: { id: insertId, nama: nama.trim() },
    });
  })
);

// PUT /api/pendiri/:id — perbarui pendiri (admin only)
router.put(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(res, 400, 'ID tidak valid');

    const {
      nama,
      gelar,
      jabatan,
      periode,
      tempat_tanggal_lahir,
      foto_url,
      bio_singkat,
      riwayat_pendidikan,
      perjuangan,
      visi_misi,
      kutipan,
      sort_order,
      aktif,
    } = req.body;

    if (!text(nama)) return fail(res, 400, 'Nama pendiri wajib diisi');
    if (foto_url && !isSafeAssetUrl(String(foto_url))) {
      return fail(res, 400, 'URL foto pendiri tidak valid');
    }

    await pool.query(
      `UPDATE pendiri SET
        nama = ?,
        gelar = ?,
        jabatan = ?,
        periode = ?,
        tempat_tanggal_lahir = ?,
        foto_url = ?,
        bio_singkat = ?,
        riwayat_pendidikan = ?,
        perjuangan = ?,
        visi_misi = ?,
        kutipan = ?,
        sort_order = ?,
        aktif = ?
      WHERE id = ?`,
      [
        nama.trim(),
        gelar || null,
        jabatan || null,
        periode || null,
        tempat_tanggal_lahir || null,
        foto_url || null,
        bio_singkat || null,
        riwayat_pendidikan || null,
        perjuangan || null,
        visi_misi || null,
        kutipan || null,
        sort_order ? Number(sort_order) : 0,
        aktif !== false,
        id,
      ]
    );

    res.json({ success: true, message: 'Data pendiri berhasil diperbarui' });
  })
);

// DELETE /api/pendiri/:id — hapus pendiri (admin only)
router.delete(
  '/:id',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return fail(res, 400, 'ID tidak valid');

    await pool.query('DELETE FROM pendiri WHERE id = ?', [id]);
    res.json({ success: true, message: 'Data pendiri berhasil dihapus' });
  })
);

export default router;
