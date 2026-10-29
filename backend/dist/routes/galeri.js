"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const galeri_1 = require("../controllers/galeri");
const router = (0, express_1.Router)();
// Publik: dibaca halaman /informasi/galeri
router.get('/', galeri_1.getGaleri);
router.get('/:id', galeri_1.getGaleriById);
// Admin
router.post('/', ...auth_1.requireAdmin, galeri_1.createGaleri);
router.put('/:id', ...auth_1.requireAdmin, galeri_1.updateGaleri);
router.delete('/:id', ...auth_1.requireAdmin, galeri_1.deleteGaleri);
exports.default = router;
//# sourceMappingURL=galeri.js.map