"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateStats = exports.deleteStat = exports.updateStat = exports.createStat = exports.getStats = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
// Nama icon harus berupa identifier yang aman: dipetakan ke ekspor lucide-react
// di frontend (lib/statIcons.ts). Nilai di luar pola ini ditolak saat menyimpan.
const ICON_PATTERN = /^[A-Za-z][A-Za-z0-9]{0,39}$/;
const DEFAULT_ICON = 'Users';
const SELECT_COLUMNS = 'id, label, label_en, value, suffix, icon, sort_order';
/** Validasi nilai angka statistik: bilangan bulat >= 0. */
function parseValue(input) {
    const num = typeof input === 'number' ? input : Number(String(input ?? '').trim());
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 2000000000) {
        return null;
    }
    return num;
}
function parseSortOrder(input) {
    const num = Number(input);
    return Number.isInteger(num) && num >= 0 && num <= 9999 ? num : null;
}
/** Ambil & validasi payload statistik. `partial` = hanya field yang dikirim yang diubah. */
function readStatInput(body, partial) {
    const data = {};
    if (!partial || body.label !== undefined) {
        const label = (0, validate_1.text)(body.label, 100);
        if (!label)
            return { error: 'Label statistik wajib diisi (maks. 100 karakter)' };
        data.label = label;
    }
    if (!partial || body.value !== undefined) {
        const value = parseValue(body.value);
        if (value === null)
            return { error: 'Nilai statistik harus berupa bilangan bulat 0 atau lebih' };
        data.value = value;
    }
    if (body.suffix !== undefined) {
        // '' = tanpa akhiran. Dipakai untuk nilai seperti tahun atau jumlah unit.
        data.suffix = (0, validate_1.text)(body.suffix, 10);
    }
    else if (!partial) {
        data.suffix = '';
    }
    if (body.icon !== undefined) {
        const icon = (0, validate_1.text)(body.icon, 40);
        if (icon && !ICON_PATTERN.test(icon))
            return { error: 'Nama icon tidak valid' };
        data.icon = icon || DEFAULT_ICON;
    }
    else if (!partial) {
        data.icon = DEFAULT_ICON;
    }
    if (body.sort_order !== undefined) {
        const sortOrder = parseSortOrder(body.sort_order);
        if (sortOrder === null)
            return { error: 'Urutan tampil tidak valid' };
        data.sort_order = sortOrder;
    }
    return { data };
}
// GET /api/stats — publik, dibaca section statistik di beranda.
// Tidak ada data cadangan hardcode: bila tabel kosong, frontend menyembunyikan section.
exports.getStats = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query(`SELECT ${SELECT_COLUMNS} FROM stats ORDER BY sort_order ASC, id ASC`);
    res.json({ success: true, data: rows });
});
// POST /api/stats (admin) — tambah satu kartu statistik.
exports.createStat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = (req.body ?? {});
    const parsed = readStatInput(body, false);
    if ('error' in parsed) {
        (0, validate_1.fail)(res, 400, parsed.error);
        return;
    }
    const data = parsed.data;
    let sortOrder = data.sort_order;
    if (sortOrder === undefined) {
        const [maxRows] = await connection_1.default.query('SELECT COALESCE(MAX(sort_order), 0) + 1 AS next_order FROM stats');
        sortOrder = Number(maxRows[0]?.next_order) || 1;
    }
    const [result] = await connection_1.default.query('INSERT INTO stats (label, value, suffix, icon, sort_order) VALUES (?, ?, ?, ?, ?)', [data.label, data.value, data.suffix ?? '', data.icon ?? DEFAULT_ICON, sortOrder]);
    res.status(201).json({
        success: true,
        message: 'Data statistik berhasil ditambahkan',
        data: { id: result.insertId },
    });
});
// PUT /api/stats/:id (admin) — ubah satu kartu statistik (hanya field yang dikirim).
exports.updateStat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID statistik tidak valid');
        return;
    }
    const body = (req.body ?? {});
    const parsed = readStatInput(body, true);
    if ('error' in parsed) {
        (0, validate_1.fail)(res, 400, parsed.error);
        return;
    }
    const data = parsed.data;
    const fields = [];
    const params = [];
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
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    const [result] = await connection_1.default.query(`UPDATE stats SET ${fields.join(', ')} WHERE id = ?`, [...params, id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Data statistik tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Data statistik berhasil diperbarui' });
});
// DELETE /api/stats/:id (admin)
exports.deleteStat = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID statistik tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM stats WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Data statistik tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Data statistik berhasil dihapus' });
});
// PUT /api/stats (admin) — simpan sekaligus banyak kartu (dipakai form admin).
// Body: array [{ id, label, value, suffix, icon, sort_order }].
// Item tanpa id akan dibuat baru; item dengan id di-update.
exports.updateStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body;
    if (!Array.isArray(body)) {
        (0, validate_1.fail)(res, 400, 'Body harus berupa array data statistik');
        return;
    }
    const items = [];
    for (const [index, raw] of body.entries()) {
        const item = (raw ?? {});
        const parsed = readStatInput(item, false);
        if ('error' in parsed) {
            (0, validate_1.fail)(res, 400, `Item #${index + 1}: ${parsed.error}`);
            return;
        }
        let id;
        if (item.id !== undefined && item.id !== null && item.id !== '') {
            const parsedId = (0, validate_1.parseId)(String(item.id));
            if (!parsedId) {
                (0, validate_1.fail)(res, 400, `Item #${index + 1}: ID tidak valid`);
                return;
            }
            id = parsedId;
        }
        const data = parsed.data;
        items.push({
            id,
            label: data.label,
            value: data.value,
            suffix: data.suffix ?? '',
            icon: data.icon ?? DEFAULT_ICON,
            sort_order: data.sort_order ?? index + 1,
        });
    }
    for (const item of items) {
        if (item.id) {
            await connection_1.default.query('UPDATE stats SET label = ?, value = ?, suffix = ?, icon = ?, sort_order = ? WHERE id = ?', [item.label, item.value, item.suffix, item.icon, item.sort_order, item.id]);
        }
        else {
            await connection_1.default.query('INSERT INTO stats (label, value, suffix, icon, sort_order) VALUES (?, ?, ?, ?, ?)', [item.label, item.value, item.suffix, item.icon, item.sort_order]);
        }
    }
    res.json({ success: true, message: 'Data statistik berhasil diperbarui' });
});
//# sourceMappingURL=stats.js.map