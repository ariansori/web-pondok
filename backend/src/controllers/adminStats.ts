import { Request, Response } from 'express';
import { RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';

// GET /api/admin/stats — ringkasan dashboard, dihitung dari database (satu query)
export const getAdminStats = asyncHandler(async (_req: Request, res: Response) => {
    const [rows] = await pool.query<RowDataPacket[]>(`
    SELECT
      (SELECT COUNT(*) FROM psmb_registrations)                       AS totalPSMB,
      (SELECT COUNT(*) FROM psmb_registrations WHERE status='pending') AS pendingPSMB,
      (SELECT COUNT(*) FROM artikel)                                  AS totalArtikel,
      (SELECT COUNT(*) FROM agenda)                                   AS totalAgenda,
      (SELECT COUNT(*) FROM maklumat)                                 AS totalMaklumat,
      (SELECT COUNT(*) FROM forum_qa)                                 AS totalQA,
      (SELECT COUNT(*) FROM forum_qa WHERE status='pending')          AS pendingQA,
      (SELECT COUNT(*) FROM bahtsu_masail)                            AS totalBahtsu,
      (SELECT COUNT(*) FROM galeri)                                   AS totalGaleri
  `);

    res.json({ success: true, data: rows[0] });
});