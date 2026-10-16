import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { getStats, createStat, updateStat, deleteStat, updateStats } from '../controllers/stats';

const router = Router();

// Publik: dibaca section statistik di beranda
router.get('/', getStats);

// Admin
router.post('/', ...requireAdmin, createStat);
router.put('/', ...requireAdmin, updateStats);
router.put('/:id', ...requireAdmin, updateStat);
router.delete('/:id', ...requireAdmin, deleteStat);

export default router;
