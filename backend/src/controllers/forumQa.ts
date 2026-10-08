import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, fail, parseId } from '../lib/validate';

export interface ForumQaRow extends RowDataPacket {
    id: number;
    penanya: string;
    email: string | null;
    pertanyaan: string;
    jawaban: string | null;
    dijawab_oleh: string | null;
    dijawab_at: string | null;
    status: 'pending' | 'answered' | 'closed';
    verified: number;
    created_at: string;
}

// Filter menerima istilah lama (Indonesia) maupun baru (Inggris)
const STATUS_FILTER: Record<string, string[]> = {
    pending: ['pending'],
    answered: ['answered', 'dijawab'],
    dijawab: ['answered', 'dijawab'],
    closed: ['closed', 'ditolak'],
    ditolak: ['closed', 'ditolak'],
};

// Nilai yang disimpan ke DB
const toDbStatus = (s: unknown): 'answered' | 'closed' | null => {
    if (s === 'answered' || s === 'dijawab') return 'answered';
    if (s === 'closed' || s === 'ditolak') return 'closed';
    return null;
};

// Kolom yang boleh dilihat publik (tanpa email penanya)
const PUBLIC_COLUMNS =
    'id, penanya, pertanyaan, jawaban, dijawab_oleh, dijawab_at, status, verified, created_at';

function getPaging(req: Request) {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const page = Math.max(Number(req.query.page) || 1, 1);
    return { limit, offset: (page - 1) * limit };
}

// GET /api/forum/qa?limit=&page= (publik)
// Hanya pertanyaan yang sudah dijawab, tanpa email penanya.
export const getPublicQAs = asyncHandler(async (req: Request, res: Response) => {
    const { limit, offset } = getPaging(req);

    const [rows] = await pool.query<ForumQaRow[]>(
        `SELECT ${PUBLIC_COLUMNS} FROM forum_qa
         WHERE status IN (?)
         ORDER BY COALESCE(dijawab_at, created_at) DESC
         LIMIT ? OFFSET ?`,
        [STATUS_FILTER.answered, limit, offset],
    );

    res.json({ success: true, data: rows });
});

// GET /api/forum/qa/admin?status=&limit=&page= (admin)
export const getAdminQAs = asyncHandler(async (req: Request, res: Response) => {
    const { limit, offset } = getPaging(req);
    const statuses = STATUS_FILTER[String(req.query.status)];

    const where = statuses ? 'WHERE status IN (?)' : '';
    const params: unknown[] = statuses ? [statuses] : [];

    const [rows] = await pool.query<ForumQaRow[]>(
        `SELECT * FROM forum_qa ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset],
    );

    res.json({ success: true, data: rows });
});

// POST /api/forum/qa (publik)
export const createQA = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const penanya = text(body.penanya, 100);
    const email = text(body.email, 150) || null;
    const pertanyaan = text(body.pertanyaan, 3000);

    if (!penanya || !pertanyaan) {
        fail(res, 400, 'Nama dan pertanyaan wajib diisi');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO forum_qa (penanya, email, pertanyaan) VALUES (?, ?, ?)',
        [penanya, email, pertanyaan],
    );

    res.status(201).json({
        success: true,
        message: 'Pertanyaan berhasil dikirim. Kami akan segera membalas.',
        data: { id: result.insertId },
    });
});

// PUT /api/forum/qa/:id (admin) — menjawab atau menolak
export const answerQA = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const body = req.body ?? {};
    const status = toDbStatus(body.status ?? 'answered');
    if (!status) {
        fail(res, 400, 'Status tidak valid');
        return;
    }

    const jawaban = text(body.jawaban, 10000);
    if (status === 'answered' && !jawaban) {
        fail(res, 400, 'Jawaban wajib diisi');
        return;
    }

    const dijawabOleh = text(body.dijawab_oleh, 100) || 'Dewan Asatidz Al-Fatich';
    // Pertanyaan yang ditolak tidak boleh bertanda "terverifikasi"
    const verified = status === 'answered' && body.verified !== false ? 1 : 0;

    const [result] = await pool.query<ResultSetHeader>(
        'UPDATE forum_qa SET jawaban = ?, dijawab_oleh = ?, status = ?, verified = ?, dijawab_at = NOW() WHERE id = ?',
        [jawaban, dijawabOleh, status, verified, id],
    );
    if (result.affectedRows === 0) {
        fail(res, 404, 'Pertanyaan tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Jawaban konsultasi berhasil diperbarui' });
});

// DELETE /api/forum/qa/:id (admin)
export const deleteQA = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM forum_qa WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Pertanyaan tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Pertanyaan berhasil dihapus' });
});