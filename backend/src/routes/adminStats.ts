import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getAdminStats } from '../controllers/adminStats';

const router = Router();

router.use(requireAuth);
router.get('/', getAdminStats);

export default router;