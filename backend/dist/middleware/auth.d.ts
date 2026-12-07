import { Request, Response, NextFunction, RequestHandler } from 'express';
import { TokenPayload } from '../lib/authUtils';
declare module 'express-serve-static-core' {
    interface Request {
        user?: TokenPayload;
    }
}
export declare const ROLES: {
    readonly SUPER_ADMIN: "superadmin";
    readonly ADMIN: "admin";
    readonly ADMIN_PSMB: "admin_psmb";
};
export type Role = (typeof ROLES)[keyof typeof ROLES];
/**
 * Verifikasi Bearer JWT terhadap database secara langsung:
 * memastikan akun masih aktif, role mutakhir, dan token_version belum direvokasi.
 */
export declare function authenticateBearerHeader(authHeader?: string): Promise<TokenPayload | null>;
export declare const requireAuth: (req: Request, res: Response, next: NextFunction) => void;
/** Batasi ke role tertentu. Pakai setelah requireAuth. */
export declare const requireRole: (...roles: string[]) => (req: Request, res: Response, next: NextFunction) => void;
export declare const requireAdmin: RequestHandler[];
export declare const requirePsmbAdmin: RequestHandler[];
export declare const requireAnyAdmin: RequestHandler[];
export declare const requireSuperAdmin: RequestHandler[];
//# sourceMappingURL=auth.d.ts.map