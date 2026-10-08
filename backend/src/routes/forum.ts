import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { submitLimiter, downloadLimiter } from '../middleware/rateLimit';
import { getPublicQAs, getAdminQAs, createQA, answerQA, deleteQA } from '../controllers/forumQa';
import {
  getBahtsu,
  createBahtsu,
  updateBahtsu,
  deleteBahtsu,
  countBahtsuDownload,
} from '../controllers/bahtsu';

const router = Router();

// ── Tanya Jawab ──
// '/qa/admin' harus didaftarkan sebelum rute ber-parameter '/qa/:id'
router.get('/qa', getPublicQAs);
router.get('/qa/admin', requireAdmin, getAdminQAs);
router.post('/qa', submitLimiter, createQA);
router.put('/qa/:id', requireAdmin, answerQA);
router.delete('/qa/:id', requireAdmin, deleteQA);

// ── Bahtsu Masail ──
router.get('/bahtsu', getBahtsu);
router.post('/bahtsu', requireAdmin, createBahtsu);
router.put('/bahtsu/:id', requireAdmin, updateBahtsu);
router.delete('/bahtsu/:id', requireAdmin, deleteBahtsu);
router.post('/bahtsu/:id/download', downloadLimiter, countBahtsuDownload);

export default router;