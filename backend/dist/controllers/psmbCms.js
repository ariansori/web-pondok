"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFaq = exports.updateFaq = exports.createFaq = exports.listFaqs = exports.deleteFee = exports.updateFee = exports.createFee = exports.listFees = exports.uploadPsmbCmsMedia = exports.updatePsmbCms = exports.getPsmbCms = exports.deletePeriod = exports.updatePeriod = exports.createPeriod = exports.listPeriods = exports.getPsmbPublicConfig = void 0;
const crypto_1 = __importDefault(require("crypto"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
const connection_1 = __importDefault(require("../db/connection"));
const errorHandler_1 = require("../middleware/errorHandler");
const validate_1 = require("../lib/validate");
const fileMagic_1 = require("../lib/fileMagic");
const CMS_ALLOWED_MAGIC_MIMES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
];
function isSafeCmsAssetUrl(raw) {
    const val = raw.trim();
    if (!val)
        return true;
    if (val.startsWith('//'))
        return false;
    if (val.startsWith('/uploads/') || val.startsWith('/images/'))
        return true;
    try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    }
    catch {
        return false;
    }
}
const JENJANG_LIST = ['RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ'];
const FEE_PROGRAMS = ['reguler', 'terpadu', 'mukim_pesantren', 'semua'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const WIB_DATE_FMT = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});
/** Konversi nilai DATE dari MySQL (Date object / ISO string / YYYY-MM-DD) menjadi string YYYY-MM-DD WIB. */
function toYmdWib(value) {
    if (!value)
        return '';
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (DATE_REGEX.test(trimmed))
            return trimmed;
        const d = new Date(trimmed);
        return Number.isNaN(d.getTime()) ? '' : WIB_DATE_FMT.format(d);
    }
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? '' : WIB_DATE_FMT.format(value);
    }
    return '';
}
function normalizePeriodRow(row) {
    return {
        ...row,
        tanggal_buka: toYmdWib(row.tanggal_buka),
        tanggal_tutup: toYmdWib(row.tanggal_tutup),
        biaya_pendaftaran_default: row.biaya_pendaftaran,
    };
}
// ── Public Upload Storage untuk Media CMS PSMB (Brosur, Pamflet Lembaga, Foto Hero) ──
const PUBLIC_UPLOADS_ROOT = process.env.UPLOAD_DIR
    ? path_1.default.resolve(process.env.UPLOAD_DIR)
    : path_1.default.resolve(__dirname, '../../uploads');
