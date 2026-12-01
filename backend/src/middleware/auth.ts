import { Request, Response, NextFunction, RequestHandler } from 'express';
import { verifyToken, TokenPayload } from '../lib/authUtils';

declare module 'express-serve-static-core' {
    interface Request {
        user?: TokenPayload;
    }
}

export const ROLES = {
    SUPER_ADMIN: 'superadmin',
    ADMIN: 'admin',
    ADMIN_PSMB: 'admin_psmb',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? verifyToken(token) : null;

    if (!payload) {
        res.status(401).json({ success: false, message: 'Sesi tidak valid atau kedaluwarsa' });
        return;
    }

    req.user = payload;
    next();
};

/** Batasi ke role tertentu. Pakai setelah requireAuth. */
export const requireRole =
    (...roles: string[]) =>
        (req: Request, res: Response, next: NextFunction): void => {
            if (!req.user || !roles.includes(req.user.role)) {
                res.status(403).json({ success: false, message: 'Akses ditolak' });
                return;
            }
            next();
        };

export const requireAdmin: RequestHandler[] = [requireAuth, requireRole(ROLES.ADMIN, ROLES.SUPER_ADMIN)];

export const requirePsmbAdmin: RequestHandler[] = [requireAuth, requireRole(ROLES.ADMIN_PSMB, ROLES.SUPER_ADMIN)];

export const requireAnyAdmin: RequestHandler[] = [
    requireAuth,
    requireRole(ROLES.ADMIN, ROLES.ADMIN_PSMB, ROLES.SUPER_ADMIN),
];

export const requireSuperAdmin: RequestHandler[] = [requireAuth, requireRole(ROLES.SUPER_ADMIN)];