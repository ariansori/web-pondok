import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { hashPassword } from '../lib/authUtils';
import { text, isOneOf, fail, parseId } from '../lib/validate';

const ROLES = ['superadmin', 'admin', 'admin_psmb'] as const;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const PRIMARY_SUPERADMIN_ID = 1; // akun utama: tidak boleh dihapus, dinonaktifkan, atau diturunkan role-nya

// GET /api/users
export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
    const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT id, nama, email, role, email_verified, two_factor_enabled, aktif, created_at, updated_at
     FROM users ORDER BY role ASC, id ASC`,
    );
    res.json({ success: true, data: rows });
});

// POST /api/users
export const createUser = asyncHandler(async (req: Request, res: Response) => {
    const body = req.body ?? {};
    const nama = text(body.nama, 100);
    const email = text(body.email, 150).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role ?? 'admin';

    if (!nama || !email || !password) {
        fail(res, 400, 'Nama, email, dan kata sandi wajib diisi');
        return;
    }
    if (!EMAIL_REGEX.test(email)) {
        fail(res, 400, 'Format email tidak valid');
        return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
        fail(res, 400, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`);
        return;
    }
    if (!isOneOf(ROLES, role)) {
        fail(res, 400, 'Role tidak valid');
        return;
    }

    try {
        const [result] = await pool.query<ResultSetHeader>(
            `INSERT INTO users (nama, email, password, role, email_verified, two_factor_enabled, aktif)
       VALUES (?, ?, ?, ?, TRUE, TRUE, TRUE)`,
            [nama, email, await hashPassword(password), role],
        );
        res.status(201).json({
            success: true,
            message: `Akun admin untuk ${email} berhasil dibuat`,
            data: { id: result.insertId, nama, email, role },
        });
    } catch (err) {
        if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
            fail(res, 409, 'Email sudah terdaftar pada akun lain');
            return;
        }
        throw err; // error lain → 500, jangan pura-pura sukses
    }
});

// PUT /api/users/:id — ubah nama, role, status aktif, atau reset kata sandi
export const updateUser = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }

    const { nama, role, aktif, password } = req.body ?? {};
    const fields: string[] = [];
    const params: (string | number | boolean)[] = [];

    let shouldRevokeSessions = false;

    if (nama !== undefined) {
        const value = text(nama, 100);
        if (!value) {
            fail(res, 400, 'Nama tidak boleh kosong');
            return;
        }
        fields.push('nama = ?');
        params.push(value);
    }
    if (role !== undefined) {
        if (!isOneOf(ROLES, role)) {
            fail(res, 400, 'Role tidak valid');
            return;
        }
        if (id === PRIMARY_SUPERADMIN_ID && role !== 'superadmin') {
            fail(res, 400, 'Role Superadmin Utama tidak dapat diubah');
            return;
        }
        fields.push('role = ?');
        params.push(role);
        shouldRevokeSessions = true;
    }
    if (aktif !== undefined) {
        if (id === PRIMARY_SUPERADMIN_ID && !aktif) {
            fail(res, 400, 'Superadmin Utama tidak dapat dinonaktifkan');
            return;
        }
        fields.push('aktif = ?');
        params.push(Boolean(aktif));
        if (!aktif) shouldRevokeSessions = true;
    }
    if (password !== undefined && password !== '') {
        if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            fail(res, 400, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`);
            return;
        }
        fields.push('password = ?');
        params.push(await hashPassword(password));
        shouldRevokeSessions = true;
    }

    if (fields.length === 0) {
        fail(res, 400, 'Tidak ada data yang diubah');
        return;
    }

    let result: ResultSetHeader;
    try {
        const extra = shouldRevokeSessions ? ', token_version = token_version + 1' : '';
        const [resHeader] = await pool.query<ResultSetHeader>(
            `UPDATE users SET ${fields.join(', ')}${extra}, updated_at = NOW() WHERE id = ?`,
            [...params, id],
        );
        result = resHeader;
    } catch (err) {
        if ((err as { code?: string }).code === 'ER_BAD_FIELD_ERROR' && shouldRevokeSessions) {
            const [resHeader] = await pool.query<ResultSetHeader>(
                `UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`,
                [...params, id],
            );
            result = resHeader;
        } else {
            throw err;
        }
    }
    if (result.affectedRows === 0) {
        fail(res, 404, 'Pengguna tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Data pengguna berhasil diperbarui' });
});

// DELETE /api/users/:id
export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
    const id = parseId(req.params.id);
    if (!id) {
        fail(res, 400, 'ID tidak valid');
        return;
    }
    if (id === PRIMARY_SUPERADMIN_ID) {
        fail(res, 400, 'Akun Superadmin Utama tidak dapat dihapus');
        return;
    }

    const [result] = await pool.query<ResultSetHeader>('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        fail(res, 404, 'Pengguna tidak ditemukan');
        return;
    }

    res.json({ success: true, message: 'Akun pengguna berhasil dihapus' });
});