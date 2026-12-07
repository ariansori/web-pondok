import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { getAdminStats } from '../controllers/adminStats';

const router = Router();

router.use(...requireAdmin);
router.get('/', getAdminStats);

export default router;