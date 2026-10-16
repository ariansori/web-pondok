import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, fail, parseId } from '../lib/validate';

export interface StatRow extends RowDataPacket {
    id: number;
    label: string;
    label_en: string | null;
    value: number;
    suffix: string;
    icon: string;
    sort_order: number;
}

// Nama icon harus berupa identifier yang aman: dipetakan ke ekspor lucide-react
// di frontend (lib/statIcons.ts). Nilai di luar pola ini ditolak saat menyimpan.
const ICON_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,39}$/;
const DEFAULT_ICON = 'Users';

const SELECT_COLUMNS = 'id, label, label_en, value, suffix, icon, sort_order';

/** Validasi nilai angka statistik: bilangan bulat >= 0. */
function parseValue(input: unknown): number | null {
    const num = typeof input === 'number' ? input : Number(String(input ?? '').trim());
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 2_000_000_000) {
        return null;
    }
    return num;
}

function parseSortOrder(input: unknown): number | null {
    const num = Number(input);
    return Number.isInteger(num) && num >= 0 && num <= 9999 ? num : null;
}

type StatInputData = {
    label?: string;
    value?: number;
    suffix?: string;
    icon?: string;
    sort_order?: number;
};

type ParseResult = { data: StatInputData } | { error: string };

/** Ambil & validasi payload statistik. `partial` = hanya field yang dikirim yang diubah. */
function readStatInput(body: Record<string, unknown>, partial: boolean): ParseResult {
    const data: StatInputData = {};

    if (!partial || body.label !== undefined) {
        const label = text(body.label, 100);
        if (!label) return { error: 'Label statistik wajib diisi (maks. 100 karakter)' };
        data.label = label;
    }

    if (!partial || body.value !== undefined) {
        const value = parseValue(body.value);
        if (value === null) return { error: 'Nilai statistik harus berupa bilangan bulat 0 atau lebih' };
        data.value = value;
    }

    if (body.suffix !== undefined) {
        // '' = tanpa akhiran. Dipakai untuk nilai seperti tahun atau jumlah unit.
        data.suffix = text(body.suffix, 10);
    } else if (!partial) {
        data.suffix = '';
    }

    if (body.icon !== undefined) {
        const icon = text(body.icon, 40);
        if (icon && !ICON_PATTERN.test(icon)) return { error: 'Nama icon tidak valid' };
        data.icon = icon || DEFAULT_ICON;
    } else if (!partial) {
        data.icon = DEFAULT_ICON;
    }

    if (body.sort_order !== undefined) {
        const sortOrder = parseSortOrder(body.sort_order);
        if (sortOrder === null) return { error: 'Urutan tampil tidak valid' };
        data.sort_order = sortOrder;
    }

    return { data };
}

// GET /api/stats — publik, dibaca section statistik di beranda.
// Tidak ada data cadangan hardcode: bila tabel kosong, frontend menyembunyikan section.
export const getStats = asyncHandler(async (_req: Request, res: Response) => {
    const [rows] = await pool.query<StatRow[]>(
        `SELECT ${SELECT_COLUMNS} FROM stats ORDER BY sort_order ASC, id ASC`,
    );
    res.json({ success: true, data: rows });
});

// POST /api/stats (admin) — tambah satu kartu statistik.
export const createStat = asyncHandler(async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const parsed = readStatInput(body, false);
    if ('error' in parsed) {
        fail(res, 400, parsed.error);
        return;
    }

    const data = parsed.data;
    let sortOrder = data.sort_order;
    if (sortOrder === undefined) {
        const [maxRows] = await pool.query<RowDataPacket[]>(
            'SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM stats',
        );
        sortOrder = Number(maxRows[0]?.next_order) || 1;
    }

    const [result] = await pool.query<ResultSetHeader>(
        'INSERT INTO stats (label, value, suffix, icon, sort_order) VALUES (?, ?, ?, ?, ?)',
        [data.label, data.value, data.suffix ?? '', data.icon ?? DEFAULT_ICON, sortOrder],
    );

    res.status(201).json({
        success: true,
        message: 'Data statistik berhasil ditambahkan',
        data: { id: result.insertId },
    });
});

// PUT /api/stats/:id (admin) — ubah satu kartu statistik (hanya field yang dikirim).
export const updateStat = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID statistik tidak valid');
        return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const parsed = readStatInput(body, true);
    if ('error' in parsed) {
        fail(res, 400, parsed.error);
        return;
    }

    const data = parsed.data;
    const fields: string[] = [];
    const params: (string | number)[] = [];

    if (data.label !== undefined) {
        fields.push('label = ?');
        params.push(data.label);
    }
    if (data.value !== undefined) {
        fields.push('value = ?');
        params.push(data.value);
    }
    if (data.suffix !== undefined) {
        fields.push('suffix = ?');
        params.push(data.suffix);
    }
    if (data.icon !== undefined) {
        fields.push('icon = ?');
        params.push(data.icon);
    }
    if (data.sort_order !== undefined) {
        fields.push('sort_order = ?');
        params.push(data.sort_order);
    }

    if (fields.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>(
        `UPDATE stats SET ${fields.join(', ')} WHERE id = ?`,
        [...params, id],
    );
    if (result.affectedRows === 0) {
        fail(res, 404, 'Data statistik tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Data statistik berhasil diperbarui' });
});

// DELETE /api/stats/:id (admin)
export const deleteStat = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID statistik tidak valid');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM stats WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Data statistik tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Data statistik berhasil dihapus' });
});

// PUT /api/stats (admin) — simpan sekaligus banyak kartu (dipakai form admin).
// Body: array [{ id, label, value, suffix, icon, sort_order }].
// Item tanpa id akan dibuat baru; item dengan id di-update.
export const updateStats = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body;

    if (!Array.isArray(body)) {
        fail(res, 400, 'Body harus berupa array data statistik');
        return;
    }

    const items: { id?: number; label: string; value: number; suffix: string; icon: string; sort_order: number }[] = [];

    for (const [index, raw] of body.entries()) {
        const item = (raw ?? {}) as Record<string, unknown>;
        const parsed = readStatInput(item, false);
        if ('error' in parsed) {
            fail(res, 400, `Item #${index + 1}: ${parsed.error}`);
            return;
        }

        let id: number | undefined;
        if (item.id !== undefined && item.id !== null && item.id !== '') {
            const parsedId = parseId(String(item.id));
            if (!parsedId) {
                fail(res, 400, `Item #${index + 1}: ID tidak valid`);
                return;
            }
            id = parsedId;
        }

        const data = parsed.data;
        items.push({
            id,
            label: data.label!,
            value: data.value!,
            suffix: data.suffix ?? '',
            icon: data.icon ?? DEFAULT_ICON,
            sort_order: data.sort_order ?? index + 1,
        });
    }

    for (const item of items) {
        if (item.id) {
            await pool.query(
                'UPDATE stats SET label = ?, value = ?, suffix = ?, icon = ?, sort_order = ? WHERE id = ?',
                [item.label, item.value, item.suffix, item.icon, item.sort_order, item.id],
            );
        } else {
            await pool.query(
                'INSERT INTO stats (label, value, suffix, icon, sort_order) VALUES (?, ?, ?, ?, ?)',
                [item.label, item.value, item.suffix, item.icon, item.sort_order],
            );
        }
    }

    res.json({ success: true, message: 'Data statistik berhasil diperbarui' });
});
