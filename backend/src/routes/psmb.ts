import { Router } from 'express';
import { requirePsmbAdmin, requireSuperAdmin } from '../middleware/auth';
import { submitLimiter, downloadLimiter, psmbUploadLimiter } from '../middleware/rateLimit';
import {
  createPSMB,
  checkPsmbStatus,
  uploadPublicDocument,
  submitPublicPayment,
  servePrivatePsmbFile,
  getPsmbAdminStats,
  listPSMB,
  createOfflinePSMB,
  getPsmbRegistrationDetail,
  updatePsmbRegistration,
  updatePSMBStatus,
  verifyPsmbDocument,
  adminUploadDocument,
  verifyPsmbPayment,
  exportPsmbRegistrations,
  deletePSMB,
} from '../controllers/psmb';
import {
  getPsmbPublicConfig,
  listPeriods,
  createPeriod,
  updatePeriod,
  deletePeriod,
  getPsmbCms,
  updatePsmbCms,
  uploadPsmbCmsMedia,
  listFees,
  createFee,
  updateFee,
  deleteFee,
  listFaqs,
  createFaq,
  updateFaq,
  deleteFaq,
} from '../controllers/psmbCms';

const router = Router();

// ── Publik (Portal PSMB & Web Profile) ──
router.get('/public/config', getPsmbPublicConfig);
router.post('/public/register', submitLimiter, createPSMB);
router.post('/public/status', psmbUploadLimiter, checkPsmbStatus);
router.post('/public/documents', psmbUploadLimiter, uploadPublicDocument);
router.post('/public/payment', psmbUploadLimiter, submitPublicPayment);

// ── Akses File Privat (Berkas Persyaratan & Bukti Transfer) ──
router.get('/files/:category/:id', downloadLimiter, servePrivatePsmbFile);

// ── Admin PSMB: Statistik, Pendaftar, Verifikasi Berkas & Pembayaran, Export ──
router.get('/admin/stats', ...requirePsmbAdmin, getPsmbAdminStats);
router.get('/admin/export', ...requirePsmbAdmin, exportPsmbRegistrations);

router.get('/admin/registrations', ...requirePsmbAdmin, listPSMB);
router.post('/admin/registrations', ...requirePsmbAdmin, createOfflinePSMB);
router.get('/admin/registrations/:id', ...requirePsmbAdmin, getPsmbRegistrationDetail);
router.put('/admin/registrations/:id', ...requirePsmbAdmin, updatePsmbRegistration);
router.patch('/admin/registrations/:id/status', ...requirePsmbAdmin, updatePSMBStatus);
router.post('/admin/registrations/:id/documents', ...requirePsmbAdmin, adminUploadDocument);
router.delete('/admin/registrations/:id', ...requireSuperAdmin, deletePSMB);

router.patch('/admin/documents/:docId', ...requirePsmbAdmin, verifyPsmbDocument);
router.patch('/admin/payments/:registrationId', ...requirePsmbAdmin, verifyPsmbPayment);

// ── Admin PSMB: Manajemen Gelombang, CMS, Rincian Biaya & FAQ ──
router.get('/admin/periods', ...requirePsmbAdmin, listPeriods);
router.post('/admin/periods', ...requirePsmbAdmin, createPeriod);
router.put('/admin/periods/:id', ...requirePsmbAdmin, updatePeriod);
router.delete('/admin/periods/:id', ...requireSuperAdmin, deletePeriod);

router.get('/admin/cms', ...requirePsmbAdmin, getPsmbCms);
router.put('/admin/cms', ...requirePsmbAdmin, updatePsmbCms);
router.post('/admin/cms/upload', ...requirePsmbAdmin, uploadPsmbCmsMedia);

router.get('/admin/fees', ...requirePsmbAdmin, listFees);
router.post('/admin/fees', ...requirePsmbAdmin, createFee);
router.put('/admin/fees/:id', ...requirePsmbAdmin, updateFee);
router.delete('/admin/fees/:id', ...requirePsmbAdmin, deleteFee);

router.get('/admin/faqs', ...requirePsmbAdmin, listFaqs);
router.post('/admin/faqs', ...requirePsmbAdmin, createFaq);
router.put('/admin/faqs/:id', ...requirePsmbAdmin, updateFaq);
router.delete('/admin/faqs/:id', ...requirePsmbAdmin, deleteFaq);

// ── Legacy Routes (kompatibilitas mundur Web Profile lama) ──
router.post('/', submitLimiter, createPSMB);
router.get('/', ...requirePsmbAdmin, listPSMB);
router.put('/:id/status', ...requirePsmbAdmin, updatePSMBStatus);
router.delete('/:id', ...requireSuperAdmin, deletePSMB);

export default router;
