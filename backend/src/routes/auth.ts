import { Router } from 'express';
import { loginLimiter, otpLimiter, resendOtpLimiter } from '../middleware/rateLimit';
import { requireAuth } from '../middleware/auth';
import { login, verifyOtp, resendOtp, logout, getMe } from '../controllers/auth';

const router = Router();

router.post('/login', loginLimiter, login);
router.post('/verify-otp', otpLimiter, verifyOtp);
router.post('/resend-otp', resendOtpLimiter, resendOtp);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getMe);

export default router;
