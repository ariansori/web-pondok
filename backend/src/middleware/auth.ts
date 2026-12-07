import { Request, Response, NextFunction, RequestHandler } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { verifyToken, TokenPayload, UserRole } from '../lib/authUtils';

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

interface LiveUserRow extends RowDataPacket {
    id: number;
    nama: string;
    email: string;
    role: UserRole;
    aktif: number;
    token_version?: number;
}

/**
 * Verifikasi Bearer JWT terhadap database secara langsung:
 * memastikan akun masih aktif, role mutakhir, dan token_version belum direvokasi.
 */
export async function authenticateBearerHeader(authHeader?: string): Promise<TokenPayload | null> {
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return null;

    const payload = verifyToken(token);
    if (!payload) return null;

    try {
        let row: LiveUserRow | undefined;
        try {
            const [rows] = await pool.query<LiveUserRow[]>(
                'SELECT id, nama, email, role, aktif, token_version FROM users WHERE id = ? LIMIT 1',
                [payload.id],
            );
            row = rows[0];
        } catch (err) {
            // Fallback sementara jika migrasi 016 (kolom token_version) belum dijalankan
            if ((err as { code?: string }).code === 'ER_BAD_FIELD_ERROR') {
                const [rows] = await pool.query<LiveUserRow[]>(
                    'SELECT id, nama, email, role, aktif FROM users WHERE id = ? LIMIT 1',
                    [payload.id],
                );
                row = rows[0];
            } else {
                throw err;
            }
        }

        if (!row || !row.aktif) return null;

        if (
            typeof row.token_version === 'number' &&
            typeof payload.tv === 'number' &&
            row.token_version !== payload.tv
        ) {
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
    } catch (err) {
        console.error('[AUTH] Gagal memverifikasi sesi ke database:', err);
        return null;
    }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction): void => {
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
