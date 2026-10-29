"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimit_1 = require("../middleware/rateLimit");
const psmb_1 = require("../controllers/psmb");
const router = (0, express_1.Router)();
router.post('/', rateLimit_1.submitLimiter, psmb_1.createPSMB);
router.get('/', auth_1.requireAdmin, psmb_1.listPSMB);
router.put('/:id/status', auth_1.requireAdmin, psmb_1.updatePSMBStatus);
router.delete('/:id', auth_1.requireSuperAdmin, psmb_1.deletePSMB);
exports.default = router;
//# sourceMappingURL=psmb.js.map