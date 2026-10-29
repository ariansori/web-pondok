import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
export interface ForumQaRow extends RowDataPacket {
    id: number;
    penanya: string;
    email: string | null;
    pertanyaan: string;
    jawaban: string | null;
    dijawab_oleh: string | null;
    dijawab_at: string | null;
    status: 'pending' | 'answered' | 'closed';
    verified: number;
    created_at: string;
}
export declare const getPublicQAs: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const getAdminQAs: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const createQA: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const answerQA: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const deleteQA: (req: Request, res: Response, next: import("express").NextFunction) => void;
//# sourceMappingURL=forumQa.d.ts.map