export type UserRole = 'superadmin' | 'admin' | 'admin_psmb';
export interface TokenPayload {
    id: number;
    email: string;
    nama: string;
    role: UserRole;
    exp: number;
}
export declare function hashPassword(password: string): string;
export declare function verifyPassword(password: string, storedHash: string): boolean;
/** True jika hash masih format lama dan sebaiknya di-hash ulang setelah login berhasil. */
export declare function needsRehash(storedHash: string): boolean;
export declare function generateOtp(): string;
export declare function createToken(user: {
    id: number;
    email: string;
    nama: string;
    role: UserRole;
}): string;
export declare function verifyToken(token: string): TokenPayload | null;
//# sourceMappingURL=authUtils.d.ts.map