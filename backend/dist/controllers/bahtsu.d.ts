import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
export interface BahtsuRow extends RowDataPacket {
    id: number;
    judul: string;
    kategori: string;
    tahun: number;
    deskripsi: string;
    file_url: string | null;
    download_count: number;
}
export declare const getBahtsu: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const createBahtsu: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const updateBahtsu: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const deleteBahtsu: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const countBahtsuDownload: (req: Request, res: Response, next: import("express").NextFunction) => void;
//# sourceMappingURL=bahtsu.d.ts.map