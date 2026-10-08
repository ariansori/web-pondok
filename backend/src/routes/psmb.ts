import { Router } from 'express';
import { requireAdmin, requireSuperAdmin } from '../middleware/auth';
import { submitLimiter } from '../middleware/rateLimit';
import { createPSMB, listPSMB, updatePSMBStatus, deletePSMB } from '../controllers/psmb';

const router = Router();

router.post('/', submitLimiter, createPSMB);

router.get('/', requireAdmin, listPSMB);
router.put('/:id/status', requireAdmin, updatePSMBStatus);

router.delete('/:id', requireSuperAdmin, deletePSMB);

export default router;