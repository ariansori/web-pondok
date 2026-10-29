"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const rateLimit_1 = require("../middleware/rateLimit");
const auth_1 = require("../controllers/auth");
const router = (0, express_1.Router)();
router.post('/login', rateLimit_1.loginLimiter, auth_1.login);
router.post('/verify-otp', rateLimit_1.otpLimiter, auth_1.verifyOtp);
router.post('/resend-otp', rateLimit_1.resendOtpLimiter, auth_1.resendOtp);
router.get('/me', auth_1.getMe);
exports.default = router;
//# sourceMappingURL=auth.js.map