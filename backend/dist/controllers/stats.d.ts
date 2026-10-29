import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
export interface StatRow extends RowDataPacket {
    id: number;
    label: string;
    label_en: string | null;
    value: number;
    suffix: string;
    icon: string;
    sort_order: number;
}
export declare const getStats: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const createStat: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const updateStat: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const deleteStat: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const updateStats: (req: Request, res: Response, next: import("express").NextFunction) => void;
//# sourceMappingURL=stats.d.ts.map