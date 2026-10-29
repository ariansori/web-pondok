import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import {
  getMaklumats,
  getMaklumatById,
  createMaklumat,
  updateMaklumat,
  deleteMaklumat
} from '../controllers/maklumat';

const router = Router();

router.get('/', getMaklumats);
router.get('/:id', getMaklumatById);
router.post('/', ...requireAdmin, createMaklumat);
router.put('/:id', ...requireAdmin, updateMaklumat);
router.delete('/:id', ...requireAdmin, deleteMaklumat);

export default router;