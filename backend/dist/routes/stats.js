"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const stats_1 = require("../controllers/stats");
const router = (0, express_1.Router)();
// Publik: dibaca section statistik di beranda
router.get('/', stats_1.getStats);
// Admin
router.post('/', ...auth_1.requireAdmin, stats_1.createStat);
router.put('/', ...auth_1.requireAdmin, stats_1.updateStats);
router.put('/:id', ...auth_1.requireAdmin, stats_1.updateStat);
router.delete('/:id', ...auth_1.requireAdmin, stats_1.deleteStat);
exports.default = router;
//# sourceMappingURL=stats.js.map