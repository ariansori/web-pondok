"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const adminStats_1 = require("../controllers/adminStats");
const router = (0, express_1.Router)();
router.use(...auth_1.requireAdmin);
router.get('/', adminStats_1.getAdminStats);
exports.default = router;
//# sourceMappingURL=adminStats.js.map