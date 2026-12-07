import { Request, Response } from 'express';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { text, isOneOf, fail, parseId, isSafeAssetUrl } from '../lib/validate';

export interface MaklumatRow extends RowDataPacket {
    id: number;
    judul: string;
    konten: string;
    kategori: 'pengumuman' | 'maklumat' | 'berita';
    penting: number; // MySQL menyimpan boolean sebagai TINYINT (0 atau 1)
    file_url?: string | null;
    published_at: Date;
    created_at: Date;
    updated_at: Date;
}

const KATEGORI_LIST = ['pengumuman', 'maklumat', 'berita'] as const;

export const getMaklumats = asyncHandler(async (req: Request, res: Response) => {
    const { kategori } = req.query;
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100);

    const conditions: string[] = [];
    const params: (string | number)[] = [];
    let query = 'SELECT * FROM maklumat';

    if (kategori && kategori !== 'all') {
        const cleanKat = text(kategori, 50);
        if (cleanKat) {
            conditions.push('kategori = ?');
            params.push(cleanKat);
        }
    }

    if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY penting DESC, published_at DESC LIMIT ?';
    params.push(limit);

    const [rows] = await pool.query<MaklumatRow[]>(query, params);
    res.json({ success: true, data: rows });
});

export const getMaklumatById = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID maklumat tidak valid');
        return;
    }

    const [rows] = await pool.query<MaklumatRow[]>('SELECT * FROM maklumat WHERE id = ?', [id]);

    if (rows.length === 0) {
        fail(res, 404, 'Maklumat tidak ditemukan');
        return;
    }

    res.json({ success: true, data: rows[0] });
});

export const createMaklumat = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const judul = text(body.judul, 250);
    const konten = text(body.konten, 20000);
    const kategori = isOneOf(KATEGORI_LIST, body.kategori) ? body.kategori : 'pengumuman';
    const penting = Boolean(body.penting);
    const fileUrl = text(body.file_url, 500) || null;

    if (!judul || !konten) {
        fail(res, 400, 'Judul dan isi maklumat wajib diisi');
        return;
    }
    if (fileUrl && !isSafeAssetUrl(fileUrl)) {
        fail(res, 400, 'URL berkas maklumat tidak valid');
        return;
    }

    let insertId: number;
    try {
        const [result] = await pool.query<ResultSetHeader>(
            'INSERT INTO maklumat (judul, konten, kategori, penting, file_url, published_at) VALUES (?, ?, ?, ?, ?, NOW())',
            [judul, konten, kategori, penting ? 1 : 0, fileUrl]
        );
        insertId = result.insertId;
    } catch (err: unknown) {
        if ((err as { code?: string }).code === 'ER_BAD_FIELD_ERROR') {
            const [result] = await pool.query<ResultSetHeader>(
                'INSERT INTO maklumat (judul, konten, kategori, penting, published_at) VALUES (?, ?, ?, ?, NOW())',
                [judul, konten, kategori, penting ? 1 : 0]
            );
            insertId = result.insertId;
        } else {
            throw err;
        }
    }

    res.status(201).json({ success: true, message: 'Maklumat berhasil diterbitkan', data: { id: insertId } });
});

export const updateMaklumat = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID maklumat tidak valid');
        return;
    }
    const updates = req.body ?? {};

    const fieldsToUpdate: string[] = [];
    const params: (string | number | null)[] = [];

    if (updates.judul !== undefined) {
        const judul = text(updates.judul, 250);
        if (!judul) {
            fail(res, 400, 'Judul tidak boleh kosong');
            return;
        }
        fieldsToUpdate.push('judul = ?');
        params.push(judul);
    }
    if (updates.konten !== undefined) {
        const konten = text(updates.konten, 20000);
        if (!konten) {
            fail(res, 400, 'Konten tidak boleh kosong');
            return;
        }
        fieldsToUpdate.push('konten = ?');
        params.push(konten);
    }
    if (updates.kategori !== undefined) {
        if (!isOneOf(KATEGORI_LIST, updates.kategori)) {
            fail(res, 400, 'Kategori maklumat tidak valid');
            return;
        }
        fieldsToUpdate.push('kategori = ?');
        params.push(updates.kategori);
    }
    if (updates.penting !== undefined) {
        fieldsToUpdate.push('penting = ?');
        params.push(updates.penting ? 1 : 0);
    }
    if (updates.file_url !== undefined) {
        const fileUrl = text(updates.file_url, 500) || null;
        if (fileUrl && !isSafeAssetUrl(fileUrl)) {
            fail(res, 400, 'URL berkas maklumat tidak valid');
            return;
        }
        fieldsToUpdate.push('file_url = ?');
        params.push(fileUrl);
    }

    if (fieldsToUpdate.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    fieldsToUpdate.push('updated_at = NOW()');
    params.push(id);

    const query = `UPDATE maklumat SET ${fieldsToUpdate.join(', ')} WHERE id = ?`;
    try {
        await pool.query<ResultSetHeader>(query, params);
    } catch (err: unknown) {
        if ((err as { code?: string }).code === 'ER_BAD_FIELD_ERROR' && fieldsToUpdate.some(f => f.startsWith('file_url'))) {
            const safeFields = fieldsToUpdate.filter(f => !f.startsWith('file_url'));
            const safeParams = params.filter((_, idx) => fieldsToUpdate[idx] && !fieldsToUpdate[idx].startsWith('file_url'));
            safeParams.push(id);
            await pool.query<ResultSetHeader>(`UPDATE maklumat SET ${safeFields.join(', ')} WHERE id = ?`, safeParams);
        } else {
            throw err;
        }
    }

    res.json({ success: true, message: 'Maklumat berhasil diperbarui' });
});

export const deleteMaklumat = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID maklumat tidak valid');
        return;
    }
    await pool.query<ResultSetHeader>('DELETE FROM maklumat WHERE id = ?', [id]);
    res.json({ success: true, message: 'Maklumat berhasil dihapus' });
});
