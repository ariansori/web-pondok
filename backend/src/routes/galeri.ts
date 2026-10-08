import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import { getGaleri, createGaleri, updateGaleri, deleteGaleri } from '../controllers/galeri';

const router = Router();

// Publik: dibaca halaman /informasi/galeri
router.get('/', getGaleri);

// Admin
router.post('/', ...requireAdmin, createGaleri);
router.put('/:id', ...requireAdmin, updateGaleri);
router.delete('/:id', ...requireAdmin, deleteGaleri);

export default router;