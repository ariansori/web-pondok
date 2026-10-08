import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { getAgendas, getAgendaById, createAgenda, updateAgenda, deleteAgenda } from '../controllers/agenda';

const router = Router();

router.get('/', getAgendas);
router.get('/:id', getAgendaById);

router.post('/', requireAdmin, createAgenda);
router.put('/:id', requireAdmin, updateAgenda);
router.delete('/:id', requireAdmin, deleteAgenda);

export default router;