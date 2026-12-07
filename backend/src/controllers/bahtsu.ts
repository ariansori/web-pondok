import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, fail, parseId, isSafeAssetUrl } from '../lib/validate';

export interface BahtsuRow extends RowDataPacket {
    id: number;
    judul: string;
    kategori: string;
    tahun: number;
    deskripsi: string;
    file_url: string | null;
    download_count: number;
}

// Rakit deskripsi dari field terstruktur jika deskripsi tidak dikirim
function buildDeskripsi(body: Record<string, unknown>): string | undefined {
    if (body.deskripsi) return String(body.deskripsi);
    const { tashawwur, hukum, dalil, referensi } = body;
    if (!tashawwur && !hukum) return undefined;

    return [
        tashawwur ? `Tashawwur: ${tashawwur}` : '',
        hukum ? `Hukum: ${hukum}` : '',
        dalil ? `Dalil: ${dalil}` : '',
        referensi ? `Referensi: ${referensi}` : '',
    ]
        .filter(Boolean)
        .join('\n\n');
}

// GET /api/forum/bahtsu?kategori=&tahun=&search=&limit=
export const getBahtsu = asyncHandler(async (req: Request, res: Response) => {
    const { kategori, tahun, search } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (kategori && kategori !== 'Semua Kategori' && kategori !== 'all') {
        conditions.push('kategori = ?');
        params.push(String(kategori));
    }
    if (tahun && tahun !== 'Semua Tahun' && tahun !== 'all') {
        conditions.push('tahun = ?');
        params.push(Number(tahun));
    }
    if (search) {
        conditions.push('(judul LIKE ? OR deskripsi LIKE ?)');
        const s = `%${String(search)}%`;
        params.push(s, s);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    try {
        const [rows] = await pool.query<BahtsuRow[]>(
            `SELECT * FROM bahtsu_masail ${where} ORDER BY tahun DESC, id DESC LIMIT ?`,
            [...params, limit],
        );
        res.json({ success: true, data: rows });
    } catch {
        res.json({ success: true, data: [] });
    }
});

// POST /api/forum/bahtsu (admin)
export const createBahtsu = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const judul = text(body.judul, 200);
    const kategori = text(body.kategori, 50) || 'Fiqih Ibadah';
    const tahun = Number(body.tahun) || new Date().getFullYear();
    const deskripsi = buildDeskripsi(body);

    if (!judul || !deskripsi) {
        fail(res, 400, 'Judul dan pembahasan bahtsu masail wajib diisi');
        return;
    }

    const fileUrl = text(body.file_url, 500) || null;
    if (fileUrl && !isSafeAssetUrl(fileUrl)) {
        fail(res, 400, 'URL dokumen tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO bahtsu_masail (judul, kategori, tahun, deskripsi, file_url) VALUES (?, ?, ?, ?, ?)',
        [judul, kategori, tahun, deskripsi, fileUrl],
    );

    res.status(201).json({
        success: true,
        message: 'Data Bahtsu Masail berhasil ditambahkan',
        data: { id: result.insertId },
    });
});

// PUT /api/forum/bahtsu/:id (admin) — hanya field yang dikirim yang diubah
export const updateBahtsu = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const body = req.body ?? {};
    const fields: string[] = [];
    const params: (string | number | null)[] = [];

    if (body.judul !== undefined) {
        const judul = text(body.judul, 200);
        if (!judul) {
            fail(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fields.push('judul = ?');
        params.push(judul);
    }
    if (body.kategori !== undefined) {
        fields.push('kategori = ?');
        params.push(text(body.kategori, 50));
    }
    if (body.tahun !== undefined) {
        fields.push('tahun = ?');
        params.push(Number(body.tahun));
    }
    const deskripsi = buildDeskripsi(body);
    if (deskripsi !== undefined) {
        fields.push('deskripsi = ?');
        params.push(deskripsi);
    }
    if (body.file_url !== undefined) {
        const fileUrl = text(body.file_url, 500) || null;
        if (fileUrl && !isSafeAssetUrl(fileUrl)) {
            fail(res, 400, 'URL dokumen tidak valid');
            return;
        }
        fields.push('file_url = ?');
        params.push(fileUrl);
    }

    if (fields.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        `UPDATE bahtsu_masail SET ${fields.join(', ')} WHERE id = ?`,
        [...params, id],
    );
    if (result.affectedRows === 0) {
        fail(res, 404, 'Dokumen tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Dokumen Bahtsu Masail berhasil diperbarui' });
});

// DELETE /api/forum/bahtsu/:id (admin)
export const deleteBahtsu = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM bahtsu_masail WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Dokumen tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Dokumen Bahtsu Masail berhasil dihapus' });
});

// POST /api/forum/bahtsu/:id/download (publik) — tambah hitungan unduhan
export const countBahtsuDownload = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    await pool.query('UPDATE bahtsu_masail SET download_count = download_count + 1 WHERE id = ?', [id]);
    res.json({ success: true });
});