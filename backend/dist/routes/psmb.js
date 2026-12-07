"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimit_1 = require("../middleware/rateLimit");
const psmb_1 = require("../controllers/psmb");
const psmbCms_1 = require("../controllers/psmbCms");
const router = (0, express_1.Router)();
// ── Publik (Portal PSMB & Web Profile) ──
router.get('/public/config', psmbCms_1.getPsmbPublicConfig);
router.post('/public/register', rateLimit_1.submitLimiter, psmb_1.createPSMB);
router.post('/public/status', rateLimit_1.psmbUploadLimiter, psmb_1.checkPsmbStatus);
router.post('/public/documents', rateLimit_1.psmbUploadLimiter, psmb_1.uploadPublicDocument);
router.post('/public/payment', rateLimit_1.psmbUploadLimiter, psmb_1.submitPublicPayment);
// ── Akses File Privat (Berkas Persyaratan & Bukti Transfer) ──
router.get('/files/:category/:id', rateLimit_1.downloadLimiter, psmb_1.servePrivatePsmbFile);
// ── Admin PSMB: Statistik, Pendaftar, Verifikasi Berkas & Pembayaran, Export ──
router.get('/admin/stats', ...auth_1.requirePsmbAdmin, psmb_1.getPsmbAdminStats);
router.get('/admin/export', ...auth_1.requirePsmbAdmin, psmb_1.exportPsmbRegistrations);
router.get('/admin/registrations', ...auth_1.requirePsmbAdmin, psmb_1.listPSMB);
router.post('/admin/registrations', ...auth_1.requirePsmbAdmin, psmb_1.createOfflinePSMB);
router.get('/admin/registrations/:id', ...auth_1.requirePsmbAdmin, psmb_1.getPsmbRegistrationDetail);
router.put('/admin/registrations/:id', ...auth_1.requirePsmbAdmin, psmb_1.updatePsmbRegistration);
router.patch('/admin/registrations/:id/status', ...auth_1.requirePsmbAdmin, psmb_1.updatePSMBStatus);
router.post('/admin/registrations/:id/documents', ...auth_1.requirePsmbAdmin, psmb_1.adminUploadDocument);
router.delete('/admin/registrations/:id', ...auth_1.requireSuperAdmin, psmb_1.deletePSMB);
router.patch('/admin/documents/:docId', ...auth_1.requirePsmbAdmin, psmb_1.verifyPsmbDocument);
router.patch('/admin/payments/:registrationId', ...auth_1.requirePsmbAdmin, psmb_1.verifyPsmbPayment);
// ── Admin PSMB: Manajemen Gelombang, CMS, Rincian Biaya & FAQ ──
router.get('/admin/periods', ...auth_1.requirePsmbAdmin, psmbCms_1.listPeriods);
router.post('/admin/periods', ...auth_1.requirePsmbAdmin, psmbCms_1.createPeriod);
router.put('/admin/periods/:id', ...auth_1.requirePsmbAdmin, psmbCms_1.updatePeriod);
router.delete('/admin/periods/:id', ...auth_1.requireSuperAdmin, psmbCms_1.deletePeriod);
router.get('/admin/cms', ...auth_1.requirePsmbAdmin, psmbCms_1.getPsmbCms);
router.put('/admin/cms', ...auth_1.requirePsmbAdmin, psmbCms_1.updatePsmbCms);
router.post('/admin/cms/upload', ...auth_1.requirePsmbAdmin, psmbCms_1.uploadPsmbCmsMedia);
router.get('/admin/fees', ...auth_1.requirePsmbAdmin, psmbCms_1.listFees);
router.post('/admin/fees', ...auth_1.requirePsmbAdmin, psmbCms_1.createFee);
router.put('/admin/fees/:id', ...auth_1.requirePsmbAdmin, psmbCms_1.updateFee);
router.delete('/admin/fees/:id', ...auth_1.requirePsmbAdmin, psmbCms_1.deleteFee);
router.get('/admin/faqs', ...auth_1.requirePsmbAdmin, psmbCms_1.listFaqs);
router.post('/admin/faqs', ...auth_1.requirePsmbAdmin, psmbCms_1.createFaq);
router.put('/admin/faqs/:id', ...auth_1.requirePsmbAdmin, psmbCms_1.updateFaq);
router.delete('/admin/faqs/:id', ...auth_1.requirePsmbAdmin, psmbCms_1.deleteFaq);
// ── Legacy Routes (kompatibilitas mundur Web Profile lama) ──
router.post('/', rateLimit_1.submitLimiter, psmb_1.createPSMB);
router.get('/', ...auth_1.requirePsmbAdmin, psmb_1.listPSMB);
router.put('/:id/status', ...auth_1.requirePsmbAdmin, psmb_1.updatePSMBStatus);
router.delete('/:id', ...auth_1.requireSuperAdmin, psmb_1.deletePSMB);
exports.default = router;
//# sourceMappingURL=psmb.js.map