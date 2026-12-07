"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSuperAdmin = exports.requireAnyAdmin = exports.requirePsmbAdmin = exports.requireAdmin = exports.requireRole = exports.requireAuth = exports.ROLES = void 0;
exports.authenticateBearerHeader = authenticateBearerHeader;
const connection_1 = __importDefault(require("../db/connection"));
const authUtils_1 = require("../lib/authUtils");
exports.ROLES = {
    SUPER_ADMIN: 'superadmin',
    ADMIN: 'admin',
    ADMIN_PSMB: 'admin_psmb',
};
/**
 * Verifikasi Bearer JWT terhadap database secara langsung:
 * memastikan akun masih aktif, role mutakhir, dan token_version belum direvokasi.
 */
async function authenticateBearerHeader(authHeader) {
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token)
        return null;
    const payload = (0, authUtils_1.verifyToken)(token);
    if (!payload)
        return null;
    try {
        let row;
        try {
            const [rows] = await connection_1.default.query('SELECT id, nama, email, role, aktif, token_version FROM users WHERE id = ? LIMIT 1', [payload.id]);
            row = rows[0];
        }
        catch (err) {
            // Fallback sementara jika migrasi 016 (kolom token_version) belum dijalankan
            if (err.code === 'ER_BAD_FIELD_ERROR') {
                const [rows] = await connection_1.default.query('SELECT id, nama, email, role, aktif FROM users WHERE id = ? LIMIT 1', [payload.id]);
                row = rows[0];
            }
            else {
                throw err;
            }
        }
        if (!row || !row.aktif)
            return null;
        if (typeof row.token_version === 'number' &&
            typeof payload.tv === 'number' &&
            row.token_version !== payload.tv) {
            return null;
        }
        // Jika token lama (tanpa tv) dipakai setelah token_version dinaikkan (>1), tolak
        if (typeof row.token_version === 'number' && payload.tv === undefined && row.token_version > 1) {
            return null;
        }
        return {
            id: row.id,
            email: row.email,
            nama: row.nama,
            role: row.role,
            tv: row.token_version ?? payload.tv ?? 1,
            exp: payload.exp,
        };
    }
    catch (err) {
        console.error('[AUTH] Gagal memverifikasi sesi ke database:', err);
        return null;
    }
}
const requireAuth = (req, res, next) => {
    void authenticateBearerHeader(req.headers.authorization)
        .then((liveUser) => {
        if (!liveUser) {
            res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa' });
            return;
        }
        req.user = liveUser;
        next();
    })
        .catch(() => {
        res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa' });
    });
};
exports.requireAuth = requireAuth;
/** Batasi ke role tertentu. Pakai setelah requireAuth. */
const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        res.status(403).json({ success: false, message: 'Akses ditolak' });
        return;
    }
    next();
};
exports.requireRole = requireRole;
exports.requireAdmin = [exports.requireAuth, (0, exports.requireRole)(exports.ROLES.ADMIN, exports.ROLES.SUPER_ADMIN)];
exports.requirePsmbAdmin = [exports.requireAuth, (0, exports.requireRole)(exports.ROLES.ADMIN_PSMB, exports.ROLES.SUPER_ADMIN)];
exports.requireAnyAdmin = [
    exports.requireAuth,
    (0, exports.requireRole)(exports.ROLES.ADMIN, exports.ROLES.ADMIN_PSMB, exports.ROLES.SUPER_ADMIN),
];
exports.requireSuperAdmin = [exports.requireAuth, (0, exports.requireRole)(exports.ROLES.SUPER_ADMIN)];
//# sourceMappingURL=auth.js.map