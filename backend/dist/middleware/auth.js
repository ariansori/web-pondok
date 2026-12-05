"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSuperAdmin = exports.requireAnyAdmin = exports.requirePsmbAdmin = exports.requireAdmin = exports.requireRole = exports.requireAuth = exports.ROLES = void 0;
const authUtils_1 = require("../lib/authUtils");
exports.ROLES = {
    SUPER_ADMIN: 'superadmin',
    ADMIN: 'admin',
    ADMIN_PSMB: 'admin_psmb',
};
const requireAuth = (req, res, next) => {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? (0, authUtils_1.verifyToken)(token) : null;
    if (!payload) {
        res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa' });
        return;
    }
    req.user = payload;
    next();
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