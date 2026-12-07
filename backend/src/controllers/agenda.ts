import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, isOneOf, fail, parseId, isSafeAssetUrl } from '../lib/validate';

export interface AgendaRow extends RowDataPacket {
    id: number;
    judul: string;
    deskripsi: string;
    tanggal_mulai: string;
    tanggal_selesai: string | null;
    lokasi: string | null;
    kategori: string | null;
    status: 'upcoming' | 'ongoing' | 'done';
}

const STATUSES = ['upcoming', 'ongoing', 'done'] as const;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/agenda?status=&kategori=&limit=
export const getAgendas = asyncHandler(async (req: Request, res: Response) => {
    const { status, kategori } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status) {
        conditions.push('status = ?');
        params.push(String(status));
    }
    if (kategori && kategori !== 'Semua') {
        conditions.push('kategori = ?');
        params.push(String(kategori));
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query<AgendaRow[]>(
        `SELECT * FROM agenda ${where}
     ORDER BY FIELD(status, 'ongoing', 'upcoming', 'done'),
              IF(status = 'done', -TO_DAYS(tanggal_mulai), TO_DAYS(tanggal_mulai))
     LIMIT ?`,
        [...params, limit],
    );

    res.json({ success: true, data: rows });
});

// GET /api/agenda/:id
export const getAgendaById = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [rows] = await pool.query<AgendaRow[]>('SELECT * FROM agenda WHERE id = ?', [id]);
    if (rows.length === 0) {
        fail(res, 404, 'Agenda tidak ditemukan');
        return;
    }

    res.json({ success: true, data: rows[0] });
});

// POST /api/agenda (admin)
export const createAgenda = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const judul = text(body.judul, 200);
    const mulai = text(body.tanggal_mulai, 10);
    const selesai = text(body.tanggal_selesai, 10) || null;
    const status = body.status ?? 'upcoming';

    if (!judul || !mulai) {
        fail(res, 400, 'Judul dan tanggal mulai wajib diisi');
        return;
    }
    if (!DATE_REGEX.test(mulai) || (selesai && !DATE_REGEX.test(selesai))) {
        fail(res, 400, 'Format tanggal harus YYYY-MM-DD');
        return;
    }
    if (selesai && selesai < mulai) {
        fail(res, 400, 'Tanggal selesai tidak boleh sebelum tanggal mulai');
        return;
    }
    if (!isOneOf(STATUSES, status)) {
        fail(res, 400, 'Status tidak valid');
        return;
    }

    const gambarUrl = text(body.gambar_url, 500) || null;
    if (gambarUrl && !isSafeAssetUrl(gambarUrl)) {
        fail(res, 400, 'URL gambar agenda tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO agenda (judul, deskripsi, tanggal_mulai, tanggal_selesai, lokasi, kategori, status, gambar_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            judul,
            text(body.deskripsi, 5000),
            mulai,
            selesai,
            text(body.lokasi, 200),
            text(body.kategori, 50) || 'Umum',
            status,
            gambarUrl,
        ],
    );

    res.status(201).json({ success: true, message: 'Agenda berhasil ditambahkan', data: { id: result.insertId } });
});

// PUT /api/agenda/:id (admin) — hanya field yang dikirim yang diubah
export const updateAgenda = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const body = req.body ?? {};
    const fields: string[] = [];
    const params: (string | number | null)[] = [];

    const textFields: Record<string, number> = { judul: 200, deskripsi: 5000, lokasi: 200, kategori: 50, gambar_url: 500 };
    for (const [name, max] of Object.entries(textFields)) {
        if (body[name] === undefined) continue;
        const value = text(body[name], max);
        if (name === 'judul' && !value) {
            fail(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        if (name === 'gambar_url' && value && !isSafeAssetUrl(value)) {
            fail(res, 400, 'URL gambar agenda tidak valid');
            return;
        }
        fields.push(`${name} = ?`);
        params.push(value);
    }

    if (body.tanggal_mulai !== undefined) {
        const mulai = text(body.tanggal_mulai, 10);
        if (!DATE_REGEX.test(mulai)) {
            fail(res, 400, 'Format tanggal mulai harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal_mulai = ?');
        params.push(mulai);
    }

    if (body.tanggal_selesai !== undefined) {
        const selesai = text(body.tanggal_selesai, 10) || null; // '' atau null = hapus tanggal selesai
        if (selesai && !DATE_REGEX.test(selesai)) {
            fail(res, 400, 'Format tanggal selesai harus YYYY-MM-DD');
            return;
        }
        fields.push('tanggal_selesai = ?');
        params.push(selesai);
    }

    if (body.status !== undefined) {
        if (!isOneOf(STATUSES, body.status)) {
            fail(res, 400, 'Status tidak valid');
            return;
        }
        fields.push('status = ?');
        params.push(body.status);
    }

    if (fields.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        `UPDATE agenda SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
        [...params, id],
    );
    if (result.affectedRows === 0) {
        fail(res, 404, 'Agenda tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Agenda berhasil diperbarui' });
});

// DELETE /api/agenda/:id (admin)
export const deleteAgenda = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM agenda WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Agenda tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Agenda berhasil dihapus' });
});