const PSMB_PUBLIC_MEDIA_DIR = path_1.default.join(PUBLIC_UPLOADS_ROOT, 'psmb');
const CMS_ALLOWED_MIMES = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'application/pdf': '.pdf',
};
const cmsUploadStorage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        if (!fs_1.default.existsSync(PSMB_PUBLIC_MEDIA_DIR)) {
            fs_1.default.mkdirSync(PSMB_PUBLIC_MEDIA_DIR, { recursive: true });
        }
        cb(null, PSMB_PUBLIC_MEDIA_DIR);
    },
    filename: (_req, file, cb) => {
        const ext = CMS_ALLOWED_MIMES[file.mimetype] || '.bin';
        cb(null, `${Date.now()}-${crypto_1.default.randomUUID()}${ext}`);
    },
});
const cmsUpload = (0, multer_1.default)({
    storage: cmsUploadStorage,
    fileFilter: (_req, file, cb) => {
        if (Object.prototype.hasOwnProperty.call(CMS_ALLOWED_MIMES, file.mimetype)) {
            cb(null, true);
        }
        else {
            cb(new Error('Format media CMS harus berupa JPG, PNG, WEBP, atau PDF'));
        }
    },
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
    },
});
const JSON_CMS_KEYS = new Set(['timeline', 'lembaga_items', 'persyaratan_items']);
function parseCmsRows(rows) {
    return rows.reduce((acc, row) => {
        const key = String(row.key_name);
        const rawVal = row.value ?? '';
        if (typeof rawVal === 'string' && JSON_CMS_KEYS.has(key) && rawVal.trim()) {
            try {
                acc[key] = JSON.parse(rawVal);
                return acc;
            }
            catch {
                // Fallback ke string mentah bila bukan JSON valid
            }
        }
        acc[key] = rawVal;
        return acc;
    }, {});
}
function toSlug(input) {
    return input
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 110);
}
function optionalInt(value) {
    if (value === null || value === undefined || value === '')
        return null;
    const num = Number(value);
    return Number.isInteger(num) && num >= 0 ? num : null;
}
// ── Public Config (dikonsumsi Portal PSMB & Web Profile) ──
// GET /api/psmb/public/config
exports.getPsmbPublicConfig = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rawPeriodRows] = await connection_1.default.query(`SELECT * FROM psmb_periods ORDER BY is_active DESC, tanggal_buka DESC, id DESC`);
    const periodRows = rawPeriodRows.map(normalizePeriodRow);
    const activePeriod = periodRows.find((p) => Boolean(p.is_active)) || periodRows[0] || null;
    const [settingRows] = await connection_1.default.query(`SELECT key_name, value FROM psmb_cms_settings`);
    const settings = parseCmsRows(settingRows);
    const [feeRows] = await connection_1.default.query(`SELECT * FROM psmb_fee_items
     WHERE period_id IS NULL ${activePeriod ? 'OR period_id = ?' : ''}
     ORDER BY jenjang ASC, sort_order ASC, id ASC`, activePeriod ? [activePeriod.id] : []);
    const [faqRows] = await connection_1.default.query(`SELECT id, question, answer, sort_order FROM psmb_faqs
     WHERE aktif = TRUE ORDER BY sort_order ASC, id ASC`);
    let registeredByJenjang = {};
    if (activePeriod) {
        const [countRows] = await connection_1.default.query(`SELECT jenjang, COUNT(*) AS total
       FROM psmb_registrations
       WHERE period_id = ? AND status NOT IN ('ditolak', 'mengundurkan_diri')
       GROUP BY jenjang`, [activePeriod.id]);
        registeredByJenjang = countRows.reduce((acc, r) => {
            acc[String(r.jenjang)] = Number(r.total) || 0;
            return acc;
        }, {});
    }
    const todayWib = WIB_DATE_FMT.format(new Date());
    const isRegistrationOpen = Boolean(activePeriod &&
        Boolean(activePeriod.is_active) &&
        activePeriod.tanggal_buka &&
        activePeriod.tanggal_tutup &&
        todayWib >= activePeriod.tanggal_buka &&
        todayWib <= activePeriod.tanggal_tutup);
    res.json({
        success: true,
        data: {
            is_open: isRegistrationOpen,
            active_period: activePeriod,
            periods: periodRows,
            settings,
            cms: settings,
            fees: feeRows,
            faqs: faqRows,
            registered_counts: registeredByJenjang,
        },
    });
});
// ── Admin: Gelombang & Tahun Ajaran (psmb_periods) ──
// GET /api/psmb/admin/periods
exports.listPeriods = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query(`SELECT p.*,
       (SELECT COUNT(*) FROM psmb_registrations r WHERE r.period_id = p.id) AS total_pendaftar
     FROM psmb_periods p
     ORDER BY p.is_active DESC, p.tanggal_buka DESC, p.id DESC`);
    res.json({ success: true, data: rows.map(normalizePeriodRow) });
});
// POST /api/psmb/admin/periods
exports.createPeriod = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const tahunAjaran = (0, validate_1.text)(body.tahun_ajaran, 20);
    const namaGelombang = (0, validate_1.text)(body.nama_gelombang, 100);
    const tanggalBuka = (0, validate_1.text)(body.tanggal_buka, 10);
    const tanggalTutup = (0, validate_1.text)(body.tanggal_tutup, 10);
    if (!tahunAjaran || !namaGelombang || !DATE_REGEX.test(tanggalBuka) || !DATE_REGEX.test(tanggalTutup)) {
        (0, validate_1.fail)(res, 400, 'Tahun ajaran, nama gelombang, tanggal buka, dan tanggal tutup (YYYY-MM-DD) wajib diisi');
        return;
    }
    const slug = (0, validate_1.text)(body.slug, 120) || toSlug(`${tahunAjaran}-${namaGelombang}-${Date.now().toString().slice(-4)}`);
    const isActive = Boolean(body.is_active);
    const biayaPendaftaran = optionalInt(body.biaya_pendaftaran ?? body.biaya_pendaftaran_default) ?? 0;
    if (isActive) {
        await connection_1.default.query('UPDATE psmb_periods SET is_active = FALSE');
    }
    try {
        const [result] = await connection_1.default.query(`INSERT INTO psmb_periods
         (tahun_ajaran, nama_gelombang, slug, tanggal_buka, tanggal_tutup, is_active,
          biaya_pendaftaran, kuota_ra, kuota_mi, kuota_mts, kuota_ma, kuota_madin, kuota_mq, catatan_jadwal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            tahunAjaran,
            namaGelombang,
            slug,
            tanggalBuka,
            tanggalTutup,
            isActive,
            biayaPendaftaran,
            optionalInt(body.kuota_ra),
            optionalInt(body.kuota_mi),
            optionalInt(body.kuota_mts),
            optionalInt(body.kuota_ma),
            optionalInt(body.kuota_madin),
            optionalInt(body.kuota_mq),
            (0, validate_1.text)(body.catatan_jadwal, 2000) || null,
        ]);
        res.status(201).json({
            success: true,
            message: 'Gelombang PSMB berhasil ditambahkan',
            data: { id: result.insertId, slug },
        });
    }
    catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            (0, validate_1.fail)(res, 409, 'Slug gelombang sudah digunakan');
            return;
        }
        throw err;
    }
});
// PUT /api/psmb/admin/periods/:id
exports.updatePeriod = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID gelombang tidak valid');
        return;
    }
    const body = req.body ?? {};
    const tahunAjaran = (0, validate_1.text)(body.tahun_ajaran, 20);
    const namaGelombang = (0, validate_1.text)(body.nama_gelombang, 100);
    const tanggalBuka = (0, validate_1.text)(body.tanggal_buka, 10);
    const tanggalTutup = (0, validate_1.text)(body.tanggal_tutup, 10);
    if (!tahunAjaran || !namaGelombang || !DATE_REGEX.test(tanggalBuka) || !DATE_REGEX.test(tanggalTutup)) {
        (0, validate_1.fail)(res, 400, 'Tahun ajaran, nama gelombang, tanggal buka, dan tanggal tutup wajib diisi');
        return;
    }
    const isActive = Boolean(body.is_active);
    if (isActive) {
        await connection_1.default.query('UPDATE psmb_periods SET is_active = FALSE WHERE id <> ?', [id]);
    }
    const [result] = await connection_1.default.query(`UPDATE psmb_periods
     SET tahun_ajaran = ?, nama_gelombang = ?, tanggal_buka = ?, tanggal_tutup = ?,
         is_active = ?, biaya_pendaftaran = ?,
         kuota_ra = ?, kuota_mi = ?, kuota_mts = ?, kuota_ma = ?, kuota_madin = ?, kuota_mq = ?,
         catatan_jadwal = ?
     WHERE id = ?`, [
        tahunAjaran,
        namaGelombang,
        tanggalBuka,
        tanggalTutup,
        isActive,
        optionalInt(body.biaya_pendaftaran ?? body.biaya_pendaftaran_default) ?? 0,
        optionalInt(body.kuota_ra),
        optionalInt(body.kuota_mi),
        optionalInt(body.kuota_mts),
        optionalInt(body.kuota_ma),
        optionalInt(body.kuota_madin),
        optionalInt(body.kuota_mq),
        (0, validate_1.text)(body.catatan_jadwal, 2000) || null,
        id,
    ]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Gelombang PSMB tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Gelombang PSMB berhasil diperbarui' });
});
// DELETE /api/psmb/admin/periods/:id
exports.deletePeriod = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID gelombang tidak valid');
        return;
    }
    const [used] = await connection_1.default.query('SELECT COUNT(*) AS cnt FROM psmb_registrations WHERE period_id = ?', [id]);
    if (Number(used[0]?.cnt) > 0) {
        (0, validate_1.fail)(res, 400, 'Gelombang tidak dapat dihapus karena sudah memiliki data pendaftar');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM psmb_periods WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Gelombang PSMB tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Gelombang PSMB berhasil dihapus' });
});
// ── Admin: CMS Settings (psmb_cms_settings) ──
// GET /api/psmb/admin/cms
exports.getPsmbCms = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [settingsRows] = await connection_1.default.query('SELECT key_name, value FROM psmb_cms_settings');
    const settings = parseCmsRows(settingsRows);
    const [fees] = await connection_1.default.query('SELECT * FROM psmb_fee_items ORDER BY jenjang ASC, sort_order ASC, id ASC');
    const [faqs] = await connection_1.default.query('SELECT * FROM psmb_faqs ORDER BY sort_order ASC, id ASC');
    res.json({ success: true, data: { settings, cms: settings, fees, faqs } });
});
// PUT /api/psmb/admin/cms
exports.updatePsmbCms = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        (0, validate_1.fail)(res, 400, 'Data CMS tidak valid');
        return;
    }
    // Mendukung payload { cms: { ... } }, { settings: { ... } }, maupun flat { key: value }
    const updates = body.cms && typeof body.cms === 'object' && !Array.isArray(body.cms)
        ? body.cms
        : body.settings && typeof body.settings === 'object' && !Array.isArray(body.settings)
            ? body.settings
            : body;
    const URL_CMS_KEYS = new Set(['brosur_url', 'brochure_url', 'hero_image_url']);
    for (const [key, value] of Object.entries(updates)) {
        const cleanKey = (0, validate_1.text)(key, 100);
        if (!cleanKey || value === undefined)
            continue;
        // Validasi URL pada field media CMS agar menolak javascript:, data:, dan protocol-relative //
        if (URL_CMS_KEYS.has(cleanKey) && typeof value === 'string' && !isSafeCmsAssetUrl(value)) {
            (0, validate_1.fail)(res, 400, `URL pada "${cleanKey}" tidak valid (hanya http/https atau path /uploads/)`);
            return;
        }
        if (cleanKey === 'lembaga_items' && Array.isArray(value)) {
            for (const item of value) {
                if (item && typeof item === 'object') {
                    const pamflet = item.pamflet_url;
                    if (typeof pamflet === 'string' && !isSafeCmsAssetUrl(pamflet)) {
                        (0, validate_1.fail)(res, 400, 'URL pamflet lembaga tidak valid (hanya http/https atau path /uploads/)');
                        return;
                    }
                }
            }
        }
        const serialized = value === null
            ? ''
            : typeof value === 'object'
                ? JSON.stringify(value)
                : String(value);
        await connection_1.default.query('INSERT INTO psmb_cms_settings (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)', [cleanKey, serialized]);
    }
    res.json({ success: true, message: 'Pengaturan CMS PSMB berhasil disimpan' });
});
// POST /api/psmb/admin/cms/upload — Unggah media publik CMS (E-Brosur, Pamflet Lembaga, Foto Hero)
const uploadPsmbCmsMedia = (req, res) => {
    cmsUpload.single('file')(req, res, (err) => {
        if (err instanceof multer_1.default.MulterError) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                (0, validate_1.fail)(res, 400, 'Ukuran file maksimal 5MB');
                return;
            }
            (0, validate_1.fail)(res, 400, err.message);
            return;
        }
        if (err) {
            (0, validate_1.fail)(res, 400, err.message || 'Gagal mengunggah media CMS');
            return;
        }
        if (!req.file) {
            (0, validate_1.fail)(res, 400, 'Tidak ada file yang diunggah');
            return;
        }
        const detected = (0, fileMagic_1.validateUploadedFileMagic)(req.file.path, CMS_ALLOWED_MAGIC_MIMES);
        if (!detected) {
            try {
                if (fs_1.default.existsSync(req.file.path))
                    fs_1.default.unlinkSync(req.file.path);
            }
            catch {
                // ignore
            }
            (0, validate_1.fail)(res, 400, 'Isi media CMS tidak cocok dengan format JPG, PNG, WEBP, atau PDF yang valid');
            return;
        }
        let finalFilename = req.file.filename;
        const currentExt = path_1.default.extname(finalFilename).toLowerCase();
        if (currentExt !== detected.ext) {
            const renamed = `${finalFilename.slice(0, currentExt ? -currentExt.length : undefined)}${detected.ext}`;
            try {
                fs_1.default.renameSync(req.file.path, path_1.default.join(PSMB_PUBLIC_MEDIA_DIR, renamed));
                finalFilename = renamed;
            }
            catch {
                try {
                    if (fs_1.default.existsSync(req.file.path))
                        fs_1.default.unlinkSync(req.file.path);
                }
                catch {
                    // ignore
                }
                (0, validate_1.fail)(res, 500, 'Gagal memproses file media CMS');
                return;
            }
        }
        res.json({
            success: true,
            message: 'Media CMS berhasil diunggah',
            data: {
                url: `/uploads/psmb/${finalFilename}`,
                filename: finalFilename,
                mimetype: detected.mime,
                size: req.file.size,
            },
        });
    });
};
exports.uploadPsmbCmsMedia = uploadPsmbCmsMedia;
// ── Admin: Rincian Biaya (psmb_fee_items) ──
// GET /api/psmb/admin/fees
exports.listFees = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query('SELECT * FROM psmb_fee_items ORDER BY jenjang ASC, sort_order ASC, id ASC');
    res.json({ success: true, data: rows });
});
// POST /api/psmb/admin/fees
exports.createFee = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const jenjang = body.jenjang;
    const program = body.program_pendidikan ?? 'semua';
    const itemName = (0, validate_1.text)(body.item_name, 200);
    const amount = optionalInt(body.amount);
    if (!(0, validate_1.isOneOf)(JENJANG_LIST, jenjang)) {
        (0, validate_1.fail)(res, 400, 'Jenjang/lembaga biaya tidak valid');
        return;
    }
    if (!(0, validate_1.isOneOf)(FEE_PROGRAMS, program)) {
        (0, validate_1.fail)(res, 400, 'Program pendidikan tidak valid');
        return;
    }
    if (!itemName || amount === null) {
        (0, validate_1.fail)(res, 400, 'Nama komponen biaya dan nominal wajib diisi');
        return;
    }
    const [result] = await connection_1.default.query(`INSERT INTO psmb_fee_items (period_id, jenjang, program_pendidikan, item_name, amount, is_mandatory, keterangan, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [
        optionalInt(body.period_id),
        jenjang,
        program,
        itemName,
        amount,
        body.is_mandatory === undefined ? true : Boolean(body.is_mandatory),
        (0, validate_1.text)(body.keterangan, 300) || null,
        optionalInt(body.sort_order) ?? 0,
    ]);
    res.status(201).json({ success: true, message: 'Komponen biaya berhasil ditambahkan', data: { id: result.insertId } });
});
// PUT /api/psmb/admin/fees/:id
exports.updateFee = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID biaya tidak valid');
        return;
    }
    const body = req.body ?? {};
    const jenjang = body.jenjang;
    const program = body.program_pendidikan ?? 'semua';
    const itemName = (0, validate_1.text)(body.item_name, 200);
    const amount = optionalInt(body.amount);
    if (!(0, validate_1.isOneOf)(JENJANG_LIST, jenjang) || !(0, validate_1.isOneOf)(FEE_PROGRAMS, program) || !itemName || amount === null) {
        (0, validate_1.fail)(res, 400, 'Data komponen biaya tidak valid');
        return;
    }
    const [result] = await connection_1.default.query(`UPDATE psmb_fee_items
     SET period_id = ?, jenjang = ?, program_pendidikan = ?, item_name = ?, amount = ?,
         is_mandatory = ?, keterangan = ?, sort_order = ?
     WHERE id = ?`, [
        optionalInt(body.period_id),
        jenjang,
        program,
        itemName,
        amount,
        body.is_mandatory === undefined ? true : Boolean(body.is_mandatory),
        (0, validate_1.text)(body.keterangan, 300) || null,
        optionalInt(body.sort_order) ?? 0,
        id,
    ]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Komponen biaya tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Komponen biaya berhasil diperbarui' });
});
// DELETE /api/psmb/admin/fees/:id
exports.deleteFee = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID biaya tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM psmb_fee_items WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'Komponen biaya tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'Komponen biaya berhasil dihapus' });
});
// ── Admin: FAQ PSMB (psmb_faqs) ──
// GET /api/psmb/admin/faqs
exports.listFaqs = (0, errorHandler_1.asyncHandler)(async (_req, res) => {
    const [rows] = await connection_1.default.query('SELECT * FROM psmb_faqs ORDER BY sort_order ASC, id ASC');
    res.json({ success: true, data: rows });
});
// POST /api/psmb/admin/faqs
exports.createFaq = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const body = req.body ?? {};
    const question = (0, validate_1.text)(body.question ?? body.pertanyaan, 300);
    const answer = (0, validate_1.text)(body.answer ?? body.jawaban, 3000);
    if (!question || !answer) {
        (0, validate_1.fail)(res, 400, 'Pertanyaan dan jawaban FAQ wajib diisi');
        return;
    }
    const [result] = await connection_1.default.query('INSERT INTO psmb_faqs (question, answer, sort_order, aktif) VALUES (?, ?, ?, ?)', [question, answer, optionalInt(body.sort_order) ?? 0, body.aktif === undefined ? true : Boolean(body.aktif)]);
    res.status(201).json({ success: true, message: 'FAQ berhasil ditambahkan', data: { id: result.insertId } });
});
// PUT /api/psmb/admin/faqs/:id
exports.updateFaq = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID FAQ tidak valid');
        return;
    }
    const body = req.body ?? {};
    const question = (0, validate_1.text)(body.question ?? body.pertanyaan, 300);
    const answer = (0, validate_1.text)(body.answer ?? body.jawaban, 3000);
    if (!question || !answer) {
        (0, validate_1.fail)(res, 400, 'Pertanyaan dan jawaban FAQ wajib diisi');
        return;
    }
    const [result] = await connection_1.default.query('UPDATE psmb_faqs SET question = ?, answer = ?, sort_order = ?, aktif = ? WHERE id = ?', [question, answer, optionalInt(body.sort_order) ?? 0, body.aktif === undefined ? true : Boolean(body.aktif), id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'FAQ tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'FAQ berhasil diperbarui' });
});
// DELETE /api/psmb/admin/faqs/:id
exports.deleteFaq = (0, errorHandler_1.asyncHandler)(async (req, res) => {
    const id = (0, validate_1.parseId)(req.params.id);
    if (!id) {
        (0, validate_1.fail)(res, 400, 'ID FAQ tidak valid');
        return;
    }
    const [result] = await connection_1.default.query('DELETE FROM psmb_faqs WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
        (0, validate_1.fail)(res, 404, 'FAQ tidak ditemukan');
        return;
    }
    res.json({ success: true, message: 'FAQ berhasil dihapus' });
});
//# sourceMappingURL=psmbCms.js.map