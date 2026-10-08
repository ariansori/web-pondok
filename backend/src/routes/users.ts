import { Router } from 'express';
import { requireSuperAdmin } from '../middleware/auth';
import { listUsers, createUser, updateUser, deleteUser } from '../controllers/users';

const router = Router();
router.use(requireSuperAdmin);
router.get('/', listUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

export default router;