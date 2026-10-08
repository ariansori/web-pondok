import { Router } from 'express';
import { loginLimiter, otpLimiter, resendOtpLimiter } from '../middleware/rateLimit';
import { login, verifyOtp, resendOtp, getMe } from '../controllers/auth';

const router = Router();

router.post('/login', loginLimiter, login);
router.post('/verify-otp', otpLimiter, verifyOtp);
router.post('/resend-otp', resendOtpLimiter, resendOtp);
router.get('/me', getMe);

export default router;