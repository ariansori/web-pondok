import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { getStats, updateStats } from '../controllers/stats';

const router = Router();

router.get('/', getStats);
router.put('/', requireAdmin, updateStats);

export default router;