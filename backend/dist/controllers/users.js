"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = exports.updateUser = exports.createUser = exports.listUsers = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const authUtils_1 = require("../lib/authUtils");
const validate_1 = require("../lib/validate");
const ROLES = ['superadmin', 'admin', 'admin_psmb'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const PRIMARY_SUPERADMIN_ID = 1; // akun utama: tidak boleh dihapus, dinonaktifkan, atau diturunkan role-nya
// GET /api/users
exports.listUsers = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query(`SELECT id, nama, email, role, email_verified, two_factor_enabled, aktif, created_at, updated_at
     FROM users ORDER BY role ASC, id ASC`);
    res.json({ success: true, data: rows });
});
// POST /api/users
exports.createUser = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const nama = (0, validate_1.text)(body.nama, 100);
    const email = (0, validate_1.text)(body.email, 150).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role ?? 'admin';
    if (!nama || !email || !password) {
        (0, validate_1.fail)(res, 400, 'Nama, email, dan kata sandi wajib diisi');
        return;
    }
    if (!EMAIL_REGEX.test(email)) {
        (0, validate_1.fail)(res, 400, 'Format email tidak valid');
        return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
        (0, validate_1.fail)(res, 400, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`);
        return;
    }
    if (!(0, validate_1.isOneOf)(ROLES, role)) {
        (0, validate_1.fail)(res, 400, 'Role tidak valid');
        return;
    }
    try {
        const [result] = await connection_1.default.query(`INSERT INTO users (nama, email, password, role, email_verified, two_factor_enabled, aktif)
       VALUES (?, ?, ?, ?, TRUE, TRUE, TRUE)`, [nama, email, await (0, authUtils_1.hashPassword)(password), role]);
        res.status(201).json({
            success: true,
            message: `Akun admin untuk ${email} berhasil dibuat`,
            data: { id: result.insertId, nama, email, role },
        });
    }
    catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            (0, validate_1.fail)(res, 409, 'Email sudah terdaftar pada akun lain');
            return;
        }
        throw err; // error lain → 500, jangan pura-pura sukses
    }
});
// PUT /api/users/:id — ubah nama, role, status aktif, atau reset kata sandi
exports.updateUser = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const { nama, role, aktif, password } = req.body ?? {};
    const fields = [];
    const params = [];
    let shouldRevokeSessions = false;
    if (nama !== undefined) {
        const value = (0, validate_1.text)(nama, 100);
        if (!value) {
            (0, validate_1.fail)(res, 400, 'Nama tidak boleh kosong');
            return;
        }
        fields.push('nama = ?');
        params.push(value);
    }
    if (role !== undefined) {
        if (!(0, validate_1.isOneOf)(ROLES, role)) {
            (0, validate_1.fail)(res, 400, 'Role tidak valid');
            return;
        }
        if (id === PRIMARY_SUPERADMIN_ID && role !== 'superadmin') {
            (0, validate_1.fail)(res, 400, 'Role Superadmin Utama tidak dapat diubah');
            return;
        }
        fields.push('role = ?');
        params.push(role);
        shouldRevokeSessions = true;
    }
    if (aktif !== undefined) {
        if (id === PRIMARY_SUPERADMIN_ID && !aktif) {
            (0, validate_1.fail)(res, 400, 'Superadmin Utama tidak dapat dinonaktifkan');
            return;
        }
        fields.push('aktif = ?');
        params.push(Boolean(aktif));
        if (!aktif)
            shouldRevokeSessions = true;
    }
    if (password !== undefined && password !== '') {
        if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
            (0, validate_1.fail)(res, 400, `Kata sandi minimal ${MIN_PASSWORD_LENGTH} karakter`);
            return;
        }
        fields.push('password = ?');
        params.push(await (0, authUtils_1.hashPassword)(password));
        shouldRevokeSessions = true;
    }
    if (fields.length === 0) {
        (0, validate_1.fail)(res, 400, 'Tidak ada data yang diubah');
        return;
    }
    let result;
    try {
        const extra = shouldRevokeSessions ? ', token_version = token_version + 1' : '';
        const [resHeader] = await connection_1.default.query(`UPDATE users SET ${fields.join(', ')}${extra}, updated_at = NOW() WHERE id = ?`, [...params, id]);
        result = resHeader;
    }
    catch (err) {
        if (err.code === 'ER_BAD_FIELD_ERROR' && shouldRevokeSessions) {
            const [resHeader] = await connection_1.default.query(`UPDATE users SET ${fields.join(', ')}, updated_at = NOW() WHERE id = ?`, [...params, id]);
            result = resHeader;
        }
        else {
            throw err;
        }
    }
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Pengguna tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Data pengguna berhasil diperbarui' });
});
// DELETE /api/users/:id
exports.deleteUser = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    if (id === PRIMARY_SUPERADMIN_ID) {
        (0, validate_1.fail)(res, 400, 'Akun Superadmin Utama tidak dapat dihapus');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM users WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Pengguna tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Akun pengguna berhasil dihapus' });
});
//# sourceMappingURL=users.js.map