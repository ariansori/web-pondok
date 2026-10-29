"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminStats = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
// GET /api/admin/stats — ringkasan dashboard, dihitung dari database (satu query)
exports.getAdminStats = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query(`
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
//# sourceMappingURL=adminStats.js.map