import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { fail } from '../lib/validate';

export interface StatRow extends RowDataPacket {
    id: number;
    label: string;
    value: number;
    icon: string;
    sort_order: number;
}

// Data cadangan jika tabel stats belum ada / query gagal
const FALLBACK_STATS = [
    { label: 'Jumlah Santri', value: 850, icon: 'Users', sort_order: 1 },
    { label: 'Jumlah Pengajar', value: 45, icon: 'GraduationCap', sort_order: 2 },
    { label: 'Unit Pendidikan', value: 6, icon: 'Building2', sort_order: 3 },
    { label: 'Tahun Berdiri', value: 1988, icon: 'Calendar', sort_order: 4 },
];

// GET /api/stats
export const getStats = asyncHandler(async (_req: Request, res: Response) => {
    try {
        const [rows] = await pool.query<StatRow[]>('SELECT * FROM stats ORDER BY sort_order ASC');
        res.json({ success: true, data: rows });
    } catch {
        res.json({ success: true, data: FALLBACK_STATS });
    }
});

// PUT /api/stats (admin)
// Menerima array [{ id, label, value, ... }] atau objek key-value { total_santri: 850, ... }
export const updateStats = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;
    if (!body) {
        fail(res, 400, 'Data tidak valid');
        return;
    }

    if (Array.isArray(body)) {
        for (const stat of body) {
            if (stat.id) {
                await pool.query('UPDATE stats SET value = ?, label = ? WHERE id = ?', [
                    stat.value,
                    stat.label,
                    stat.id,
                ]);
            } else if (stat.label) {
                await pool.query(
                    'INSERT INTO stats (label, value, icon, sort_order) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
                    [stat.label, stat.value, stat.icon || 'Users', stat.sort_order || 0],
                );
            }
        }
    } else if (typeof body === 'object') {
        for (const [key, val] of Object.entries(body)) {
            const numVal = Number(val);
            if (!isNaN(numVal)) {
                await pool.query(
                    'INSERT INTO profil (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
                    [key, String(numVal)],
                );
            }
        }
    }

    res.json({ success: true, message: 'Data statistik berhasil diperbarui' });
});