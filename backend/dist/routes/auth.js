"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rateLimit_1 = require("../middleware/rateLimit");
const auth_1 = require("../middleware/auth");
const auth_2 = require("../controllers/auth");
const router = (0, express_1.Router)();
router.post('/login', rateLimit_1.loginLimiter, auth_2.login);
router.post('/verify-otp', rateLimit_1.otpLimiter, auth_2.verifyOtp);
router.post('/resend-otp', rateLimit_1.resendOtpLimiter, auth_2.resendOtp);
router.post('/logout', auth_1.requireAuth, auth_2.logout);
router.get('/me', auth_1.requireAuth, auth_2.getMe);
exports.default = router;
//# sourceMappingURL=auth.js.map