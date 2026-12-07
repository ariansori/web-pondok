"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePSMB = exports.exportPsmbRegistrations = exports.verifyPsmbPayment = exports.adminUploadDocument = exports.verifyPsmbDocument = exports.updatePSMBStatus = exports.updatePsmbRegistration = exports.getPsmbRegistrationDetail = exports.createOfflinePSMB = exports.listPSMB = exports.getPsmbAdminStats = exports.servePrivatePsmbFile = exports.submitPublicPayment = exports.uploadPublicDocument = exports.checkPsmbStatus = exports.createPSMB = exports.DOC_TYPES = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const auth_1 = require("../middleware/auth");
const validate_1 = require("../lib/validate");
const fileMagic_1 = require("../lib/fileMagic");
const psmbStorage_1 = require("../lib/psmbStorage");
const PSMB_ALLOWED_MAGIC_MIMES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
];
const WIB_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});
// Lockout per-identifier untuk mencegah enumerasi tanggal lahir di /public/status
const STATUS_LOCKOUT_MAX_FAILS = 5;
const STATUS_LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const statusLookupFailures = new Map();
function isIdentifierLocked(key) {
    const rec = statusLookupFailures.get(key);
    if (!rec)
        return false;
    if (Date.now() > rec.resetAt) {
        statusLookupFailures.delete(key);
        return false;
    }
    return rec.count >= STATUS_LOCKOUT_MAX_FAILS;
}
function recordIdentifierFailure(key) {
    const now = Date.now();
    const rec = statusLookupFailures.get(key);
    if (!rec || now > rec.resetAt) {
        statusLookupFailures.set(key, { count: 1, resetAt: now + STATUS_LOCKOUT_WINDOW_MS });
    }
    else {
        rec.count += 1;
    }
}
function clearIdentifierFailure(key) {
    statusLookupFailures.delete(key);
}
function formatYmdWib(value) {
    if (!value)
        return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed))
            return trimmed;
        const d = new Date(trimmed);
        return Number.isNaN(d.getTime()) ? '' : WIB_DATE_FMT.format(d);
    }
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '' : WIB_DATE_FMT.format(value);
    }
    return '';
}
function maskPersonName(fullName) {
    return fullName
        .trim()
        .split(/\s+/)
        .map((part) => (part.length <= 2 ? `${part[0] || ''}*` : `${part.slice(0, 2)}${'*'.repeat(Math.min(part.length - 2, 6))}`))
        .join(' ');
}
function validateAndNormalizePrivateUpload(file) {
    const detected = (0, fileMagic_1.validateUploadedFileMagic)(file.path, PSMB_ALLOWED_MAGIC_MIMES);
    if (!detected) {
        (0, psmbStorage_1.removePrivateFile)(file.filename);
        return null;
    }
    let finalFilename = file.filename;
    const currentExt = path_1.default.extname(finalFilename).toLowerCase();
    if (currentExt !== detected.ext) {
        const renamed = `${finalFilename.slice(0, currentExt ? -currentExt.length : undefined)}${detected.ext}`;
        const newPath = path_1.default.join(psmbStorage_1.PSMB_PRIVATE_DIR, renamed);
        try {
            fs_1.default.renameSync(file.path, newPath);
            finalFilename = renamed;
        }
        catch {
            (0, psmbStorage_1.removePrivateFile)(file.filename);
            return null;
        }
    }
    return { filename: finalFilename, mime: detected.mime };
}
const JENJANG_LIST = ['RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ'];
const LEMBAGA_TAMBAHAN_LIST = ['MADIN', 'MQ'];
const GENDERS = ['L', 'P'];
const STATUS_ANAK_LIST = ['anak_kandung', 'anak_angkat', 'lainnya'];
const GOL_DARAH_LIST = ['A', 'B', 'AB', 'O', 'tidak_tahu'];
const PROGRAM_LIST = ['reguler', 'terpadu', 'mukim_pesantren'];
const SERAGAM_LIST = ['S', 'M', 'L', 'XL', 'XXL'];
const ORTU_STATUS_LIST = ['masih_hidup', 'sudah_meninggal'];
const PENGHASILAN_LIST = ['lt_1jt', '1jt_2jt', '2jt_4jt', 'gt_4jt'];
const BANTUAN_LIST = ['tidak_ada', 'KIP', 'PKH', 'KKS', 'KPS', 'lainnya'];
const REGISTRATION_STATUSES = [
    'pending',
    'verifikasi_berkas',
    'menunggu_tes',
    'diterima',
    'cadangan',
    'ditolak',
    'mengundurkan_diri',
];
exports.DOC_TYPES = [
    'formulir',
    'ijazah',
    'kartu_nisn',
    'kk',
    'ktp_ortu',
    'akta_kelahiran',
    'pas_foto',
    'rapor',
];
const DOC_DIGITAL_STATUSES = ['belum_upload', 'terunggah', 'valid', 'revisi'];
const DOC_FISIK_STATUSES = ['tidak_ada', 'ada'];
const PAYMENT_METHODS = ['transfer', 'tunai'];
const PAYMENT_STATUSES = ['belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak'];
const PHONE_REGEX = /^(\+62|62|0)8\d{7,13}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NIK_REGEX = /^\d{16}$/;
// ── Helpers ──
function normalizeJenjang(value) {
    const raw = (0, validate_1.text)(value, 20).toLowerCase();
    if (!raw)
        return null;
    return JENJANG_LIST.find((j) => j.toLowerCase() === raw) ?? null;
}
function normalizeLembagaTambahan(value) {
    let items = [];
    if (Array.isArray(value)) {
        items = value.map((v) => String(v).trim().toUpperCase());
    }
    else if (typeof value === 'string' && value.trim()) {
        items = value.split(',').map((v) => v.trim().toUpperCase());
    }
    const valid = Array.from(new Set(items.filter((v) => (0, validate_1.isOneOf)(LEMBAGA_TAMBAHAN_LIST, v))));
    return valid.length > 0 ? valid.join(',') : null;
}
function optionalPositiveInt(value, max = 100000000) {
    if (value === null || value === undefined || value === '')
        return null;
    const num = Number(value);
    return Number.isInteger(num) && num >= 0 && num <= max ? num : null;
}
function optionalDate(value) {
    const str = (0, validate_1.text)(value, 10);
    if (!str)
        return null;
    return DATE_REGEX.test(str) ? str : null;
}
function parseOptionalDateTime(value) {
    const str = (0, validate_1.text)(value, 30);
    if (!str)
        return null;
    if (DATE_REGEX.test(str))
        return `${str} 00:00:00`;
    const parsed = new Date(str);
    if (Number.isNaN(parsed.getTime()))
        return null;
    return parsed.toISOString().slice(0, 19).replace('T', ' ');
}
function runSinglePrivateUpload(req, res, fieldName = 'file') {
    return new Promise((resolve, reject) => {
        psmbStorage_1.psmbPrivateUpload.single(fieldName)(req, res, (err) => {
            if (err) {
                reject(err);
                return;
            }
            resolve(req.file);
        });
    });
}
async function getActivePeriod() {
    const [rows] = await connection_1.default.query('SELECT * FROM psmb_periods ORDER BY is_active DESC, tanggal_buka DESC, id DESC LIMIT 1');
    return rows[0] ?? null;
}
async function ensureRegistrationDocuments(registrationId, jalurInput) {
    for (const docType of exports.DOC_TYPES) {
        const statusDigital = docType === 'formulir' && jalurInput === 'online' ? 'valid' : 'belum_upload';
        const statusFisik = docType === 'formulir' && jalurInput === 'offline' ? 'ada' : 'tidak_ada';
        await connection_1.default.query(`INSERT IGNORE INTO psmb_documents (registration_id, doc_type, status_digital, status_fisik)
       VALUES (?, ?, ?, ?)`, [registrationId, docType, statusDigital, statusFisik]);
    }
}
async function recordStatusLog(params) {
    await connection_1.default.query(`INSERT INTO psmb_status_logs (registration_id, kategori, old_status, new_status, note, changed_by, changed_by_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`, [
        params.registrationId,
        params.kategori,
        params.oldStatus ?? null,
        params.newStatus,
        params.note ?? null,
        params.changedBy ?? null,
        params.changedByName ?? null,
    ]);
}
async function findRegistrationByCredentials(noPendaftaran, kodeAkses) {
    if (!noPendaftaran || !kodeAkses)
        return null;
    const [rows] = await connection_1.default.query(`SELECT * FROM psmb_registrations
     WHERE UPPER(no_pendaftaran) = UPPER(?) AND UPPER(kode_akses) = UPPER(?)
     LIMIT 1`, [noPendaftaran.trim(), kodeAkses.trim()]);
    return rows[0] ?? null;
}
async function loadFullRegistrationDetail(id) {
    const [regRows] = await connection_1.default.query(`SELECT r.*,
       p.tahun_ajaran, p.nama_gelombang, p.biaya_pendaftaran
     FROM psmb_registrations r
     LEFT JOIN psmb_periods p ON p.id = r.period_id
     WHERE r.id = ?
     LIMIT 1`, [id]);
    const registration = regRows[0];
    if (!registration)
        return null;
    await ensureRegistrationDocuments(id, registration.jalur_input === 'offline' ? 'offline' : 'online');
    const [documents] = await connection_1.default.query(`SELECT * FROM psmb_documents WHERE registration_id = ? ORDER BY FIELD(
       doc_type, 'formulir', 'ijazah', 'kartu_nisn', 'kk', 'ktp_ortu', 'akta_kelahiran', 'pas_foto', 'rapor'
     )`, [id]);
    const [payRows] = await connection_1.default.query('SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1', [id]);
    const payment = payRows[0] ?? null;
    const [logs] = await connection_1.default.query('SELECT * FROM psmb_status_logs WHERE registration_id = ? ORDER BY created_at DESC, id DESC LIMIT 50', [id]);
    return {
        ...registration,
        documents: documents.map((d) => ({
            ...d,
            file_url: d.file_path ? `/api/psmb/files/doc/${d.id}` : null,
        })),
        payment: payment
            ? {
                ...payment,
                bukti_url: payment.bukti_file_path ? `/api/psmb/files/payment/${payment.id}` : null,
            }
            : null,
        logs,
    };
}
function validateAndExtractPayload(body, isOffline = false) {
    const namaLengkap = (0, validate_1.text)(body.nama_lengkap, 150);
    const noHp = (0, validate_1.text)(body.no_hp ?? body.no_hp_ortu, 20).replace(/[\s-]/g, '');
    if (!namaLengkap || !noHp) {
        return { error: 'Nama lengkap dan nomor HP/WhatsApp wajib diisi' };
    }
    if (!PHONE_REGEX.test(noHp)) {
        return { error: 'Format nomor HP/WhatsApp tidak valid (gunakan 08... atau 628...)' };
    }
    const jenjang = normalizeJenjang(body.jenjang);
    if (!jenjang) {
        return { error: 'Jenjang / lembaga pendidikan tidak valid (pilih RA, MI, MTs, MA, MADIN, atau MQ)' };
    }
    const jenisKelamin = body.jenis_kelamin ?? 'L';
    if (!(0, validate_1.isOneOf)(GENDERS, jenisKelamin)) {
        return { error: 'Jenis kelamin tidak valid (L atau P)' };
    }
    const tanggalLahirRaw = (0, validate_1.text)(body.tanggal_lahir, 10);
    if (tanggalLahirRaw && !DATE_REGEX.test(tanggalLahirRaw)) {
        return { error: 'Format tanggal lahir siswa harus YYYY-MM-DD' };
    }
    const nik = (0, validate_1.text)(body.nik, 20).replace(/\s/g, '');
    if (nik && !NIK_REGEX.test(nik)) {
        return { error: 'Nomor Induk Keluarga (NIK) harus tepat 16 digit angka' };
    }
    const anakKe = optionalPositiveInt(body.anak_ke, 30);
    const jumlahSaudara = optionalPositiveInt(body.jumlah_saudara, 30);
    if (anakKe && jumlahSaudara && anakKe > jumlahSaudara) {
        return { error: 'Urutan "Anak ke" tidak boleh lebih besar dari "Jumlah saudara"' };
    }
    const statusAnak = (0, validate_1.isOneOf)(STATUS_ANAK_LIST, body.status_anak) ? body.status_anak : 'anak_kandung';
    const golonganDarah = (0, validate_1.isOneOf)(GOL_DARAH_LIST, body.golongan_darah) ? body.golongan_darah : 'tidak_tahu';
    const defaultProgram = jenjang === 'MADIN' || jenjang === 'MQ' ? 'mukim_pesantren' : 'terpadu';
    const programPendidikan = (0, validate_1.isOneOf)(PROGRAM_LIST, body.program_pendidikan) ? body.program_pendidikan : defaultProgram;
    const lembagaTambahan = normalizeLembagaTambahan(body.lembaga_tambahan ?? body.program_tambahan);
    const ukuranSeragam = (0, validate_1.isOneOf)(SERAGAM_LIST, body.ukuran_seragam) ? body.ukuran_seragam : null;
    const ayahStatus = (0, validate_1.isOneOf)(ORTU_STATUS_LIST, body.ayah_status) ? body.ayah_status : 'masih_hidup';
    const ibuStatus = (0, validate_1.isOneOf)(ORTU_STATUS_LIST, body.ibu_status) ? body.ibu_status : 'masih_hidup';
    const penghasilanOrtu = (0, validate_1.isOneOf)(PENGHASILAN_LIST, body.penghasilan_ortu) ? body.penghasilan_ortu : null;
    const jenisBantuan = (0, validate_1.isOneOf)(BANTUAN_LIST, body.jenis_bantuan) ? body.jenis_bantuan : 'tidak_ada';
    const waliPenghasilan = (0, validate_1.isOneOf)(PENGHASILAN_LIST, body.wali_penghasilan) ? body.wali_penghasilan : null;
    const alamat = (0, validate_1.text)(body.alamat ?? body.alamat_rumah, 1000);
    const alamatOrtu = (0, validate_1.text)(body.alamat_ortu, 1000) || alamat;
    const metodeBayar = (0, validate_1.isOneOf)(PAYMENT_METHODS, body.metode_bayar) ? body.metode_bayar : 'transfer';
    return {
        data: {
            jalur_input: isOffline ? 'offline' : 'online',
            nama_lengkap: namaLengkap,
            tempat_lahir: (0, validate_1.text)(body.tempat_lahir, 100) || null,
            tanggal_lahir: tanggalLahirRaw || null,
            jenis_kelamin: jenisKelamin,
            anak_ke: anakKe,
            jumlah_saudara: jumlahSaudara,
            status_anak: statusAnak,
            status_anak_lainnya: statusAnak === 'lainnya' ? (0, validate_1.text)(body.status_anak_lainnya, 100) || null : null,
            nik: nik || null,
            tinggi_badan_cm: optionalPositiveInt(body.tinggi_badan_cm, 300),
            berat_badan_kg: optionalPositiveInt(body.berat_badan_kg, 300),
            golongan_darah: golonganDarah,
            alamat: alamat || null,
            jenjang,
            masuk_kelas: (0, validate_1.text)(body.masuk_kelas, 30) || null,
            program_pendidikan: programPendidikan,
            lembaga_tambahan: lembagaTambahan,
            program_tambahan: lembagaTambahan || (0, validate_1.text)(body.program_tambahan, 100) || null,
            is_mutasi: Boolean(body.is_mutasi),
            asal_sekolah: (0, validate_1.text)(body.asal_sekolah, 150) || null,
            alamat_sekolah_asal: (0, validate_1.text)(body.alamat_sekolah_asal, 500) || null,
            nisn: (0, validate_1.text)(body.nisn, 20) || null,
            prestasi: (0, validate_1.text)(body.prestasi, 1000) || null,
            ukuran_seragam: ukuranSeragam,
            nama_ayah: (0, validate_1.text)(body.nama_ayah ?? body.ayah_nama, 150) || null,
            ayah_tempat_lahir: (0, validate_1.text)(body.ayah_tempat_lahir, 100) || null,
            ayah_tanggal_lahir: optionalDate(body.ayah_tanggal_lahir),
            ayah_pekerjaan: (0, validate_1.text)(body.ayah_pekerjaan, 120) || null,
            ayah_pendidikan: (0, validate_1.text)(body.ayah_pendidikan, 100) || null,
            ayah_status: ayahStatus,
            nama_ibu: (0, validate_1.text)(body.nama_ibu ?? body.ibu_nama, 150) || null,
            ibu_tempat_lahir: (0, validate_1.text)(body.ibu_tempat_lahir, 100) || null,
            ibu_tanggal_lahir: optionalDate(body.ibu_tanggal_lahir),
            ibu_pekerjaan: (0, validate_1.text)(body.ibu_pekerjaan, 120) || null,
            ibu_pendidikan: (0, validate_1.text)(body.ibu_pendidikan, 100) || null,
            ibu_status: ibuStatus,
            penghasilan_ortu: penghasilanOrtu,
            alamat_ortu: alamatOrtu || null,
            no_hp: noHp,
            jenis_bantuan: jenisBantuan,
            jenis_bantuan_lainnya: jenisBantuan === 'lainnya' ? (0, validate_1.text)(body.jenis_bantuan_lainnya, 100) || null : null,
            no_kartu_bantuan: jenisBantuan !== 'tidak_ada' ? (0, validate_1.text)(body.no_kartu_bantuan, 80) || null : null,
            wali_nama: (0, validate_1.text)(body.wali_nama, 150) || null,
            wali_pekerjaan: (0, validate_1.text)(body.wali_pekerjaan, 120) || null,
            wali_pendidikan: (0, validate_1.text)(body.wali_pendidikan, 100) || null,
            wali_penghasilan: waliPenghasilan,
            wali_alamat: (0, validate_1.text)(body.wali_alamat, 500) || null,
            wali_no_hp: (0, validate_1.text)(body.wali_no_hp, 20).replace(/[\s-]/g, '') || null,
            catatan: (0, validate_1.text)(body.catatan, 1000) || null,
            metode_bayar: metodeBayar,
        },
    };
}
// ============================================================================
// ── PUBLIK ENDPOINTS ──
// ============================================================================
// POST /api/psmb & POST /api/psmb/public/register
exports.createPSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const parsed = validateAndExtractPayload(req.body ?? {}, false);
    if ('error' in parsed) {
        (0, validate_1.fail)(res, 400, parsed.error ?? 'Data pendaftaran tidak valid');
        return;
    }
    const d = parsed.data;
    const activePeriod = await getActivePeriod();
    const todayWib = WIB_DATE_FMT.format(new Date());
    const openStart = formatYmdWib(activePeriod?.tanggal_buka);
    const openEnd = formatYmdWib(activePeriod?.tanggal_tutup);
    const isPeriodOpen = Boolean(activePeriod &&
        Boolean(activePeriod.is_active) &&
        openStart &&
        openEnd &&
        todayWib >= openStart &&
        todayWib <= openEnd);
    if (!isPeriodOpen || !activePeriod) {
        (0, validate_1.fail)(res, 403, 'Pendaftaran PSMB online sedang ditutup. Silakan hubungi sekretariat untuk informasi gelombang berikutnya.');
        return;
    }
    // Pendaftaran publik selalu memakai gelombang aktif yang sedang dibuka (bukan period_id dari klien)
    const periodId = Number(activePeriod.id);
    // Anti-duplikasi NIK di gelombang yang sama (tanpa membocorkan no_pendaftaran)
    if (d.nik && periodId) {
        const [existing] = await connection_1.default.query(`SELECT id FROM psmb_registrations
       WHERE nik = ? AND period_id = ? AND status NOT IN ('ditolak', 'mengundurkan_diri')
       LIMIT 1`, [d.nik, periodId]);
        if (existing.length > 0) {
            (0, validate_1.fail)(res, 409, 'NIK tersebut sudah terdaftar pada gelombang ini. Silakan gunakan menu Cek Status dengan Nomor Pendaftaran dan Kode Akses Anda.');
            return;
        }
    }
    const kodeAkses = (0, psmbStorage_1.generateAccessCode)();
    const [result] = await connection_1.default.query(`INSERT INTO psmb_registrations (
       period_id, kode_akses, jalur_input,
       nama_lengkap, tempat_lahir, tanggal_lahir, jenis_kelamin,
       anak_ke, jumlah_saudara, status_anak, status_anak_lainnya, nik,
       tinggi_badan_cm, berat_badan_kg, golongan_darah, alamat,
       jenjang, masuk_kelas, program_pendidikan, lembaga_tambahan, program_tambahan, is_mutasi,
       asal_sekolah, alamat_sekolah_asal, nisn, prestasi, ukuran_seragam,
       nama_ayah, ayah_tempat_lahir, ayah_tanggal_lahir, ayah_pekerjaan, ayah_pendidikan, ayah_status,
       nama_ibu, ibu_tempat_lahir, ibu_tanggal_lahir, ibu_pekerjaan, ibu_pendidikan, ibu_status,
       penghasilan_ortu, alamat_ortu, no_hp,
       jenis_bantuan, jenis_bantuan_lainnya, no_kartu_bantuan,
       wali_nama, wali_pekerjaan, wali_pendidikan, wali_penghasilan, wali_alamat, wali_no_hp,
       catatan, status
     ) VALUES (
       ?, ?, 'online',
       ?, ?, ?, ?,
       ?, ?, ?, ?, ?,
       ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?,
       ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, 'pending'
     )`, [
        periodId, kodeAkses,
        d.nama_lengkap, d.tempat_lahir, d.tanggal_lahir, d.jenis_kelamin,
        d.anak_ke, d.jumlah_saudara, d.status_anak, d.status_anak_lainnya, d.nik,
        d.tinggi_badan_cm, d.berat_badan_kg, d.golongan_darah, d.alamat,
        d.jenjang, d.masuk_kelas, d.program_pendidikan, d.lembaga_tambahan, d.program_tambahan, d.is_mutasi,
        d.asal_sekolah, d.alamat_sekolah_asal, d.nisn, d.prestasi, d.ukuran_seragam,
        d.nama_ayah, d.ayah_tempat_lahir, d.ayah_tanggal_lahir, d.ayah_pekerjaan, d.ayah_pendidikan, d.ayah_status,
        d.nama_ibu, d.ibu_tempat_lahir, d.ibu_tanggal_lahir, d.ibu_pekerjaan, d.ibu_pendidikan, d.ibu_status,
        d.penghasilan_ortu, d.alamat_ortu, d.no_hp,
        d.jenis_bantuan, d.jenis_bantuan_lainnya, d.no_kartu_bantuan,
        d.wali_nama, d.wali_pekerjaan, d.wali_pendidikan, d.wali_penghasilan, d.wali_alamat, d.wali_no_hp,
        d.catatan,
    ]);
    const registrationId = result.insertId;
    const noPendaftaran = (0, psmbStorage_1.formatRegistrationNumber)(activePeriod?.tahun_ajaran, registrationId);
    await connection_1.default.query('UPDATE psmb_registrations SET no_pendaftaran = ? WHERE id = ?', [noPendaftaran, registrationId]);
    await ensureRegistrationDocuments(registrationId, 'online');
    await connection_1.default.query(`INSERT IGNORE INTO psmb_payments (registration_id, metode_bayar, status_pembayaran)
     VALUES (?, ?, 'belum_bayar')`, [registrationId, d.metode_bayar]);
    await recordStatusLog({
        registrationId,
        kategori: 'pendaftaran',
        oldStatus: null,
        newStatus: 'pending',
        note: 'Pendaftaran online berhasil dikirim',
        changedByName: d.nama_lengkap,
    });
    res.status(201).json({
        success: true,
        message: 'Pendaftaran berhasil dikirim! Simpan Nomor Pendaftaran dan Kode Akses Anda.',
        data: {
            id: registrationId,
            no_pendaftaran: noPendaftaran,
            kode_akses: kodeAkses,
            nama_lengkap: d.nama_lengkap,
            jenjang: d.jenjang,
            status: 'pending',
        },
    });
});
// POST /api/psmb/public/status — Lacak status & data untuk cetak A4 + upload susulan
exports.checkPsmbStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const identifier = (0, validate_1.text)(body.no_pendaftaran ?? body.nik ?? body.identifier, 40);
    const tanggalLahir = optionalDate(body.tanggal_lahir);
    const kodeAkses = (0, validate_1.text)(body.kode_akses, 20);
    if (!identifier) {
        (0, validate_1.fail)(res, 400, 'Masukkan Nomor Pendaftaran atau NIK');
        return;
    }
    const lockKey = identifier.toUpperCase();
    if (isIdentifierLocked(lockKey)) {
        (0, validate_1.fail)(res, 429, 'Terlalu banyak percobaan gagal untuk nomor ini. Silakan coba lagi dalam 15 menit.');
        return;
    }
    let reg;
    let verifiedWithAccessCode = false;
    if (kodeAkses) {
        const [rows] = await connection_1.default.query(`SELECT id FROM psmb_registrations
       WHERE (UPPER(no_pendaftaran) = UPPER(?) OR nik = ?) AND UPPER(kode_akses) = UPPER(?)
       ORDER BY id DESC LIMIT 1`, [identifier, identifier, kodeAkses]);
        reg = rows[0];
        verifiedWithAccessCode = Boolean(reg);
    }
    else if (tanggalLahir) {
        // Tolak kombinasi NIK + Tanggal Lahir karena NIK Indonesia memuat tanggal lahir (digit 7-12)
        if (NIK_REGEX.test(identifier.replace(/\s/g, ''))) {
            (0, validate_1.fail)(res, 400, 'Pencarian menggunakan NIK wajib menyertakan Kode Akses. Gunakan Nomor Pendaftaran + Tanggal Lahir untuk melihat ringkasan status.');
            return;
        }
        const [rows] = await connection_1.default.query(`SELECT id FROM psmb_registrations
       WHERE UPPER(no_pendaftaran) = UPPER(?) AND tanggal_lahir = ?
       ORDER BY id DESC LIMIT 1`, [identifier, tanggalLahir]);
        reg = rows[0];
    }
    else {
        (0, validate_1.fail)(res, 400, 'Masukkan Tanggal Lahir atau Kode Akses untuk verifikasi');
        return;
    }
    if (!reg) {
        recordIdentifierFailure(lockKey);
        (0, validate_1.fail)(res, 404, 'Data pendaftaran tidak ditemukan. Periksa kembali Nomor Pendaftaran dan kredensial verifikasi Anda.');
        return;
    }
    clearIdentifierFailure(lockKey);
    const detail = await loadFullRegistrationDetail(Number(reg.id));
    if (!detail) {
        (0, validate_1.fail)(res, 404, 'Data pendaftaran tidak ditemukan.');
        return;
    }
    // Jika diverifikasi dengan Kode Akses: kembalikan detail penuh (kecuali tidak membocorkan ulang bila tidak perlu; pemanggil sudah memegang kode_akses)
    if (verifiedWithAccessCode) {
        res.json({ success: true, data: detail });
        return;
    }
    // Jika hanya Nomor Pendaftaran + Tanggal Lahir (tanpa Kode Akses):
    // kembalikan RINGKASAN STATUS SAJA — tanpa kode_akses, tanpa NIK/alamat/kontak/data ortu, dan tanpa URL file privat.
    const d = detail;
    const docs = (detail.documents || []);
    const pay = detail.payment;
    res.json({
        success: true,
        data: {
            limited_view: true,
            id: d.id,
            no_pendaftaran: d.no_pendaftaran,
            nama_lengkap: maskPersonName(String(d.nama_lengkap || '')),
            jenjang: d.jenjang,
            masuk_kelas: d.masuk_kelas,
            program_pendidikan: d.program_pendidikan,
            tahun_ajaran: d.tahun_ajaran,
            nama_gelombang: d.nama_gelombang,
            biaya_pendaftaran: d.biaya_pendaftaran,
            status: d.status,
            tanggal_diterima: d.tanggal_diterima,
            catatan_panitia: d.catatan_panitia,
            created_at: d.created_at,
            documents: docs.map((doc) => ({
                id: doc.id,
                doc_type: doc.doc_type,
                status_digital: doc.status_digital,
                status_fisik: doc.status_fisik,
                catatan: doc.catatan,
            })),
            payment: pay
                ? {
                    metode_bayar: pay.metode_bayar,
                    status_pembayaran: pay.status_pembayaran,
                    no_kwitansi: pay.no_kwitansi,
                    catatan_verifikasi: pay.catatan_verifikasi,
                }
                : null,
            logs: detail.logs,
        },
    });
});
// POST /api/psmb/public/documents — Upload 1 berkas persyaratan (saat daftar / susulan)
exports.uploadPublicDocument = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    let file;
    try {
        file = await runSinglePrivateUpload(req, res, 'file');
    }
    catch (err) {
        (0, validate_1.fail)(res, 400, err.message || 'Gagal mengunggah berkas');
        return;
    }
    const noPendaftaran = (0, validate_1.text)(req.body?.no_pendaftaran, 40);
    const kodeAkses = (0, validate_1.text)(req.body?.kode_akses, 20);
    const docType = req.body?.doc_type;
    if (!file) {
        (0, validate_1.fail)(res, 400, 'File berkas wajib dipilih');
        return;
    }
    if (!(0, validate_1.isOneOf)(exports.DOC_TYPES, docType)) {
        (0, psmbStorage_1.removePrivateFile)(file.filename);
        (0, validate_1.fail)(res, 400, 'Jenis berkas tidak valid');
        return;
    }
    if (docType === 'formulir') {
        (0, psmbStorage_1.removePrivateFile)(file.filename);
        (0, validate_1.fail)(res, 409, 'Berkas formulir dikelola otomatis oleh sistem dan tidak dapat ditimpa');
        return;
    }
    const verifiedFile = validateAndNormalizePrivateUpload(file);
    if (!verifiedFile) {
        (0, validate_1.fail)(res, 400, 'Isi file tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
        return;
    }
    const reg = await findRegistrationByCredentials(noPendaftaran, kodeAkses);
    if (!reg) {
        (0, psmbStorage_1.removePrivateFile)(verifiedFile.filename);
        (0, validate_1.fail)(res, 403, 'Nomor Pendaftaran atau Kode Akses tidak valid');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT id, file_path, status_digital FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1', [reg.id, docType]);
    if (existingRows[0]?.status_digital === 'valid') {
        (0, psmbStorage_1.removePrivateFile)(verifiedFile.filename);
        (0, validate_1.fail)(res, 409, 'Berkas ini sudah diverifikasi valid oleh panitia dan tidak dapat diubah lagi');
        return;
    }
    if (existingRows[0]?.file_path) {
        (0, psmbStorage_1.removePrivateFile)(existingRows[0].file_path);
    }
    await connection_1.default.query(`INSERT INTO psmb_documents (registration_id, doc_type, file_path, original_name, mime_type, file_size, status_digital, catatan)
     VALUES (?, ?, ?, ?, ?, ?, 'terunggah', NULL)
     ON DUPLICATE KEY UPDATE
       file_path = VALUES(file_path),
       original_name = VALUES(original_name),
       mime_type = VALUES(mime_type),
       file_size = VALUES(file_size),
       status_digital = 'terunggah',
       catatan = NULL`, [reg.id, docType, verifiedFile.filename, file.originalname.slice(0, 250), verifiedFile.mime, file.size]);
    const [updatedRows] = await connection_1.default.query('SELECT * FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1', [reg.id, docType]);
    const doc = updatedRows[0];
    await recordStatusLog({
        registrationId: Number(reg.id),
        kategori: 'berkas',
        oldStatus: null,
        newStatus: `${docType}:terunggah`,
        note: `Berkas ${docType} diunggah oleh pendaftar`,
        changedByName: String(reg.nama_lengkap),
    });
    res.json({
        success: true,
        message: 'Berkas berhasil diunggah',
        data: {
            ...doc,
            file_url: `/api/psmb/files/doc/${doc.id}`,
        },
    });
});
// POST /api/psmb/public/payment — Upload / perbarui bukti transfer atau pilih tunai
exports.submitPublicPayment = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    let file;
    try {
        file = await runSinglePrivateUpload(req, res, 'file');
    }
    catch (err) {
        (0, validate_1.fail)(res, 400, err.message || 'Gagal mengunggah bukti transfer');
        return;
    }
    const noPendaftaran = (0, validate_1.text)(req.body?.no_pendaftaran, 40);
    const kodeAkses = (0, validate_1.text)(req.body?.kode_akses, 20);
    const metodeBayar = (0, validate_1.isOneOf)(PAYMENT_METHODS, req.body?.metode_bayar) ? req.body.metode_bayar : 'transfer';
    let verifiedFile = null;
    if (file) {
        verifiedFile = validateAndNormalizePrivateUpload(file);
        if (!verifiedFile) {
            (0, validate_1.fail)(res, 400, 'Isi file bukti transfer tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
            return;
        }
    }
    const reg = await findRegistrationByCredentials(noPendaftaran, kodeAkses);
    if (!reg) {
        if (verifiedFile)
            (0, psmbStorage_1.removePrivateFile)(verifiedFile.filename);
        (0, validate_1.fail)(res, 403, 'Nomor Pendaftaran atau Kode Akses tidak valid');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1', [reg.id]);
    const existing = existingRows[0];
    if (existing?.status_pembayaran === 'lunas' || existing?.status_pembayaran === 'menunggu_verifikasi') {
        if (verifiedFile)
            (0, psmbStorage_1.removePrivateFile)(verifiedFile.filename);
        (0, validate_1.fail)(res, 409, existing.status_pembayaran === 'lunas'
            ? 'Pembayaran sudah diverifikasi lunas dan tidak dapat diubah'
            : 'Bukti pembayaran sedang menunggu verifikasi panitia dan tidak dapat ditimpa');
        return;
    }
    if (metodeBayar === 'transfer' && !verifiedFile && !existing?.bukti_file_path) {
        (0, validate_1.fail)(res, 400, 'Mohon unggah foto atau PDF bukti transfer');
        return;
    }
    const bankPengirim = (0, validate_1.text)(req.body?.bank_pengirim, 100) || null;
    const namaPengirim = (0, validate_1.text)(req.body?.nama_pengirim, 150) || null;
    const nominalTransfer = optionalPositiveInt(req.body?.nominal_transfer, 100000000);
    const tanggalTransfer = parseOptionalDateTime(req.body?.tanggal_transfer);
    if (metodeBayar === 'transfer' && (nominalTransfer === null || nominalTransfer <= 0)) {
        if (verifiedFile)
            (0, psmbStorage_1.removePrivateFile)(verifiedFile.filename);
        (0, validate_1.fail)(res, 400, 'Nominal transfer wajib berupa angka bulat lebih dari 0');
        return;
    }
    if (verifiedFile && existing?.bukti_file_path) {
        (0, psmbStorage_1.removePrivateFile)(existing.bukti_file_path);
    }
    const nextStatus = metodeBayar === 'transfer' ? 'menunggu_verifikasi' : 'belum_bayar';
    const storedFile = verifiedFile ? verifiedFile.filename : existing?.bukti_file_path ?? null;
    const storedOrig = file ? file.originalname.slice(0, 250) : existing?.bukti_original_name ?? null;
    const storedMime = verifiedFile ? verifiedFile.mime : existing?.bukti_mime_type ?? null;
    const storedSize = file ? file.size : existing?.bukti_file_size ?? null;
    await connection_1.default.query(`INSERT INTO psmb_payments (
       registration_id, metode_bayar, bank_pengirim, nama_pengirim, nominal_transfer, tanggal_transfer,
       bukti_file_path, bukti_original_name, bukti_mime_type, bukti_file_size,
       status_pembayaran, catatan_verifikasi
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
     ON DUPLICATE KEY UPDATE
       metode_bayar = VALUES(metode_bayar),
       bank_pengirim = VALUES(bank_pengirim),
       nama_pengirim = VALUES(nama_pengirim),
       nominal_transfer = VALUES(nominal_transfer),
       tanggal_transfer = VALUES(tanggal_transfer),
       bukti_file_path = VALUES(bukti_file_path),
       bukti_original_name = VALUES(bukti_original_name),
       bukti_mime_type = VALUES(bukti_mime_type),
       bukti_file_size = VALUES(bukti_file_size),
       status_pembayaran = VALUES(status_pembayaran),
       catatan_verifikasi = NULL`, [
        reg.id,
        metodeBayar,
        bankPengirim,
        namaPengirim,
        nominalTransfer,
        tanggalTransfer,
        storedFile,
        storedOrig,
        storedMime,
        storedSize,
        nextStatus,
    ]);
    await recordStatusLog({
        registrationId: Number(reg.id),
        kategori: 'pembayaran',
        oldStatus: existing?.status_pembayaran ?? 'belum_bayar',
        newStatus: nextStatus,
        note: metodeBayar === 'transfer'
            ? `Bukti transfer diunggah (${bankPengirim || 'Transfer'}, Rp${nominalTransfer ?? 0})`
            : 'Memilih metode bayar tunai di sekretariat',
        changedByName: String(reg.nama_lengkap),
    });
    const [payRows] = await connection_1.default.query('SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1', [reg.id]);
    const pay = payRows[0];
    res.json({
        success: true,
        message: metodeBayar === 'transfer'
            ? 'Bukti transfer berhasil diunggah dan menunggu verifikasi panitia'
            : 'Metode pembayaran tunai di sekretariat berhasil dicatat',
        data: {
            ...pay,
            bukti_url: pay?.bukti_file_path ? `/api/psmb/files/payment/${pay.id}` : null,
        },
    });
});
// GET /api/psmb/files/:category/:id — Akses file privat (hanya superadmin, admin_psmb, atau pemilik berkas)
exports.servePrivatePsmbFile = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const category = req.params.category;
    const id = (0, validate_1.parseId)(req.params.id);
    if ((category !== 'doc' && category !== 'payment') || !id) {
        (0, validate_1.fail)(res, 400, 'Permintaan file tidak valid');
        return;
    }
    // Cek 1: Bearer JWT (verifikasi live DB untuk superadmin / admin_psmb)
    const payload = await (0, auth_1.authenticateBearerHeader)(req.headers.authorization);
    const isAuthorizedAdmin = Boolean(payload && (payload.role === 'superadmin' || payload.role === 'admin_psmb'));
    // Cek 2: Kredensial pemilik pendaftar (hanya via HTTP header X-Psmb-No & X-Psmb-Code, menolak query string)
    const noPendaftaran = (0, validate_1.text)(req.headers['x-psmb-no'], 40);
    const kodeAkses = (0, validate_1.text)(req.headers['x-psmb-code'], 20);
    let storedFilename = null;
    let mimeType = 'application/octet-stream';
    let originalName = 'file';
    let ownerRegId = 0;
    if (category === 'doc') {
        const [rows] = await connection_1.default.query('SELECT registration_id, file_path, mime_type, original_name FROM psmb_documents WHERE id = ? LIMIT 1', [id]);
        if (!rows[0] || !rows[0].file_path) {
            (0, validate_1.fail)(res, 404, 'Berkas tidak ditemukan');
            return;
        }
        ownerRegId = Number(rows[0].registration_id);
        storedFilename = String(rows[0].file_path);
        mimeType = String(rows[0].mime_type || mimeType);
        originalName = String(rows[0].original_name || originalName);
    }
    else {
        const [rows] = await connection_1.default.query('SELECT registration_id, bukti_file_path, bukti_mime_type, bukti_original_name FROM psmb_payments WHERE id = ? LIMIT 1', [id]);
        if (!rows[0] || !rows[0].bukti_file_path) {
            (0, validate_1.fail)(res, 404, 'Bukti transfer tidak ditemukan');
            return;
        }
        ownerRegId = Number(rows[0].registration_id);
        storedFilename = String(rows[0].bukti_file_path);
        mimeType = String(rows[0].bukti_mime_type || mimeType);
        originalName = String(rows[0].bukti_original_name || originalName);
    }
    if (!isAuthorizedAdmin) {
        const owner = await findRegistrationByCredentials(noPendaftaran, kodeAkses);
        if (!owner || Number(owner.id) !== ownerRegId) {
            (0, validate_1.fail)(res, 403, 'Akses file ditolak');
            return;
        }
    }
    const fullPath = (0, psmbStorage_1.resolvePrivateFile)(storedFilename);
    if (!fullPath || !fs_1.default.existsSync(fullPath)) {
        (0, validate_1.fail)(res, 404, 'File tidak tersedia di penyimpanan');
        return;
    }
    const safeMime = PSMB_ALLOWED_MAGIC_MIMES.includes(mimeType)
        ? mimeType
        : 'application/octet-stream';
    const safeFilename = (0, fileMagic_1.sanitizeDownloadFilename)(originalName, 'berkas-psmb');
    res.setHeader('Content-Type', safeMime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', 'sandbox');
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
    res.setHeader('Cache-Control', 'private, no-store');
    res.sendFile(fullPath);
});
// ============================================================================
// ── ADMIN PSMB ENDPOINTS (requirePsmbAdmin = superadmin | admin_psmb) ──
// ============================================================================
// GET /api/psmb/admin/stats
exports.getPsmbAdminStats = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const periodId = optionalPositiveInt(req.query.period_id);
    const wherePeriod = periodId ? 'WHERE r.period_id = ?' : '';
    const params = periodId ? [periodId] : [];
    const [totals] = await connection_1.default.query(`SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN r.jenis_kelamin = 'L' THEN 1 ELSE 0 END) AS putra,
       SUM(CASE WHEN r.jenis_kelamin = 'P' THEN 1 ELSE 0 END) AS putri,
       SUM(CASE WHEN r.jalur_input = 'offline' THEN 1 ELSE 0 END) AS offline_count,
       SUM(CASE WHEN r.is_mutasi = TRUE THEN 1 ELSE 0 END) AS mutasi_count
     FROM psmb_registrations r ${wherePeriod}`, params);
    const [byStatus] = await connection_1.default.query(`SELECT r.status, COUNT(*) AS total FROM psmb_registrations r ${wherePeriod} GROUP BY r.status`, params);
    const [byJenjang] = await connection_1.default.query(`SELECT r.jenjang, COUNT(*) AS total FROM psmb_registrations r ${wherePeriod} GROUP BY r.jenjang`, params);
    const [byProgram] = await connection_1.default.query(`SELECT COALESCE(r.program_pendidikan, 'terpadu') AS program, COUNT(*) AS total
     FROM psmb_registrations r ${wherePeriod} GROUP BY program`, params);
    const [bySeragam] = await connection_1.default.query(`SELECT COALESCE(r.ukuran_seragam, 'belum_pilih') AS ukuran, COUNT(*) AS total
     FROM psmb_registrations r ${wherePeriod} GROUP BY ukuran`, params);
    const [byPayment] = await connection_1.default.query(`SELECT COALESCE(p.status_pembayaran, 'belum_bayar') AS status_pembayaran,
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN p.status_pembayaran = 'lunas' THEN COALESCE(p.nominal_transfer, 0) ELSE 0 END), 0) AS nominal_lunas
     FROM psmb_registrations r
     LEFT JOIN psmb_payments p ON p.registration_id = r.id
     ${wherePeriod}
     GROUP BY status_pembayaran`, params);
    const mapRows = (rows, keyField) => rows.reduce((acc, row) => {
        acc[String(row[keyField])] = Number(row.total) || 0;
        return acc;
    }, {});
    const totalNominalLunas = byPayment.reduce((sum, r) => sum + (Number(r.nominal_lunas) || 0), 0);
    res.json({
        success: true,
        data: {
            summary: {
                total: Number(totals[0]?.total) || 0,
                putra: Number(totals[0]?.putra) || 0,
                putri: Number(totals[0]?.putri) || 0,
                offline: Number(totals[0]?.offline_count) || 0,
                mutasi: Number(totals[0]?.mutasi_count) || 0,
                total_nominal_lunas: totalNominalLunas,
            },
            by_status: mapRows(byStatus, 'status'),
            by_jenjang: mapRows(byJenjang, 'jenjang'),
            by_program: mapRows(byProgram, 'program'),
            by_seragam: mapRows(bySeragam, 'ukuran'),
            by_payment: mapRows(byPayment, 'status_pembayaran'),
        },
    });
});
// GET /api/psmb/admin/registrations (dan legacy GET /api/psmb)
exports.listPSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const conditions = [];
    const params = [];
    const q = (0, validate_1.text)(req.query.q, 100);
    if (q) {
        const like = `%${q}%`;
        conditions.push('(r.nama_lengkap LIKE ? OR r.no_pendaftaran LIKE ? OR r.nik LIKE ? OR r.asal_sekolah LIKE ? OR r.no_hp LIKE ?)');
        params.push(like, like, like, like, like);
    }
    const periodId = optionalPositiveInt(req.query.period_id);
    if (periodId) {
        conditions.push('r.period_id = ?');
        params.push(periodId);
    }
    const jenjang = normalizeJenjang(req.query.jenjang);
    if (jenjang) {
        conditions.push('r.jenjang = ?');
        params.push(jenjang);
    }
    const masukKelas = (0, validate_1.text)(req.query.masuk_kelas, 30);
    if (masukKelas) {
        conditions.push('r.masuk_kelas = ?');
        params.push(masukKelas);
    }
    if ((0, validate_1.isOneOf)(PROGRAM_LIST, req.query.program_pendidikan)) {
        conditions.push('r.program_pendidikan = ?');
        params.push(req.query.program_pendidikan);
    }
    if ((0, validate_1.isOneOf)(REGISTRATION_STATUSES, req.query.status)) {
        conditions.push('r.status = ?');
        params.push(req.query.status);
    }
    if ((0, validate_1.isOneOf)(PAYMENT_STATUSES, req.query.status_pembayaran)) {
        conditions.push("COALESCE(pay.status_pembayaran, 'belum_bayar') = ?");
        params.push(req.query.status_pembayaran);
    }
    if ((0, validate_1.isOneOf)(SERAGAM_LIST, req.query.ukuran_seragam)) {
        conditions.push('r.ukuran_seragam = ?');
        params.push(req.query.ukuran_seragam);
    }
    if (req.query.jalur_input === 'online' || req.query.jalur_input === 'offline') {
        conditions.push('r.jalur_input = ?');
        params.push(req.query.jalur_input);
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const offset = (page - 1) * limit;
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await connection_1.default.query(`SELECT COUNT(*) AS total
     FROM psmb_registrations r
     LEFT JOIN psmb_payments pay ON pay.registration_id = r.id
     ${whereClause}`, params);
    const total = Number(countRows[0]?.total) || 0;
    const [rows] = await connection_1.default.query(`SELECT
       r.*,
       r.nama_lengkap AS nama_santri,
       r.nama_ayah AS nama_wali,
       r.no_hp AS no_hp_wali,
       per.tahun_ajaran,
       per.nama_gelombang,
       COALESCE(pay.status_pembayaran, 'belum_bayar') AS status_pembayaran,
       pay.metode_bayar,
       pay.nominal_transfer,
       pay.no_kwitansi,
       (SELECT COUNT(*) FROM psmb_documents d WHERE d.registration_id = r.id AND d.status_digital IN ('terunggah', 'valid')) AS berkas_digital_count,
       (SELECT COUNT(*) FROM psmb_documents d WHERE d.registration_id = r.id AND d.status_fisik = 'ada') AS berkas_fisik_count
     FROM psmb_registrations r
     LEFT JOIN psmb_periods per ON per.id = r.period_id
     LEFT JOIN psmb_payments pay ON pay.registration_id = r.id
     ${whereClause}
     ORDER BY r.created_at DESC, r.id DESC
     LIMIT ? OFFSET ?`, [...params, limit, offset]);
    // Jangan sertakan kode_akses pendaftar di daftar admin
    const safeRows = rows.map(({ kode_akses: _omit, ...rest }) => rest);
    res.json({
        success: true,
        data: safeRows,
        meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
});
// POST /api/psmb/admin/registrations — Input pendaftar offline oleh sekretariat
exports.createOfflinePSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const parsed = validateAndExtractPayload(req.body ?? {}, true);
    if ('error' in parsed) {
        (0, validate_1.fail)(res, 400, parsed.error ?? 'Data pendaftaran offline tidak valid');
        return;
    }
    const d = parsed.data;
    const activePeriod = await getActivePeriod();
    const periodId = optionalPositiveInt(req.body?.period_id) ?? (activePeriod ? Number(activePeriod.id) : null);
    const status = (0, validate_1.isOneOf)(REGISTRATION_STATUSES, req.body?.status) ? req.body.status : 'pending';
    const tanggalDiterima = optionalDate(req.body?.tanggal_diterima);
    const catatanPanitia = (0, validate_1.text)(req.body?.catatan_panitia, 1000) || null;
    const kodeAkses = (0, psmbStorage_1.generateAccessCode)();
    const [result] = await connection_1.default.query(`INSERT INTO psmb_registrations (
       period_id, kode_akses, jalur_input,
       nama_lengkap, tempat_lahir, tanggal_lahir, jenis_kelamin,
       anak_ke, jumlah_saudara, status_anak, status_anak_lainnya, nik,
       tinggi_badan_cm, berat_badan_kg, golongan_darah, alamat, tanggal_diterima,
       jenjang, masuk_kelas, program_pendidikan, lembaga_tambahan, program_tambahan, is_mutasi,
       asal_sekolah, alamat_sekolah_asal, nisn, prestasi, ukuran_seragam,
       nama_ayah, ayah_tempat_lahir, ayah_tanggal_lahir, ayah_pekerjaan, ayah_pendidikan, ayah_status,
       nama_ibu, ibu_tempat_lahir, ibu_tanggal_lahir, ibu_pekerjaan, ibu_pendidikan, ibu_status,
       penghasilan_ortu, alamat_ortu, no_hp,
       jenis_bantuan, jenis_bantuan_lainnya, no_kartu_bantuan,
       wali_nama, wali_pekerjaan, wali_pendidikan, wali_penghasilan, wali_alamat, wali_no_hp,
       catatan, catatan_panitia, status
     ) VALUES (
       ?, ?, 'offline',
       ?, ?, ?, ?,
       ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?,
       ?, ?, ?,
       ?, ?, ?, ?, ?, ?,
       ?, ?, ?
     )`, [
        periodId, kodeAkses,
        d.nama_lengkap, d.tempat_lahir, d.tanggal_lahir, d.jenis_kelamin,
        d.anak_ke, d.jumlah_saudara, d.status_anak, d.status_anak_lainnya, d.nik,
        d.tinggi_badan_cm, d.berat_badan_kg, d.golongan_darah, d.alamat, tanggalDiterima,
        d.jenjang, d.masuk_kelas, d.program_pendidikan, d.lembaga_tambahan, d.program_tambahan, d.is_mutasi,
        d.asal_sekolah, d.alamat_sekolah_asal, d.nisn, d.prestasi, d.ukuran_seragam,
        d.nama_ayah, d.ayah_tempat_lahir, d.ayah_tanggal_lahir, d.ayah_pekerjaan, d.ayah_pendidikan, d.ayah_status,
        d.nama_ibu, d.ibu_tempat_lahir, d.ibu_tanggal_lahir, d.ibu_pekerjaan, d.ibu_pendidikan, d.ibu_status,
        d.penghasilan_ortu, d.alamat_ortu, d.no_hp,
        d.jenis_bantuan, d.jenis_bantuan_lainnya, d.no_kartu_bantuan,
        d.wali_nama, d.wali_pekerjaan, d.wali_pendidikan, d.wali_penghasilan, d.wali_alamat, d.wali_no_hp,
        d.catatan, catatanPanitia, status,
    ]);
    const registrationId = result.insertId;
    const noPendaftaran = (0, psmbStorage_1.formatRegistrationNumber)(activePeriod?.tahun_ajaran, registrationId);
    await connection_1.default.query('UPDATE psmb_registrations SET no_pendaftaran = ? WHERE id = ?', [noPendaftaran, registrationId]);
    await ensureRegistrationDocuments(registrationId, 'offline');
    // Opsional: checklist fisik langsung dari form input offline (array doc_type yang 'ada')
    if (Array.isArray(req.body?.berkas_fisik_ada)) {
        for (const dt of req.body.berkas_fisik_ada) {
            if ((0, validate_1.isOneOf)(exports.DOC_TYPES, dt)) {
                await connection_1.default.query(`UPDATE psmb_documents SET status_fisik = 'ada', verified_by = ?, verified_at = NOW()
           WHERE registration_id = ? AND doc_type = ?`, [req.user?.id ?? null, registrationId, dt]);
            }
        }
    }
    const payStatus = req.body?.status_pembayaran === 'lunas' ? 'lunas' : 'belum_bayar';
    const noKwitansi = payStatus === 'lunas' ? (0, psmbStorage_1.formatReceiptNumber)(registrationId) : null;
    await connection_1.default.query(`INSERT IGNORE INTO psmb_payments (
       registration_id, metode_bayar, nominal_transfer, status_pembayaran, no_kwitansi, verified_by, verified_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`, [
        registrationId,
        d.metode_bayar,
        optionalPositiveInt(req.body?.nominal_transfer, 100000000),
        payStatus,
        noKwitansi,
        payStatus === 'lunas' ? req.user?.id ?? null : null,
        payStatus === 'lunas' ? new Date() : null,
    ]);
    await recordStatusLog({
        registrationId,
        kategori: 'pendaftaran',
        oldStatus: null,
        newStatus: status,
        note: 'Diinput langsung (jalur offline) oleh panitia sekretariat',
        changedBy: req.user?.id ?? null,
        changedByName: req.user?.nama ?? 'Admin PSMB',
    });
    res.status(201).json({
        success: true,
        message: 'Pendaftar offline berhasil disimpan',
        data: { id: registrationId, no_pendaftaran: noPendaftaran, kode_akses: kodeAkses },
    });
});
// GET /api/psmb/admin/registrations/:id
exports.getPsmbRegistrationDetail = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID pendaftar tidak valid');
        return;
    }
    const detail = await loadFullRegistrationDetail(id);
    if (!detail) {
        (0, validate_1.fail)(res, 404, 'Data pendaftar tidak ditemukan');
        return;
    }
    res.json({ success: true, data: detail });
});
// PUT /api/psmb/admin/registrations/:id — Edit data pendaftar lengkap oleh admin
exports.updatePsmbRegistration = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID pendaftar tidak valid');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT id, status, tanggal_diterima, jalur_input FROM psmb_registrations WHERE id = ? LIMIT 1', [id]);
    const existing = existingRows[0];
    if (!existing) {
        (0, validate_1.fail)(res, 404, 'Data pendaftar tidak ditemukan');
        return;
    }
    const parsed = validateAndExtractPayload(req.body ?? {}, existing.jalur_input === 'offline');
    if ('error' in parsed) {
        (0, validate_1.fail)(res, 400, parsed.error ?? 'Data pembaruan tidak valid');
        return;
    }
    const d = parsed.data;
    const nextStatus = (0, validate_1.isOneOf)(REGISTRATION_STATUSES, req.body?.status) ? req.body.status : existing.status;
    let tanggalDiterima = optionalDate(req.body?.tanggal_diterima);
    if (nextStatus === 'diterima' && !tanggalDiterima && !existing.tanggal_diterima) {
        tanggalDiterima = new Date().toISOString().slice(0, 10);
    }
    const catatanPanitia = (0, validate_1.text)(req.body?.catatan_panitia, 1000) || null;
    await connection_1.default.query(`UPDATE psmb_registrations SET
       nama_lengkap = ?, tempat_lahir = ?, tanggal_lahir = ?, jenis_kelamin = ?,
       anak_ke = ?, jumlah_saudara = ?, status_anak = ?, status_anak_lainnya = ?, nik = ?,
       tinggi_badan_cm = ?, berat_badan_kg = ?, golongan_darah = ?, alamat = ?, tanggal_diterima = ?,
       jenjang = ?, masuk_kelas = ?, program_pendidikan = ?, lembaga_tambahan = ?, program_tambahan = ?, is_mutasi = ?,
       asal_sekolah = ?, alamat_sekolah_asal = ?, nisn = ?, prestasi = ?, ukuran_seragam = ?,
       nama_ayah = ?, ayah_tempat_lahir = ?, ayah_tanggal_lahir = ?, ayah_pekerjaan = ?, ayah_pendidikan = ?, ayah_status = ?,
       nama_ibu = ?, ibu_tempat_lahir = ?, ibu_tanggal_lahir = ?, ibu_pekerjaan = ?, ibu_pendidikan = ?, ibu_status = ?,
       penghasilan_ortu = ?, alamat_ortu = ?, no_hp = ?,
       jenis_bantuan = ?, jenis_bantuan_lainnya = ?, no_kartu_bantuan = ?,
       wali_nama = ?, wali_pekerjaan = ?, wali_pendidikan = ?, wali_penghasilan = ?, wali_alamat = ?, wali_no_hp = ?,
       catatan = ?, catatan_panitia = ?, status = ?
     WHERE id = ?`, [
        d.nama_lengkap, d.tempat_lahir, d.tanggal_lahir, d.jenis_kelamin,
        d.anak_ke, d.jumlah_saudara, d.status_anak, d.status_anak_lainnya, d.nik,
        d.tinggi_badan_cm, d.berat_badan_kg, d.golongan_darah, d.alamat, tanggalDiterima,
        d.jenjang, d.masuk_kelas, d.program_pendidikan, d.lembaga_tambahan, d.program_tambahan, d.is_mutasi,
        d.asal_sekolah, d.alamat_sekolah_asal, d.nisn, d.prestasi, d.ukuran_seragam,
        d.nama_ayah, d.ayah_tempat_lahir, d.ayah_tanggal_lahir, d.ayah_pekerjaan, d.ayah_pendidikan, d.ayah_status,
        d.nama_ibu, d.ibu_tempat_lahir, d.ibu_tanggal_lahir, d.ibu_pekerjaan, d.ibu_pendidikan, d.ibu_status,
        d.penghasilan_ortu, d.alamat_ortu, d.no_hp,
        d.jenis_bantuan, d.jenis_bantuan_lainnya, d.no_kartu_bantuan,
        d.wali_nama, d.wali_pekerjaan, d.wali_pendidikan, d.wali_penghasilan, d.wali_alamat, d.wali_no_hp,
        d.catatan, catatanPanitia, nextStatus,
        id,
    ]);
    if (existing.status !== nextStatus) {
        await recordStatusLog({
            registrationId: id,
            kategori: 'pendaftaran',
            oldStatus: String(existing.status),
            newStatus: String(nextStatus),
            note: catatanPanitia || 'Perubahan status oleh admin',
            changedBy: req.user?.id ?? null,
            changedByName: req.user?.nama ?? 'Admin PSMB',
        });
    }
    res.json({ success: true, message: 'Data pendaftar berhasil diperbarui' });
});
// PATCH /api/psmb/admin/registrations/:id/status (dan legacy PUT /api/psmb/:id/status)
exports.updatePSMBStatus = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    const status = req.body?.status;
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    if (!(0, validate_1.isOneOf)(REGISTRATION_STATUSES, status)) {
        (0, validate_1.fail)(res, 400, 'Status pendaftaran tidak valid');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT status, tanggal_diterima FROM psmb_registrations WHERE id = ? LIMIT 1', [id]);
    if (!existingRows[0]) {
        (0, validate_1.fail)(res, 404, 'Data pendaftaran tidak ditemukan');
        return;
    }
    const providedDate = optionalDate(req.body?.tanggal_diterima);
    const nextDate = providedDate ??
        (status === 'diterima' && !existingRows[0].tanggal_diterima
            ? new Date().toISOString().slice(0, 10)
            : existingRows[0].tanggal_diterima);
    const catatanPanitia = req.body?.catatan_panitia !== undefined ? (0, validate_1.text)(req.body.catatan_panitia, 1000) || null : undefined;
    if (catatanPanitia !== undefined) {
        await connection_1.default.query('UPDATE psmb_registrations SET status = ?, tanggal_diterima = ?, catatan_panitia = ? WHERE id = ?', [status, nextDate, catatanPanitia, id]);
    }
    else {
        await connection_1.default.query('UPDATE psmb_registrations SET status = ?, tanggal_diterima = ? WHERE id = ?', [
            status,
            nextDate,
            id,
        ]);
    }
    await recordStatusLog({
        registrationId: id,
        kategori: 'pendaftaran',
        oldStatus: String(existingRows[0].status),
        newStatus: status,
        note: catatanPanitia ?? (0, validate_1.text)(req.body?.note, 500) ?? null,
        changedBy: req.user?.id ?? null,
        changedByName: req.user?.nama ?? 'Admin PSMB',
    });
    res.json({ success: true, message: `Status pendaftaran berhasil diubah menjadi "${status}"` });
});
// PATCH /api/psmb/admin/documents/:docId — Verifikasi berkas digital & checklist fisik (Ada/Tidak Ada)
exports.verifyPsmbDocument = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const docId = (0, validate_1.parseId)(req.params.docId);
    if (!docId) {
        (0, validate_1.fail)(res, 400, 'ID berkas tidak valid');
        return;
    }
    const [rows] = await connection_1.default.query('SELECT * FROM psmb_documents WHERE id = ? LIMIT 1', [docId]);
    const doc = rows[0];
    if (!doc) {
        (0, validate_1.fail)(res, 404, 'Berkas tidak ditemukan');
        return;
    }
    const statusDigital = (0, validate_1.isOneOf)(DOC_DIGITAL_STATUSES, req.body?.status_digital)
        ? req.body.status_digital
        : doc.status_digital;
    const statusFisik = (0, validate_1.isOneOf)(DOC_FISIK_STATUSES, req.body?.status_fisik) ? req.body.status_fisik : doc.status_fisik;
    const catatan = req.body?.catatan !== undefined ? (0, validate_1.text)(req.body.catatan, 500) || null : doc.catatan;
    await connection_1.default.query(`UPDATE psmb_documents
     SET status_digital = ?, status_fisik = ?, catatan = ?, verified_by = ?, verified_at = NOW()
     WHERE id = ?`, [statusDigital, statusFisik, catatan, req.user?.id ?? null, docId]);
    await recordStatusLog({
        registrationId: Number(doc.registration_id),
        kategori: 'berkas',
        oldStatus: `${doc.doc_type}:${doc.status_digital}/${doc.status_fisik}`,
        newStatus: `${doc.doc_type}:${statusDigital}/${statusFisik}`,
        note: catatan,
        changedBy: req.user?.id ?? null,
        changedByName: req.user?.nama ?? 'Admin PSMB',
    });
    res.json({ success: true, message: 'Status berkas berhasil diperbarui' });
});
// POST /api/psmb/admin/registrations/:id/documents — Admin unggah berkas untuk pendaftar offline
exports.adminUploadDocument = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    let file;
    try {
        file = await runSinglePrivateUpload(req, res, 'file');
    }
    catch (err) {
        (0, validate_1.fail)(res, 400, err.message || 'Gagal mengunggah berkas');
        return;
    }
    const docType = req.body?.doc_type;
    if (!id || !file || !(0, validate_1.isOneOf)(exports.DOC_TYPES, docType)) {
        if (file)
            (0, psmbStorage_1.removePrivateFile)(file.filename);
        (0, validate_1.fail)(res, 400, 'ID pendaftar, jenis berkas, dan file wajib diisi');
        return;
    }
    const verifiedFile = validateAndNormalizePrivateUpload(file);
    if (!verifiedFile) {
        (0, validate_1.fail)(res, 400, 'Isi file tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT file_path FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1', [id, docType]);
    if (existingRows[0]?.file_path) {
        (0, psmbStorage_1.removePrivateFile)(existingRows[0].file_path);
    }
    await connection_1.default.query(`INSERT INTO psmb_documents (
       registration_id, doc_type, file_path, original_name, mime_type, file_size,
       status_digital, status_fisik, verified_by, verified_at
     ) VALUES (?, ?, ?, ?, ?, ?, 'valid', 'ada', ?, NOW())
     ON DUPLICATE KEY UPDATE
       file_path = VALUES(file_path),
       original_name = VALUES(original_name),
       mime_type = VALUES(mime_type),
       file_size = VALUES(file_size),
       status_digital = 'valid',
       status_fisik = 'ada',
       verified_by = VALUES(verified_by),
       verified_at = NOW()`, [id, docType, verifiedFile.filename, file.originalname.slice(0, 250), verifiedFile.mime, file.size, req.user?.id ?? null]);
    res.json({ success: true, message: 'Berkas berhasil diunggah dan ditandai valid' });
});
// PATCH /api/psmb/admin/payments/:registrationId — Verifikasi bukti transfer atau catat lunas tunai
exports.verifyPsmbPayment = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const registrationId = (0, validate_1.parseId)(req.params.registrationId);
    if (!registrationId) {
        (0, validate_1.fail)(res, 400, 'ID pendaftar tidak valid');
        return;
    }
    const statusPembayaran = req.body?.status_pembayaran;
    if (!(0, validate_1.isOneOf)(PAYMENT_STATUSES, statusPembayaran)) {
        (0, validate_1.fail)(res, 400, 'Status pembayaran tidak valid');
        return;
    }
    const [existingRows] = await connection_1.default.query('SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1', [registrationId]);
    const existing = existingRows[0];
    const metodeBayar = (0, validate_1.isOneOf)(PAYMENT_METHODS, req.body?.metode_bayar)
        ? req.body.metode_bayar
        : existing?.metode_bayar ?? 'transfer';
    const nominal = req.body?.nominal_transfer !== undefined
        ? optionalPositiveInt(req.body.nominal_transfer, 100000000)
        : existing?.nominal_transfer ?? null;
    const catatan = (0, validate_1.text)(req.body?.catatan_verifikasi, 500) || null;
    const noKwitansi = statusPembayaran === 'lunas' ? existing?.no_kwitansi || (0, psmbStorage_1.formatReceiptNumber)(registrationId) : existing?.no_kwitansi ?? null;
    await connection_1.default.query(`INSERT INTO psmb_payments (
       registration_id, metode_bayar, nominal_transfer, status_pembayaran, no_kwitansi,
       catatan_verifikasi, verified_by, verified_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       metode_bayar = VALUES(metode_bayar),
       nominal_transfer = VALUES(nominal_transfer),
       status_pembayaran = VALUES(status_pembayaran),
       no_kwitansi = VALUES(no_kwitansi),
       catatan_verifikasi = VALUES(catatan_verifikasi),
       verified_by = VALUES(verified_by),
       verified_at = NOW()`, [registrationId, metodeBayar, nominal, statusPembayaran, noKwitansi, catatan, req.user?.id ?? null]);
    await recordStatusLog({
        registrationId,
        kategori: 'pembayaran',
        oldStatus: existing?.status_pembayaran ?? 'belum_bayar',
        newStatus: statusPembayaran,
        note: catatan || (statusPembayaran === 'lunas' ? `Pembayaran terverifikasi lunas (${noKwitansi})` : null),
        changedBy: req.user?.id ?? null,
        changedByName: req.user?.nama ?? 'Admin PSMB',
    });
    res.json({
        success: true,
        message: `Status pembayaran diperbarui menjadi "${statusPembayaran}"`,
        data: { status_pembayaran: statusPembayaran, no_kwitansi: noKwitansi },
    });
});
// GET /api/psmb/admin/export — Export CSV (Excel-ready UTF-8 BOM) atau JSON (?format=json)
exports.exportPsmbRegistrations = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const conditions = [];
    const params = [];
    const periodId = optionalPositiveInt(req.query.period_id);
    if (periodId) {
        conditions.push('r.period_id = ?');
        params.push(periodId);
    }
    const jenjang = normalizeJenjang(req.query.jenjang);
    if (jenjang) {
        conditions.push('r.jenjang = ?');
        params.push(jenjang);
    }
    if ((0, validate_1.isOneOf)(REGISTRATION_STATUSES, req.query.status)) {
        conditions.push('r.status = ?');
        params.push(req.query.status);
    }
    if ((0, validate_1.isOneOf)(PAYMENT_STATUSES, req.query.status_pembayaran)) {
        conditions.push("COALESCE(pay.status_pembayaran, 'belum_bayar') = ?");
        params.push(req.query.status_pembayaran);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await connection_1.default.query(`SELECT
       r.*,
       per.tahun_ajaran,
       per.nama_gelombang,
       COALESCE(pay.status_pembayaran, 'belum_bayar') AS status_pembayaran,
       pay.metode_bayar,
       pay.nominal_transfer,
       pay.no_kwitansi,
       (SELECT GROUP_CONCAT(CONCAT(d.doc_type, ':', d.status_fisik) ORDER BY d.id SEPARATOR '; ')
        FROM psmb_documents d WHERE d.registration_id = r.id) AS ringkasan_berkas_fisik
     FROM psmb_registrations r
     LEFT JOIN psmb_periods per ON per.id = r.period_id
     LEFT JOIN psmb_payments pay ON pay.registration_id = r.id
     ${whereClause}
     ORDER BY r.created_at DESC, r.id DESC`, params);
    if (req.query.format === 'json') {
        const safeRows = rows.map(({ kode_akses: _omit, ...rest }) => rest);
        res.json({ success: true, data: safeRows });
        return;
    }
    const headers = [
        'No Pendaftaran', 'Tahun Ajaran', 'Gelombang', 'Jalur', 'Status Pendaftaran', 'Tanggal Diterima',
        'Nama Lengkap', 'JK', 'Tempat Lahir', 'Tanggal Lahir', 'Anak Ke', 'Jml Saudara', 'Status Anak', 'NIK',
        'Tinggi (cm)', 'Berat (kg)', 'Gol Darah', 'Alamat Rumah',
        'Jenjang', 'Masuk Kelas', 'Program', 'Lembaga Tambahan', 'Mutasi',
        'Asal Sekolah', 'Alamat Sekolah Asal', 'NISN', 'Prestasi', 'Ukuran Seragam',
        'Nama Ayah', 'Pekerjaan Ayah', 'Pendidikan Ayah', 'Status Ayah',
        'Nama Ibu', 'Pekerjaan Ibu', 'Pendidikan Ibu', 'Status Ibu',
        'Penghasilan Ortu', 'Alamat Ortu', 'No HP Ortu', 'Bantuan', 'No Kartu Bantuan',
        'Nama Wali', 'No HP Wali',
        'Status Pembayaran', 'Metode Bayar', 'Nominal Transfer', 'No Kwitansi',
        'Berkas Fisik', 'Tanggal Daftar',
    ];
    // Netralkan CSV/Spreadsheet Formula Injection (awalan =, +, -, @, tab, CR)
    const FORMULA_PREFIX = /^[\s]*[=+\-@\t\r]/;
    const csvCell = (val) => {
        if (val === null || val === undefined)
            return '';
        let str = val instanceof Date ? val.toISOString().slice(0, 10) : String(val);
        if (FORMULA_PREFIX.test(str)) {
            str = `'${str}`;
        }
        return `"${str.replace(/"/g, '""')}"`;
    };
    const lines = [
        headers.map(csvCell).join(','),
        ...rows.map((r) => [
            r.no_pendaftaran, r.tahun_ajaran, r.nama_gelombang, r.jalur_input, r.status, r.tanggal_diterima,
            r.nama_lengkap, r.jenis_kelamin, r.tempat_lahir, r.tanggal_lahir, r.anak_ke, r.jumlah_saudara, r.status_anak, r.nik,
            r.tinggi_badan_cm, r.berat_badan_kg, r.golongan_darah, r.alamat,
            r.jenjang, r.masuk_kelas, r.program_pendidikan, r.lembaga_tambahan, r.is_mutasi ? 'Ya' : 'Tidak',
            r.asal_sekolah, r.alamat_sekolah_asal, r.nisn, r.prestasi, r.ukuran_seragam,
            r.nama_ayah, r.ayah_pekerjaan, r.ayah_pendidikan, r.ayah_status,
            r.nama_ibu, r.ibu_pekerjaan, r.ibu_pendidikan, r.ibu_status,
            r.penghasilan_ortu, r.alamat_ortu, r.no_hp, r.jenis_bantuan, r.no_kartu_bantuan,
            r.wali_nama, r.wali_no_hp,
            r.status_pembayaran, r.metode_bayar, r.nominal_transfer, r.no_kwitansi,
            r.ringkasan_berkas_fisik, r.created_at,
        ]
            .map(csvCell)
            .join(',')),
    ];
    const filename = `rekap-psmb-alfatich-${new Date().toISOString().slice(0, 10)}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(`\uFEFF${lines.join('\r\n')}`);
});
// DELETE /api/psmb/admin/registrations/:id (dan legacy DELETE /api/psmb/:id — superadmin only)
exports.deletePSMB = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID tidak valid');
        return;
    }
    // Ambil seluruh file privat terkait sebelum hapus baris DB
    const [docs] = await connection_1.default.query('SELECT file_path FROM psmb_documents WHERE registration_id = ? AND file_path IS NOT NULL', [id]);
    const [pays] = await connection_1.default.query('SELECT bukti_file_path FROM psmb_payments WHERE registration_id = ? AND bukti_file_path IS NOT NULL', [id]);
    const [result] = await connection_1.default.query('DELETE FROM psmb_registrations WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Data pendaftaran tidak ditemukan');
        return;
    }
    for (const d of docs)
        (0, psmbStorage_1.removePrivateFile)(d.file_path);
    for (const p of pays)
        (0, psmbStorage_1.removePrivateFile)(p.bukti_file_path);
    res.json({ success: true, message: 'Data pendaftaran beserta berkasnya berhasil dihapus' });
});
//# sourceMappingURL=psmb.js.map