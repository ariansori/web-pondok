import { Router, Request, Response } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAdmin } from '../middleware/auth';
import { fail, parseId, isSafeAssetUrl } from '../lib/validate';

const router = Router();

// GET /api/penulis — daftar seluruh penulis
router.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, nama, peran, bio, foto_url, created_at, updated_at FROM penulis ORDER BY nama ASC'
      );
      res.json({ success: true, data: rows });
    } catch {
      res.json({ success: true, data: [] });
    }
  })
);

// POST /api/penulis — tambah penulis baru (admin only)
router.post(
  '/',
  ...requireAdmin,
  asyncHandler(async (req: Request, res: Response) => {
    const { nama, peran, bio, foto_url } = req.body ?? {};
    if (!nama || typeof nama !== 'string' || !nama.trim()) {
      fail(res, 400, 'Nama penulis wajib diisi');
      return;
    }
    if (foto_url && !isSafeAssetUrl(String(foto_url))) {
      fail(res, 400, 'URL foto penulis tidak valid');
      return;
    }

    try {
      const [result] = await pool.query(
        'INSERT INTO penulis (nama, peran, bio, foto_url) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE peran = VALUES(peran), bio = VALUES(bio), foto_url = VALUES(foto_url)',
        [nama.trim(), peran || 'Dewan Asatidz & Pengajar', bio || null, foto_url || null]
      );
      const insertId = (result as { insertId: number }).insertId;
      res.status(201).json({
        success: true,
        message: 'Penulis berhasil ditambahkan',
        data: { id: insertId, nama: nama.trim(), peran, bio, foto_url },
      });
    } catch (err: unknown) {
      fail(res, 400, (err as Error).message || 'Gagal menyimpan penulis');
    }
  })
);

// PUT /api/penulis/:id — update profil penulis (admin only)
router.put(
  '/:id',
  ...requireAdmin,
  asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
      fail(res, 400, 'ID penulis tidak valid');
      return;
    }
    const { nama, peran, bio, foto_url } = req.body ?? {};

    if (!nama || typeof nama !== 'string' || !nama.trim()) {
      fail(res, 400, 'Nama penulis wajib diisi');
      return;
    }
    if (foto_url && !isSafeAssetUrl(String(foto_url))) {
      fail(res, 400, 'URL foto penulis tidak valid');
      return;
    }

    await pool.query(
      'UPDATE penulis SET nama = ?, peran = ?, bio = ?, foto_url = ?, updated_at = NOW() WHERE id = ?',
      [nama.trim(), peran || 'Dewan Asatidz & Pengajar', bio || null, foto_url || null, id]
    );

    res.json({ success: true, message: 'Profil penulis berhasil diperbarui' });
  })
);

export default router;
