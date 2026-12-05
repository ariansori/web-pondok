import { Request, Response } from 'express';
export declare const DOC_TYPES: readonly ["formulir", "ijazah", "kartu_nisn", "kk", "ktp_ortu", "akta_kelahiran", "pas_foto", "rapor"];
export declare const createPSMB: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const checkPsmbStatus: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const uploadPublicDocument: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const submitPublicPayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const servePrivatePsmbFile: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const getPsmbAdminStats: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const listPSMB: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const createOfflinePSMB: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const getPsmbRegistrationDetail: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const updatePsmbRegistration: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const updatePSMBStatus: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const verifyPsmbDocument: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const adminUploadDocument: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const verifyPsmbPayment: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const exportPsmbRegistrations: (req: Request, res: Response, next: import("express").NextFunction) => void;
export declare const deletePSMB: (req: Request, res: Response, next: import("express").NextFunction) => void;
//# sourceMappingURL=psmb.d.ts.map