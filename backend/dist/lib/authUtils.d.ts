export type UserRole = 'superadmin' | 'admin' | 'admin_psmb';
export interface TokenPayload {
    id: number;
    email: string;
    nama: string;
    role: UserRole;
    tv?: number;
    exp: number;
}
export interface OtpChallengePayload {
    uid: number;
    email: string;
    purpose: 'otp_challenge';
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
    tokenVersion?: number;
}): string;
export declare function createOtpChallengeToken(user: {
    id: number;
    email: string;
}): string;
export declare function verifyOtpChallengeToken(token: string): OtpChallengePayload | null;
export declare function verifyToken(token: string): TokenPayload | null;
//# sourceMappingURL=authUtils.d.ts.map