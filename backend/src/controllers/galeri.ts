import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, isOneOf, fail, parseId, isHttpUrl } from '../lib/validate';

const TIPE = ['foto', 'video'] as const;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALL_VALUES = ['', 'Semua', 'all'];

// GET /api/galeri?tipe=foto&kategori=Kegiatan&limit=50
export const getGaleri = asyncHandler(async (req: Request, res: Response) => {
    const tipe = text(req.query.tipe, 10).toLowerCase();
    const kategori = text(req.query.kategori, 50);
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (isOneOf(TIPE, tipe)) {
        conditions.push('tipe = ?');
        params.push(tipe);
    }
    if (!ALL_VALUES.includes(kategori)) {
        conditions.push('kategori = ?');
        params.push(kategori);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM galeri ${where} ORDER BY tanggal DESC, id DESC LIMIT ?`,
        [...params, limit],
    );

    res.json({ success: true, data: rows });
});

// GET /api/galeri/:id
export const getGaleriById = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM galeri WHERE id = ?', [id]);
    if (rows.length === 0) {
        fail(res, 404, 'Item galeri tidak ditemukan');
        return;
    }

    res.json({ success: true, data: rows[0] });
});

const isSafeMediaUrl = (val: string): boolean => {
    const trimmed = val.trim();
    if (!trimmed || trimmed.startsWith('//')) return false;
    if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/images/')) {
        return true;
    }
    return isHttpUrl(trimmed);
};

// POST /api/galeri (admin)
export const createGaleri = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const judul = text(body.judul, 150);
    const url = text(body.url, 500);
    const tipe = body.tipe ?? 'foto';
    const thumbnailInput = text(body.thumbnail, 500);
    const tanggal = text(body.tanggal, 10) || null;

    if (!judul || !url) {
        fail(res, 400, 'Judul dan URL foto/video wajib diisi');
        return;
    }
    if (!isSafeMediaUrl(url) || (thumbnailInput && !isSafeMediaUrl(thumbnailInput))) {
        fail(res, 400, 'URL tidak valid. Gunakan tautan http/https atau upload file gambar/video');
        return;
    }
    if (!isOneOf(TIPE, tipe)) {
        fail(res, 400, 'Tipe harus foto atau video');
        return;
    }
    if (tanggal && !DATE_REGEX.test(tanggal)) {
        fail(res, 400, 'Format tanggal harus YYYY-MM-DD');
        return;
    }

    // Foto: gambar itu sendiri jadi thumbnail. Video: gunakan thumbnailInput jika ada.
    const thumbnail = thumbnailInput || (tipe === 'foto' ? url : '');

    const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO galeri (judul, deskripsi, tipe, url, thumbnail, kategori, tanggal)
     VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, CURDATE()))`,
        [judul, text(body.deskripsi, 1000), tipe, url, thumbnail, text(body.kategori, 50) || 'Kegiatan', tanggal],
    );

    res.status(201).json({ success: true, message: 'Item galeri berhasil ditambahkan', data: { id: result.insertId } });
});

// PUT /api/galeri/:id (admin) — hanya field yang dikirim yang diubah
export const updateGaleri = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const body = req.body ?? {};
    const fields: string[] = [];
    const params: (string | number)[] = [];

    if (body.judul !== undefined) {
        const judul = text(body.judul, 150);
        if (!judul) {
            fail(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fields.push('judul = ?');
        params.push(judul);
    }
    if (body.deskripsi !== undefined) {
        fields.push('deskripsi = ?');
        params.push(text(body.deskripsi, 1000));
    }
    if (body.kategori !== undefined) {
        const kategori = text(body.kategori, 50);
        if (!kategori) {
            fail(res, 400, 'Kategori tidak boleh kosong');
            return;
        }
        fields.push('kategori = ?');
        params.push(kategori);
    }
    if (body.tipe !== undefined) {
        if (!isOneOf(TIPE, body.tipe)) {
            fail(res, 400, 'Tipe harus foto atau video');
            return;
        }
        fields.push('tipe = ?');
        params.push(body.tipe);
    }
    if (body.url !== undefined) {
        const url = text(body.url, 500);
        if (!isSafeMediaUrl(url)) {
            fail(res, 400, 'URL tidak valid. Gunakan tautan http/https atau upload file gambar/video');
            return;
        }
        fields.push('url = ?');
        params.push(url);
    }
    if (body.thumbnail !== undefined) {
        const thumbnail = text(body.thumbnail, 500); // '' = hapus thumbnail
        if (thumbnail && !isSafeMediaUrl(thumbnail)) {
            fail(res, 400, 'URL thumbnail tidak valid. Gunakan tautan http/https atau upload file gambar');
            return;
        }
        fields.push('thumbnail = ?');
        params.push(thumbnail);
    }
    if (body.tanggal !== undefined) {
        const tanggal = text(body.tanggal, 10);
        if (!DATE_REGEX.test(tanggal)) {
            fail(res, 400, 'Format tanggal harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal = ?');
        params.push(tanggal);
    }

    if (fields.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(`UPDATE galeri SET ${fields.join(', ')} WHERE id = ?`, [
        ...params,
        id,
    ]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Item galeri tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Item galeri berhasil diperbarui' });
});

// DELETE /api/galeri/:id (admin)
export const deleteGaleri = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM galeri WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Item galeri tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Item galeri berhasil dihapus' });
});