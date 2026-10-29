"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimit_1 = require("../middleware/rateLimit");
const forumQa_1 = require("../controllers/forumQa");
const bahtsu_1 = require("../controllers/bahtsu");
const router = (0, express_1.Router)();
// ── Tanya Jawab ──
// '/qa/admin' harus didaftarkan sebelum rute ber-parameter '/qa/:id'
router.get('/qa', forumQa_1.getPublicQAs);
router.get('/qa/admin', auth_1.requireAdmin, forumQa_1.getAdminQAs);
router.post('/qa', rateLimit_1.submitLimiter, forumQa_1.createQA);
router.put('/qa/:id', auth_1.requireAdmin, forumQa_1.answerQA);
router.delete('/qa/:id', auth_1.requireAdmin, forumQa_1.deleteQA);
// ── Bahtsu Masail ──
router.get('/bahtsu', bahtsu_1.getBahtsu);
router.post('/bahtsu', auth_1.requireAdmin, bahtsu_1.createBahtsu);
router.put('/bahtsu/:id', auth_1.requireAdmin, bahtsu_1.updateBahtsu);
router.delete('/bahtsu/:id', auth_1.requireAdmin, bahtsu_1.deleteBahtsu);
router.post('/bahtsu/:id/download', rateLimit_1.downloadLimiter, bahtsu_1.countBahtsuDownload);
exports.default = router;
//# sourceMappingURL=forum.js.map