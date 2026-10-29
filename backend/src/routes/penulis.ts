import { Router, Request, Response } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { requireAdmin } from '../middleware/auth';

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
    const { nama, peran, bio, foto_url } = req.body;
    if (!nama || !nama.trim()) {
      res.status(400).json({ success: false, message: 'Nama penulis wajib diisi' });
      return;
    }

    try {
      const [result] = await pool.query(
        'INSERT INTO penulis (nama, peran, bio, foto_url) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE peran = VALUES(peran), bio = VALUES(bio), foto_url = VALUES(foto_url)',
        [nama.trim(), peran || 'Dewan Asatidz & Pengajar', bio || null, foto_url || null]
      );
      const insertId = (result as any).insertId;
      res.status(201).json({
        success: true,
        message: 'Penulis berhasil ditambahkan',
        data: { id: insertId, nama: nama.trim(), peran, bio, foto_url },
      });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message || 'Gagal menyimpan penulis' });
    }
  })
);

// PUT /api/penulis/:id — update profil penulis (admin only)
router.put(
  '/:id',
  ...requireAdmin,
  asyncHandler(async (req: Request, res: Response) => {
    const id = Number(req.params.id);
    const { nama, peran, bio, foto_url } = req.body;

    if (!nama || !nama.trim()) {
      res.status(400).json({ success: false, message: 'Nama penulis wajib diisi' });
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
