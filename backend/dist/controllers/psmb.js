"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePSMB = exports.updatePSMBStatus = exports.listPSMB = exports.createPSMB = void 0;
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
const JENJANG = ['RA', 'MI', 'MTs', 'MA'];
const GENDERS = ['L', 'P'];
const STATUSES = ['pending', 'diterima', 'ditolak'];
const PHONE_REGEX = /^(\+62|62|0)8\d{7,12}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
// ── Publik ──
// POST /api/psmb
exports.createPSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const namaLengkap = (0, validate_1.text)(body.nama_lengkap, 150);
    const noHp = (0, validate_1.text)(body.no_hp, 20).replace(/[\s-]/g, '');
    if (!namaLengkap || !noHp) {
        (0, validate_1.fail)(res, 400, 'Nama lengkap dan nomor HP/WhatsApp wajib diisi');
        return;
    }
    if (!PHONE_REGEX.test(noHp)) {
        (0, validate_1.fail)(res, 400, 'Format nomor HP/WhatsApp tidak valid');
        return;
    }
    // Terima "MTS"/"mts" dari klien, simpan sebagai "MTs"
    const jenjang = JENJANG.find((j) => j.toLowerCase() === (0, validate_1.text)(body.jenjang, 10).toLowerCase());
    if (!jenjang) {
        (0, validate_1.fail)(res, 400, 'Jenjang pendidikan tidak valid');
        return;
    }
    const jenisKelamin = body.jenis_kelamin ?? 'L';
    if (!(0, validate_1.isOneOf)(GENDERS, jenisKelamin)) {
        (0, validate_1.fail)(res, 400, 'Jenis kelamin tidak valid');
        return;
    }
    const tanggalLahir = (0, validate_1.text)(body.tanggal_lahir, 10) || null;
    if (tanggalLahir && !DATE_REGEX.test(tanggalLahir)) {
        (0, validate_1.fail)(res, 400, 'Format tanggal lahir harus YYYY-MM-DD');
        return;
    }
    // Jangan tangkap error DB di sini: kegagalan simpan harus terlihat (500), bukan pura-pura sukses.
    const [result] = await connection_1.default.query(`INSERT INTO psmb_registrations
       (nama_lengkap, tempat_lahir, tanggal_lahir, jenis_kelamin, asal_sekolah, jenjang,
        nama_ayah, nama_ibu, no_hp, alamat, program_tambahan, catatan, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`, [
        namaLengkap,
        (0, validate_1.text)(body.tempat_lahir, 100),
        tanggalLahir,
        jenisKelamin,
        (0, validate_1.text)(body.asal_sekolah, 150),
        jenjang,
        (0, validate_1.text)(body.nama_ayah, 150),
        (0, validate_1.text)(body.nama_ibu, 150),
        noHp,
        (0, validate_1.text)(body.alamat, 500),
        (0, validate_1.text)(body.program_tambahan, 100) || null,
        (0, validate_1.text)(body.catatan, 1000) || null,
    ]);
    res.status(201).json({
        success: true,
        message: 'Pendaftaran berhasil dikirim! Tim Sekretariat PSMB Al-Fatich akan segera menghubungi Anda.',
        data: { id: result.insertId },
    });
});
// ── Admin (dilindungi requireAuth di routes) ──
// GET /api/psmb?status=pending&limit=100
exports.listPSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const status = (0, validate_1.isOneOf)(STATUSES, req.query.status) ? req.query.status : null;
    const limit = Math.min(Math.max(Number(req.query.limit) || 300, 1), 500);
    const where = status ? 'WHERE status = ?' : '';
    const params = status ? [status, limit] : [limit];
    // nama_santri / nama_wali / no_hp_wali = alias untuk halaman admin lama.
    // Hapus alias ini setelah admin/psmb memakai nama_lengkap, nama_ayah, dan no_hp.
    const [rows] = await connection_1.default.query(`SELECT id, nama_lengkap, nama_lengkap AS nama_santri, tempat_lahir, tanggal_lahir,
            jenis_kelamin, asal_sekolah, jenjang, nama_ayah, nama_ibu, nama_ayah AS nama_wali,
            no_hp, no_hp AS no_hp_wali, alamat, program_tambahan, catatan,
            status, created_at, updated_at
     FROM psmb_registrations ${where}
     ORDER BY created_at DESC LIMIT ?`, params);
    res.json({ success: true, data: rows });
});
// PUT /api/psmb/:id/status
exports.updatePSMBStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body ?? {};
    if (!Number.isInteger(id) || id < 1) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    if (!(0, validate_1.isOneOf)(STATUSES, status)) {
        (0, validate_1.fail)(res, 400, 'Status tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('UPDATE psmb_registrations SET status = ?, updated_at = NOW() WHERE id = ?', [status, id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Data pendaftar tidak ditemukan');
        return;
    }
    res.json({ success: true, message: `Status santri berhasil diubah menjadi ${status}` });
});
// DELETE /api/psmb/:id
exports.deletePSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM psmb_registrations WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Data pendaftar tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Data pendaftar berhasil dihapus' });
});
//# sourceMappingURL=psmb.js.map