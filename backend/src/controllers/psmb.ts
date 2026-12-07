import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticateBearerHeader } from '../middleware/auth';
import { text, isOneOf, fail, parseId } from '../lib/validate';
import {
  validateUploadedFileMagic,
  sanitizeDownloadFilename,
  type AllowedImageOrPdfMime,
} from '../lib/fileMagic';
import {
  PSMB_PRIVATE_DIR,
  psmbPrivateUpload,
  resolvePrivateFile,
  removePrivateFile,
  generateAccessCode,
  formatRegistrationNumber,
  formatReceiptNumber,
} from '../lib/psmbStorage';

const PSMB_ALLOWED_MAGIC_MIMES: readonly AllowedImageOrPdfMime[] = [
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
const statusLookupFailures = new Map<string, { count: number; resetAt: number }>();

function isIdentifierLocked(key: string): boolean {
  const rec = statusLookupFailures.get(key);
  if (!rec) return false;
  if (Date.now() > rec.resetAt) {
    statusLookupFailures.delete(key);
    return false;
  }
  return rec.count >= STATUS_LOCKOUT_MAX_FAILS;
}

function recordIdentifierFailure(key: string): void {
  const now = Date.now();
  const rec = statusLookupFailures.get(key);
  if (!rec || now > rec.resetAt) {
    statusLookupFailures.set(key, { count: 1, resetAt: now + STATUS_LOCKOUT_WINDOW_MS });
  } else {
    rec.count += 1;
  }
}

function clearIdentifierFailure(key: string): void {
  statusLookupFailures.delete(key);
}

function formatYmdWib(value: unknown): string {
  if (!value) return '';
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const d = new Date(trimmed);
    return Number.isNaN(d.getTime()) ? '' : WIB_DATE_FMT.format(d);
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : WIB_DATE_FMT.format(value);
  }
  return '';
}

function maskPersonName(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => (part.length <= 2 ? `${part[0] || ''}*` : `${part.slice(0, 2)}${'*'.repeat(Math.min(part.length - 2, 6))}`))
    .join(' ');
}

function validateAndNormalizePrivateUpload(file: Express.Multer.File): { filename: string; mime: AllowedImageOrPdfMime } | null {
  const detected = validateUploadedFileMagic(file.path, PSMB_ALLOWED_MAGIC_MIMES);
  if (!detected) {
    removePrivateFile(file.filename);
    return null;
  }
  let finalFilename = file.filename;
  const currentExt = path.extname(finalFilename).toLowerCase();
  if (currentExt !== detected.ext) {
    const renamed = `${finalFilename.slice(0, currentExt ? -currentExt.length : undefined)}${detected.ext}`;
    const newPath = path.join(PSMB_PRIVATE_DIR, renamed);
    try {
      fs.renameSync(file.path, newPath);
      finalFilename = renamed;
    } catch {
      removePrivateFile(file.filename);
      return null;
    }
  }
  return { filename: finalFilename, mime: detected.mime };
}

const JENJANG_LIST = ['RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ'] as const;
const LEMBAGA_TAMBAHAN_LIST = ['MADIN', 'MQ'] as const;
const GENDERS = ['L', 'P'] as const;
const STATUS_ANAK_LIST = ['anak_kandung', 'anak_angkat', 'lainnya'] as const;
const GOL_DARAH_LIST = ['A', 'B', 'AB', 'O', 'tidak_tahu'] as const;
const PROGRAM_LIST = ['reguler', 'terpadu', 'mukim_pesantren'] as const;
const SERAGAM_LIST = ['S', 'M', 'L', 'XL', 'XXL'] as const;
const ORTU_STATUS_LIST = ['masih_hidup', 'sudah_meninggal'] as const;
const PENGHASILAN_LIST = ['lt_1jt', '1jt_2jt', '2jt_4jt', 'gt_4jt'] as const;
const BANTUAN_LIST = ['tidak_ada', 'KIP', 'PKH', 'KKS', 'KPS', 'lainnya'] as const;
const REGISTRATION_STATUSES = [
  'pending',
  'verifikasi_berkas',
  'menunggu_tes',
  'diterima',
  'cadangan',
  'ditolak',
  'mengundurkan_diri',
] as const;

export const DOC_TYPES = [
  'formulir',
  'ijazah',
  'kartu_nisn',
  'kk',
  'ktp_ortu',
  'akta_kelahiran',
  'pas_foto',
  'rapor',
] as const;

const DOC_DIGITAL_STATUSES = ['belum_upload', 'terunggah', 'valid', 'revisi'] as const;
const DOC_FISIK_STATUSES = ['tidak_ada', 'ada'] as const;
const PAYMENT_METHODS = ['transfer', 'tunai'] as const;
const PAYMENT_STATUSES = ['belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak'] as const;

const PHONE_REGEX = /^(\+62|62|0)8\d{7,13}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NIK_REGEX = /^\d{16}$/;

// ── Helpers ──

function normalizeJenjang(value: unknown): (typeof JENJANG_LIST)[number] | null {
  const raw = text(value, 20).toLowerCase();
  if (!raw) return null;
  return JENJANG_LIST.find((j) => j.toLowerCase() === raw) ?? null;
}

function normalizeLembagaTambahan(value: unknown): string | null {
  let items: string[] = [];
  if (Array.isArray(value)) {
    items = value.map((v) => String(v).trim().toUpperCase());
  } else if (typeof value === 'string' && value.trim()) {
    items = value.split(',').map((v) => v.trim().toUpperCase());
  }
  const valid = Array.from(
    new Set(items.filter((v): v is (typeof LEMBAGA_TAMBAHAN_LIST)[number] => isOneOf(LEMBAGA_TAMBAHAN_LIST, v))),
  );
  return valid.length > 0 ? valid.join(',') : null;
}

function optionalPositiveInt(value: unknown, max = 100000000): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 && num <= max ? num : null;
}

function optionalDate(value: unknown): string | null {
  const str = text(value, 10);
  if (!str) return null;
  return DATE_REGEX.test(str) ? str : null;
}

function parseOptionalDateTime(value: unknown): string | null {
  const str = text(value, 30);
  if (!str) return null;
  if (DATE_REGEX.test(str)) return `${str} 00:00:00`;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 19).replace('T', ' ');
}

function runSinglePrivateUpload(req: Request, res: Response, fieldName = 'file'): Promise<Express.Multer.File | undefined> {
  return new Promise((resolve, reject) => {
    psmbPrivateUpload.single(fieldName)(req, res, (err: unknown) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(req.file);
    });
  });
}

async function getActivePeriod(): Promise<RowDataPacket | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_periods ORDER BY is_active DESC, tanggal_buka DESC, id DESC LIMIT 1',
  );
  return rows[0] ?? null;
}

async function ensureRegistrationDocuments(registrationId: number, jalurInput: 'online' | 'offline') {
  for (const docType of DOC_TYPES) {
    const statusDigital = docType === 'formulir' && jalurInput === 'online' ? 'valid' : 'belum_upload';
    const statusFisik = docType === 'formulir' && jalurInput === 'offline' ? 'ada' : 'tidak_ada';
    await pool.query(
      `INSERT IGNORE INTO psmb_documents (registration_id, doc_type, status_digital, status_fisik)
       VALUES (?, ?, ?, ?)`,
      [registrationId, docType, statusDigital, statusFisik],
    );
  }
}

async function recordStatusLog(params: {
  registrationId: number;
  kategori: 'pendaftaran' | 'pembayaran' | 'berkas';
  oldStatus?: string | null;
  newStatus: string;
  note?: string | null;
  changedBy?: number | null;
  changedByName?: string | null;
}) {
  await pool.query(
    `INSERT INTO psmb_status_logs (registration_id, kategori, old_status, new_status, note, changed_by, changed_by_name)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      params.registrationId,
      params.kategori,
      params.oldStatus ?? null,
      params.newStatus,
      params.note ?? null,
      params.changedBy ?? null,
      params.changedByName ?? null,
    ],
  );
}

async function findRegistrationByCredentials(noPendaftaran: string, kodeAkses: string): Promise<RowDataPacket | null> {
  if (!noPendaftaran || !kodeAkses) return null;
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM psmb_registrations
     WHERE UPPER(no_pendaftaran) = UPPER(?) AND UPPER(kode_akses) = UPPER(?)
     LIMIT 1`,
    [noPendaftaran.trim(), kodeAkses.trim()],
  );
  return rows[0] ?? null;
}

async function loadFullRegistrationDetail(id: number) {
  const [regRows] = await pool.query<RowDataPacket[]>(
    `SELECT r.*,
       p.tahun_ajaran, p.nama_gelombang, p.biaya_pendaftaran
     FROM psmb_registrations r
     LEFT JOIN psmb_periods p ON p.id = r.period_id
     WHERE r.id = ?
     LIMIT 1`,
    [id],
  );
  const registration = regRows[0];
  if (!registration) return null;

  await ensureRegistrationDocuments(id, registration.jalur_input === 'offline' ? 'offline' : 'online');

  const [documents] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM psmb_documents WHERE registration_id = ? ORDER BY FIELD(
       doc_type, 'formulir', 'ijazah', 'kartu_nisn', 'kk', 'ktp_ortu', 'akta_kelahiran', 'pas_foto', 'rapor'
     )`,
    [id],
  );

  const [payRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1',
    [id],
  );
  const payment = payRows[0] ?? null;

  const [logs] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_status_logs WHERE registration_id = ? ORDER BY created_at DESC, id DESC LIMIT 50',
    [id],
  );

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

function validateAndExtractPayload(body: Record<string, unknown>, isOffline = false) {
  const namaLengkap = text(body.nama_lengkap, 150);
  const noHp = text(body.no_hp ?? body.no_hp_ortu, 20).replace(/[\s-]/g, '');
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
  if (!isOneOf(GENDERS, jenisKelamin)) {
    return { error: 'Jenis kelamin tidak valid (L atau P)' };
  }

  const tanggalLahirRaw = text(body.tanggal_lahir, 10);
  if (tanggalLahirRaw && !DATE_REGEX.test(tanggalLahirRaw)) {
    return { error: 'Format tanggal lahir siswa harus YYYY-MM-DD' };
  }

  const nik = text(body.nik, 20).replace(/\s/g, '');
  if (nik && !NIK_REGEX.test(nik)) {
    return { error: 'Nomor Induk Keluarga (NIK) harus tepat 16 digit angka' };
  }

  const anakKe = optionalPositiveInt(body.anak_ke, 30);
  const jumlahSaudara = optionalPositiveInt(body.jumlah_saudara, 30);
  if (anakKe && jumlahSaudara && anakKe > jumlahSaudara) {
    return { error: 'Urutan "Anak ke" tidak boleh lebih besar dari "Jumlah saudara"' };
  }

  const statusAnak = isOneOf(STATUS_ANAK_LIST, body.status_anak) ? body.status_anak : 'anak_kandung';
  const golonganDarah = isOneOf(GOL_DARAH_LIST, body.golongan_darah) ? body.golongan_darah : 'tidak_tahu';

  const defaultProgram = jenjang === 'MADIN' || jenjang === 'MQ' ? 'mukim_pesantren' : 'terpadu';
  const programPendidikan = isOneOf(PROGRAM_LIST, body.program_pendidikan) ? body.program_pendidikan : defaultProgram;
  const lembagaTambahan = normalizeLembagaTambahan(body.lembaga_tambahan ?? body.program_tambahan);

  const ukuranSeragam = isOneOf(SERAGAM_LIST, body.ukuran_seragam) ? body.ukuran_seragam : null;
  const ayahStatus = isOneOf(ORTU_STATUS_LIST, body.ayah_status) ? body.ayah_status : 'masih_hidup';
  const ibuStatus = isOneOf(ORTU_STATUS_LIST, body.ibu_status) ? body.ibu_status : 'masih_hidup';
  const penghasilanOrtu = isOneOf(PENGHASILAN_LIST, body.penghasilan_ortu) ? body.penghasilan_ortu : null;
  const jenisBantuan = isOneOf(BANTUAN_LIST, body.jenis_bantuan) ? body.jenis_bantuan : 'tidak_ada';
  const waliPenghasilan = isOneOf(PENGHASILAN_LIST, body.wali_penghasilan) ? body.wali_penghasilan : null;

  const alamat = text(body.alamat ?? body.alamat_rumah, 1000);
  const alamatOrtu = text(body.alamat_ortu, 1000) || alamat;
  const metodeBayar = isOneOf(PAYMENT_METHODS, body.metode_bayar) ? body.metode_bayar : 'transfer';

  return {
    data: {
      jalur_input: isOffline ? ('offline' as const) : ('online' as const),
      nama_lengkap: namaLengkap,
      tempat_lahir: text(body.tempat_lahir, 100) || null,
      tanggal_lahir: tanggalLahirRaw || null,
      jenis_kelamin: jenisKelamin,
      anak_ke: anakKe,
      jumlah_saudara: jumlahSaudara,
      status_anak: statusAnak,
      status_anak_lainnya: statusAnak === 'lainnya' ? text(body.status_anak_lainnya, 100) || null : null,
      nik: nik || null,
      tinggi_badan_cm: optionalPositiveInt(body.tinggi_badan_cm, 300),
      berat_badan_kg: optionalPositiveInt(body.berat_badan_kg, 300),
      golongan_darah: golonganDarah,
      alamat: alamat || null,
      jenjang,
      masuk_kelas: text(body.masuk_kelas, 30) || null,
      program_pendidikan: programPendidikan,
      lembaga_tambahan: lembagaTambahan,
      program_tambahan: lembagaTambahan || text(body.program_tambahan, 100) || null,
      is_mutasi: Boolean(body.is_mutasi),
      asal_sekolah: text(body.asal_sekolah, 150) || null,
      alamat_sekolah_asal: text(body.alamat_sekolah_asal, 500) || null,
      nisn: text(body.nisn, 20) || null,
      prestasi: text(body.prestasi, 1000) || null,
      ukuran_seragam: ukuranSeragam,

      nama_ayah: text(body.nama_ayah ?? body.ayah_nama, 150) || null,
      ayah_tempat_lahir: text(body.ayah_tempat_lahir, 100) || null,
      ayah_tanggal_lahir: optionalDate(body.ayah_tanggal_lahir),
      ayah_pekerjaan: text(body.ayah_pekerjaan, 120) || null,
      ayah_pendidikan: text(body.ayah_pendidikan, 100) || null,
      ayah_status: ayahStatus,

      nama_ibu: text(body.nama_ibu ?? body.ibu_nama, 150) || null,
      ibu_tempat_lahir: text(body.ibu_tempat_lahir, 100) || null,
      ibu_tanggal_lahir: optionalDate(body.ibu_tanggal_lahir),
      ibu_pekerjaan: text(body.ibu_pekerjaan, 120) || null,
      ibu_pendidikan: text(body.ibu_pendidikan, 100) || null,
      ibu_status: ibuStatus,

      penghasilan_ortu: penghasilanOrtu,
      alamat_ortu: alamatOrtu || null,
      no_hp: noHp,
      jenis_bantuan: jenisBantuan,
      jenis_bantuan_lainnya: jenisBantuan === 'lainnya' ? text(body.jenis_bantuan_lainnya, 100) || null : null,
      no_kartu_bantuan: jenisBantuan !== 'tidak_ada' ? text(body.no_kartu_bantuan, 80) || null : null,

      wali_nama: text(body.wali_nama, 150) || null,
      wali_pekerjaan: text(body.wali_pekerjaan, 120) || null,
      wali_pendidikan: text(body.wali_pendidikan, 100) || null,
      wali_penghasilan: waliPenghasilan,
      wali_alamat: text(body.wali_alamat, 500) || null,
      wali_no_hp: text(body.wali_no_hp, 20).replace(/[\s-]/g, '') || null,

      catatan: text(body.catatan, 1000) || null,
      metode_bayar: metodeBayar,
    },
  };
}

// ============================================================================
// ── PUBLIK ENDPOINTS ──
// ============================================================================

// POST /api/psmb & POST /api/psmb/public/register
export const createPSMB = asyncHandler(async (req: Request, res: Response) => {
  const parsed = validateAndExtractPayload(req.body ?? {}, false);
  if ('error' in parsed) {
    fail(res, 400, parsed.error ?? 'Data pendaftaran tidak valid');
    return;
  }

  const d = parsed.data;
  const activePeriod = await getActivePeriod();
  const todayWib = WIB_DATE_FMT.format(new Date());
  const openStart = formatYmdWib(activePeriod?.tanggal_buka);
  const openEnd = formatYmdWib(activePeriod?.tanggal_tutup);
  const isPeriodOpen = Boolean(
    activePeriod &&
      Boolean(activePeriod.is_active) &&
      openStart &&
      openEnd &&
      todayWib >= openStart &&
      todayWib <= openEnd,
  );
  if (!isPeriodOpen || !activePeriod) {
    fail(res, 403, 'Pendaftaran PSMB online sedang ditutup. Silakan hubungi sekretariat untuk informasi gelombang berikutnya.');
    return;
  }
  // Pendaftaran publik selalu memakai gelombang aktif yang sedang dibuka (bukan period_id dari klien)
  const periodId = Number(activePeriod.id);

  // Anti-duplikasi NIK di gelombang yang sama (tanpa membocorkan no_pendaftaran)
  if (d.nik && periodId) {
    const [existing] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM psmb_registrations
       WHERE nik = ? AND period_id = ? AND status NOT IN ('ditolak', 'mengundurkan_diri')
       LIMIT 1`,
      [d.nik, periodId],
    );
    if (existing.length > 0) {
      fail(
        res,
        409,
        'NIK tersebut sudah terdaftar pada gelombang ini. Silakan gunakan menu Cek Status dengan Nomor Pendaftaran dan Kode Akses Anda.',
      );
      return;
    }
  }

  const kodeAkses = generateAccessCode();

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO psmb_registrations (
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
     )`,
    [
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
    ],
  );

  const registrationId = result.insertId;
  const noPendaftaran = formatRegistrationNumber(activePeriod?.tahun_ajaran, registrationId);

  await pool.query('UPDATE psmb_registrations SET no_pendaftaran = ? WHERE id = ?', [noPendaftaran, registrationId]);
  await ensureRegistrationDocuments(registrationId, 'online');
  await pool.query(
    `INSERT IGNORE INTO psmb_payments (registration_id, metode_bayar, status_pembayaran)
     VALUES (?, ?, 'belum_bayar')`,
    [registrationId, d.metode_bayar],
  );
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
export const checkPsmbStatus = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const identifier = text(body.no_pendaftaran ?? body.nik ?? body.identifier, 40);
  const tanggalLahir = optionalDate(body.tanggal_lahir);
  const kodeAkses = text(body.kode_akses, 20);

  if (!identifier) {
    fail(res, 400, 'Masukkan Nomor Pendaftaran atau NIK');
    return;
  }

  const lockKey = identifier.toUpperCase();
  if (isIdentifierLocked(lockKey)) {
    fail(res, 429, 'Terlalu banyak percobaan gagal untuk nomor ini. Silakan coba lagi dalam 15 menit.');
    return;
  }

  let reg: RowDataPacket | undefined;
  let verifiedWithAccessCode = false;

  if (kodeAkses) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM psmb_registrations
       WHERE (UPPER(no_pendaftaran) = UPPER(?) OR nik = ?) AND UPPER(kode_akses) = UPPER(?)
       ORDER BY id DESC LIMIT 1`,
      [identifier, identifier, kodeAkses],
    );
    reg = rows[0];
    verifiedWithAccessCode = Boolean(reg);
  } else if (tanggalLahir) {
    // Tolak kombinasi NIK + Tanggal Lahir karena NIK Indonesia memuat tanggal lahir (digit 7-12)
    if (NIK_REGEX.test(identifier.replace(/\s/g, ''))) {
      fail(
        res,
        400,
        'Pencarian menggunakan NIK wajib menyertakan Kode Akses. Gunakan Nomor Pendaftaran + Tanggal Lahir untuk melihat ringkasan status.',
      );
      return;
    }
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id FROM psmb_registrations
       WHERE UPPER(no_pendaftaran) = UPPER(?) AND tanggal_lahir = ?
       ORDER BY id DESC LIMIT 1`,
      [identifier, tanggalLahir],
    );
    reg = rows[0];
  } else {
    fail(res, 400, 'Masukkan Tanggal Lahir atau Kode Akses untuk verifikasi');
    return;
  }

  if (!reg) {
    recordIdentifierFailure(lockKey);
    fail(res, 404, 'Data pendaftaran tidak ditemukan. Periksa kembali Nomor Pendaftaran dan kredensial verifikasi Anda.');
    return;
  }

  clearIdentifierFailure(lockKey);
  const detail = await loadFullRegistrationDetail(Number(reg.id));
  if (!detail) {
    fail(res, 404, 'Data pendaftaran tidak ditemukan.');
    return;
  }

  // Jika diverifikasi dengan Kode Akses: kembalikan detail penuh (kecuali tidak membocorkan ulang bila tidak perlu; pemanggil sudah memegang kode_akses)
  if (verifiedWithAccessCode) {
    res.json({ success: true, data: detail });
    return;
  }

  // Jika hanya Nomor Pendaftaran + Tanggal Lahir (tanpa Kode Akses):
  // kembalikan RINGKASAN STATUS SAJA — tanpa kode_akses, tanpa NIK/alamat/kontak/data ortu, dan tanpa URL file privat.
  const d = detail as Record<string, unknown>;
  const docs = (detail.documents || []) as RowDataPacket[];
  const pay = detail.payment as RowDataPacket | null;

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
export const uploadPublicDocument = asyncHandler(async (req: Request, res: Response) => {
  let file: Express.Multer.File | undefined;
  try {
    file = await runSinglePrivateUpload(req, res, 'file');
  } catch (err) {
    fail(res, 400, (err as Error).message || 'Gagal mengunggah berkas');
    return;
  }

  const noPendaftaran = text(req.body?.no_pendaftaran, 40);
  const kodeAkses = text(req.body?.kode_akses, 20);
  const docType = req.body?.doc_type;

  if (!file) {
    fail(res, 400, 'File berkas wajib dipilih');
    return;
  }
  if (!isOneOf(DOC_TYPES, docType)) {
    removePrivateFile(file.filename);
    fail(res, 400, 'Jenis berkas tidak valid');
    return;
  }
  if (docType === 'formulir') {
    removePrivateFile(file.filename);
    fail(res, 409, 'Berkas formulir dikelola otomatis oleh sistem dan tidak dapat ditimpa');
    return;
  }

  const verifiedFile = validateAndNormalizePrivateUpload(file);
  if (!verifiedFile) {
    fail(res, 400, 'Isi file tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
    return;
  }

  const reg = await findRegistrationByCredentials(noPendaftaran, kodeAkses);
  if (!reg) {
    removePrivateFile(verifiedFile.filename);
    fail(res, 403, 'Nomor Pendaftaran atau Kode Akses tidak valid');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, file_path, status_digital FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1',
    [reg.id, docType],
  );

  if (existingRows[0]?.status_digital === 'valid') {
    removePrivateFile(verifiedFile.filename);
    fail(res, 409, 'Berkas ini sudah diverifikasi valid oleh panitia dan tidak dapat diubah lagi');
    return;
  }

  if (existingRows[0]?.file_path) {
    removePrivateFile(existingRows[0].file_path);
  }

  await pool.query(
    `INSERT INTO psmb_documents (registration_id, doc_type, file_path, original_name, mime_type, file_size, status_digital, catatan)
     VALUES (?, ?, ?, ?, ?, ?, 'terunggah', NULL)
     ON DUPLICATE KEY UPDATE
       file_path = VALUES(file_path),
       original_name = VALUES(original_name),
       mime_type = VALUES(mime_type),
       file_size = VALUES(file_size),
       status_digital = 'terunggah',
       catatan = NULL`,
    [reg.id, docType, verifiedFile.filename, file.originalname.slice(0, 250), verifiedFile.mime, file.size],
  );

  const [updatedRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1',
    [reg.id, docType],
  );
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
export const submitPublicPayment = asyncHandler(async (req: Request, res: Response) => {
  let file: Express.Multer.File | undefined;
  try {
    file = await runSinglePrivateUpload(req, res, 'file');
  } catch (err) {
    fail(res, 400, (err as Error).message || 'Gagal mengunggah bukti transfer');
    return;
  }

  const noPendaftaran = text(req.body?.no_pendaftaran, 40);
  const kodeAkses = text(req.body?.kode_akses, 20);
  const metodeBayar = isOneOf(PAYMENT_METHODS, req.body?.metode_bayar) ? req.body.metode_bayar : 'transfer';

  let verifiedFile: { filename: string; mime: AllowedImageOrPdfMime } | null = null;
  if (file) {
    verifiedFile = validateAndNormalizePrivateUpload(file);
    if (!verifiedFile) {
      fail(res, 400, 'Isi file bukti transfer tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
      return;
    }
  }

  const reg = await findRegistrationByCredentials(noPendaftaran, kodeAkses);
  if (!reg) {
    if (verifiedFile) removePrivateFile(verifiedFile.filename);
    fail(res, 403, 'Nomor Pendaftaran atau Kode Akses tidak valid');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1',
    [reg.id],
  );
  const existing = existingRows[0];

  if (existing?.status_pembayaran === 'lunas' || existing?.status_pembayaran === 'menunggu_verifikasi') {
    if (verifiedFile) removePrivateFile(verifiedFile.filename);
    fail(
      res,
      409,
      existing.status_pembayaran === 'lunas'
        ? 'Pembayaran sudah diverifikasi lunas dan tidak dapat diubah'
        : 'Bukti pembayaran sedang menunggu verifikasi panitia dan tidak dapat ditimpa',
    );
    return;
  }

  if (metodeBayar === 'transfer' && !verifiedFile && !existing?.bukti_file_path) {
    fail(res, 400, 'Mohon unggah foto atau PDF bukti transfer');
    return;
  }

  const bankPengirim = text(req.body?.bank_pengirim, 100) || null;
  const namaPengirim = text(req.body?.nama_pengirim, 150) || null;
  const nominalTransfer = optionalPositiveInt(req.body?.nominal_transfer, 100000000);
  const tanggalTransfer = parseOptionalDateTime(req.body?.tanggal_transfer);

  if (metodeBayar === 'transfer' && (nominalTransfer === null || nominalTransfer <= 0)) {
    if (verifiedFile) removePrivateFile(verifiedFile.filename);
    fail(res, 400, 'Nominal transfer wajib berupa angka bulat lebih dari 0');
    return;
  }

  if (verifiedFile && existing?.bukti_file_path) {
    removePrivateFile(existing.bukti_file_path);
  }

  const nextStatus = metodeBayar === 'transfer' ? 'menunggu_verifikasi' : 'belum_bayar';
  const storedFile = verifiedFile ? verifiedFile.filename : existing?.bukti_file_path ?? null;
  const storedOrig = file ? file.originalname.slice(0, 250) : existing?.bukti_original_name ?? null;
  const storedMime = verifiedFile ? verifiedFile.mime : existing?.bukti_mime_type ?? null;
  const storedSize = file ? file.size : existing?.bukti_file_size ?? null;

  await pool.query(
    `INSERT INTO psmb_payments (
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
       catatan_verifikasi = NULL`,
    [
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
    ],
  );

  await recordStatusLog({
    registrationId: Number(reg.id),
    kategori: 'pembayaran',
    oldStatus: existing?.status_pembayaran ?? 'belum_bayar',
    newStatus: nextStatus,
    note:
      metodeBayar === 'transfer'
        ? `Bukti transfer diunggah (${bankPengirim || 'Transfer'}, Rp${nominalTransfer ?? 0})`
        : 'Memilih metode bayar tunai di sekretariat',
    changedByName: String(reg.nama_lengkap),
  });

  const [payRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1',
    [reg.id],
  );
  const pay = payRows[0];

  res.json({
    success: true,
    message:
      metodeBayar === 'transfer'
        ? 'Bukti transfer berhasil diunggah dan menunggu verifikasi panitia'
        : 'Metode pembayaran tunai di sekretariat berhasil dicatat',
    data: {
      ...pay,
      bukti_url: pay?.bukti_file_path ? `/api/psmb/files/payment/${pay.id}` : null,
    },
  });
});

// GET /api/psmb/files/:category/:id — Akses file privat (hanya superadmin, admin_psmb, atau pemilik berkas)
export const servePrivatePsmbFile = asyncHandler(async (req: Request, res: Response) => {
  const category = req.params.category;
  const id = parseId(req.params.id);
  if ((category !== 'doc' && category !== 'payment') || !id) {
    fail(res, 400, 'Permintaan file tidak valid');
    return;
  }

  // Cek 1: Bearer JWT (verifikasi live DB untuk superadmin / admin_psmb)
  const payload = await authenticateBearerHeader(req.headers.authorization);
  const isAuthorizedAdmin = Boolean(payload && (payload.role === 'superadmin' || payload.role === 'admin_psmb'));

  // Cek 2: Kredensial pemilik pendaftar (hanya via HTTP header X-Psmb-No & X-Psmb-Code, menolak query string)
  const noPendaftaran = text(req.headers['x-psmb-no'], 40);
  const kodeAkses = text(req.headers['x-psmb-code'], 20);

  let storedFilename: string | null = null;
  let mimeType = 'application/octet-stream';
  let originalName = 'file';
  let ownerRegId = 0;

  if (category === 'doc') {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT registration_id, file_path, mime_type, original_name FROM psmb_documents WHERE id = ? LIMIT 1',
      [id],
    );
    if (!rows[0] || !rows[0].file_path) {
      fail(res, 404, 'Berkas tidak ditemukan');
      return;
    }
    ownerRegId = Number(rows[0].registration_id);
    storedFilename = String(rows[0].file_path);
    mimeType = String(rows[0].mime_type || mimeType);
    originalName = String(rows[0].original_name || originalName);
  } else {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT registration_id, bukti_file_path, bukti_mime_type, bukti_original_name FROM psmb_payments WHERE id = ? LIMIT 1',
      [id],
    );
    if (!rows[0] || !rows[0].bukti_file_path) {
      fail(res, 404, 'Bukti transfer tidak ditemukan');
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
      fail(res, 403, 'Akses file ditolak');
      return;
    }
  }

  const fullPath = resolvePrivateFile(storedFilename);
  if (!fullPath || !fs.existsSync(fullPath)) {
    fail(res, 404, 'File tidak tersedia di penyimpanan');
    return;
  }

  const safeMime = PSMB_ALLOWED_MAGIC_MIMES.includes(mimeType as AllowedImageOrPdfMime)
    ? mimeType
    : 'application/octet-stream';
  const safeFilename = sanitizeDownloadFilename(originalName, 'berkas-psmb');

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
export const getPsmbAdminStats = asyncHandler(async (req: Request, res: Response) => {
  const periodId = optionalPositiveInt(req.query.period_id);
  const wherePeriod = periodId ? 'WHERE r.period_id = ?' : '';
  const params = periodId ? [periodId] : [];

  const [totals] = await pool.query<RowDataPacket[]>(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN r.jenis_kelamin = 'L' THEN 1 ELSE 0 END) AS putra,
       SUM(CASE WHEN r.jenis_kelamin = 'P' THEN 1 ELSE 0 END) AS putri,
       SUM(CASE WHEN r.jalur_input = 'offline' THEN 1 ELSE 0 END) AS offline_count,
       SUM(CASE WHEN r.is_mutasi = TRUE THEN 1 ELSE 0 END) AS mutasi_count
     FROM psmb_registrations r ${wherePeriod}`,
    params,
  );

  const [byStatus] = await pool.query<RowDataPacket[]>(
    `SELECT r.status, COUNT(*) AS total FROM psmb_registrations r ${wherePeriod} GROUP BY r.status`,
    params,
  );

  const [byJenjang] = await pool.query<RowDataPacket[]>(
    `SELECT r.jenjang, COUNT(*) AS total FROM psmb_registrations r ${wherePeriod} GROUP BY r.jenjang`,
    params,
  );

  const [byProgram] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(r.program_pendidikan, 'terpadu') AS program, COUNT(*) AS total
     FROM psmb_registrations r ${wherePeriod} GROUP BY program`,
    params,
  );

  const [bySeragam] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(r.ukuran_seragam, 'belum_pilih') AS ukuran, COUNT(*) AS total
     FROM psmb_registrations r ${wherePeriod} GROUP BY ukuran`,
    params,
  );

  const [byPayment] = await pool.query<RowDataPacket[]>(
    `SELECT COALESCE(p.status_pembayaran, 'belum_bayar') AS status_pembayaran,
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN p.status_pembayaran = 'lunas' THEN COALESCE(p.nominal_transfer, 0) ELSE 0 END), 0) AS nominal_lunas
     FROM psmb_registrations r
     LEFT JOIN psmb_payments p ON p.registration_id = r.id
     ${wherePeriod}
     GROUP BY status_pembayaran`,
    params,
  );

  const mapRows = (rows: RowDataPacket[], keyField: string) =>
    rows.reduce<Record<string, number>>((acc, row) => {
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
export const listPSMB = asyncHandler(async (req: Request, res: Response) => {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  const q = text(req.query.q, 100);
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

  const masukKelas = text(req.query.masuk_kelas, 30);
  if (masukKelas) {
    conditions.push('r.masuk_kelas = ?');
    params.push(masukKelas);
  }

  if (isOneOf(PROGRAM_LIST, req.query.program_pendidikan)) {
    conditions.push('r.program_pendidikan = ?');
    params.push(req.query.program_pendidikan);
  }

  if (isOneOf(REGISTRATION_STATUSES, req.query.status)) {
    conditions.push('r.status = ?');
    params.push(req.query.status);
  }

  if (isOneOf(PAYMENT_STATUSES, req.query.status_pembayaran)) {
    conditions.push("COALESCE(pay.status_pembayaran, 'belum_bayar') = ?");
    params.push(req.query.status_pembayaran);
  }

  if (isOneOf(SERAGAM_LIST, req.query.ukuran_seragam)) {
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

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM psmb_registrations r
     LEFT JOIN psmb_payments pay ON pay.registration_id = r.id
     ${whereClause}`,
    params,
  );
  const total = Number(countRows[0]?.total) || 0;

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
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
     LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );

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
export const createOfflinePSMB = asyncHandler(async (req: Request, res: Response) => {
  const parsed = validateAndExtractPayload(req.body ?? {}, true);
  if ('error' in parsed) {
    fail(res, 400, parsed.error ?? 'Data pendaftaran offline tidak valid');
    return;
  }

  const d = parsed.data;
  const activePeriod = await getActivePeriod();
  const periodId = optionalPositiveInt(req.body?.period_id) ?? (activePeriod ? Number(activePeriod.id) : null);
  const status = isOneOf(REGISTRATION_STATUSES, req.body?.status) ? req.body.status : 'pending';
  const tanggalDiterima = optionalDate(req.body?.tanggal_diterima);
  const catatanPanitia = text(req.body?.catatan_panitia, 1000) || null;
  const kodeAkses = generateAccessCode();

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO psmb_registrations (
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
     )`,
    [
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
    ],
  );

  const registrationId = result.insertId;
  const noPendaftaran = formatRegistrationNumber(activePeriod?.tahun_ajaran, registrationId);

  await pool.query('UPDATE psmb_registrations SET no_pendaftaran = ? WHERE id = ?', [noPendaftaran, registrationId]);
  await ensureRegistrationDocuments(registrationId, 'offline');

  // Opsional: checklist fisik langsung dari form input offline (array doc_type yang 'ada')
  if (Array.isArray(req.body?.berkas_fisik_ada)) {
    for (const dt of req.body.berkas_fisik_ada) {
      if (isOneOf(DOC_TYPES, dt)) {
        await pool.query(
          `UPDATE psmb_documents SET status_fisik = 'ada', verified_by = ?, verified_at = NOW()
           WHERE registration_id = ? AND doc_type = ?`,
          [req.user?.id ?? null, registrationId, dt],
        );
      }
    }
  }

  const payStatus = req.body?.status_pembayaran === 'lunas' ? 'lunas' : 'belum_bayar';
  const noKwitansi = payStatus === 'lunas' ? formatReceiptNumber(registrationId) : null;
  await pool.query(
    `INSERT IGNORE INTO psmb_payments (
       registration_id, metode_bayar, nominal_transfer, status_pembayaran, no_kwitansi, verified_by, verified_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      registrationId,
      d.metode_bayar,
      optionalPositiveInt(req.body?.nominal_transfer, 100000000),
      payStatus,
      noKwitansi,
      payStatus === 'lunas' ? req.user?.id ?? null : null,
      payStatus === 'lunas' ? new Date() : null,
    ],
  );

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
export const getPsmbRegistrationDetail = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID pendaftar tidak valid');
    return;
  }

  const detail = await loadFullRegistrationDetail(id);
  if (!detail) {
    fail(res, 404, 'Data pendaftar tidak ditemukan');
    return;
  }

  res.json({ success: true, data: detail });
});

// PUT /api/psmb/admin/registrations/:id — Edit data pendaftar lengkap oleh admin
export const updatePsmbRegistration = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID pendaftar tidak valid');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT id, status, tanggal_diterima, jalur_input FROM psmb_registrations WHERE id = ? LIMIT 1',
    [id],
  );
  const existing = existingRows[0];
  if (!existing) {
    fail(res, 404, 'Data pendaftar tidak ditemukan');
    return;
  }

  const parsed = validateAndExtractPayload(req.body ?? {}, existing.jalur_input === 'offline');
  if ('error' in parsed) {
    fail(res, 400, parsed.error ?? 'Data pembaruan tidak valid');
    return;
  }
  const d = parsed.data;
  const nextStatus = isOneOf(REGISTRATION_STATUSES, req.body?.status) ? req.body.status : existing.status;
  let tanggalDiterima = optionalDate(req.body?.tanggal_diterima);
  if (nextStatus === 'diterima' && !tanggalDiterima && !existing.tanggal_diterima) {
    tanggalDiterima = new Date().toISOString().slice(0, 10);
  }
  const catatanPanitia = text(req.body?.catatan_panitia, 1000) || null;

  await pool.query(
    `UPDATE psmb_registrations SET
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
     WHERE id = ?`,
    [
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
    ],
  );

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
export const updatePSMBStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const status = req.body?.status;
  if (!id) {
    fail(res, 400, 'ID tidak valid');
    return;
  }
  if (!isOneOf(REGISTRATION_STATUSES, status)) {
    fail(res, 400, 'Status pendaftaran tidak valid');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT status, tanggal_diterima FROM psmb_registrations WHERE id = ? LIMIT 1',
    [id],
  );
  if (!existingRows[0]) {
    fail(res, 404, 'Data pendaftaran tidak ditemukan');
    return;
  }

  const providedDate = optionalDate(req.body?.tanggal_diterima);
  const nextDate =
    providedDate ??
    (status === 'diterima' && !existingRows[0].tanggal_diterima
      ? new Date().toISOString().slice(0, 10)
      : existingRows[0].tanggal_diterima);
  const catatanPanitia =
    req.body?.catatan_panitia !== undefined ? text(req.body.catatan_panitia, 1000) || null : undefined;

  if (catatanPanitia !== undefined) {
    await pool.query(
      'UPDATE psmb_registrations SET status = ?, tanggal_diterima = ?, catatan_panitia = ? WHERE id = ?',
      [status, nextDate, catatanPanitia, id],
    );
  } else {
    await pool.query('UPDATE psmb_registrations SET status = ?, tanggal_diterima = ? WHERE id = ?', [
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
    note: catatanPanitia ?? text(req.body?.note, 500) ?? null,
    changedBy: req.user?.id ?? null,
    changedByName: req.user?.nama ?? 'Admin PSMB',
  });

  res.json({ success: true, message: `Status pendaftaran berhasil diubah menjadi "${status}"` });
});

// PATCH /api/psmb/admin/documents/:docId — Verifikasi berkas digital & checklist fisik (Ada/Tidak Ada)
export const verifyPsmbDocument = asyncHandler(async (req: Request, res: Response) => {
  const docId = parseId(req.params.docId);
  if (!docId) {
    fail(res, 400, 'ID berkas tidak valid');
    return;
  }

  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM psmb_documents WHERE id = ? LIMIT 1', [docId]);
  const doc = rows[0];
  if (!doc) {
    fail(res, 404, 'Berkas tidak ditemukan');
    return;
  }

  const statusDigital = isOneOf(DOC_DIGITAL_STATUSES, req.body?.status_digital)
    ? req.body.status_digital
    : doc.status_digital;
  const statusFisik = isOneOf(DOC_FISIK_STATUSES, req.body?.status_fisik) ? req.body.status_fisik : doc.status_fisik;
  const catatan = req.body?.catatan !== undefined ? text(req.body.catatan, 500) || null : doc.catatan;

  await pool.query(
    `UPDATE psmb_documents
     SET status_digital = ?, status_fisik = ?, catatan = ?, verified_by = ?, verified_at = NOW()
     WHERE id = ?`,
    [statusDigital, statusFisik, catatan, req.user?.id ?? null, docId],
  );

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
export const adminUploadDocument = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  let file: Express.Multer.File | undefined;
  try {
    file = await runSinglePrivateUpload(req, res, 'file');
  } catch (err) {
    fail(res, 400, (err as Error).message || 'Gagal mengunggah berkas');
    return;
  }

  const docType = req.body?.doc_type;
  if (!id || !file || !isOneOf(DOC_TYPES, docType)) {
    if (file) removePrivateFile(file.filename);
    fail(res, 400, 'ID pendaftar, jenis berkas, dan file wajib diisi');
    return;
  }

  const verifiedFile = validateAndNormalizePrivateUpload(file);
  if (!verifiedFile) {
    fail(res, 400, 'Isi file tidak valid. Unggah file JPG, PNG, WEBP, atau PDF yang asli.');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT file_path FROM psmb_documents WHERE registration_id = ? AND doc_type = ? LIMIT 1',
    [id, docType],
  );
  if (existingRows[0]?.file_path) {
    removePrivateFile(existingRows[0].file_path);
  }

  await pool.query(
    `INSERT INTO psmb_documents (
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
       verified_at = NOW()`,
    [id, docType, verifiedFile.filename, file.originalname.slice(0, 250), verifiedFile.mime, file.size, req.user?.id ?? null],
  );

  res.json({ success: true, message: 'Berkas berhasil diunggah dan ditandai valid' });
});

// PATCH /api/psmb/admin/payments/:registrationId — Verifikasi bukti transfer atau catat lunas tunai
export const verifyPsmbPayment = asyncHandler(async (req: Request, res: Response) => {
  const registrationId = parseId(req.params.registrationId);
  if (!registrationId) {
    fail(res, 400, 'ID pendaftar tidak valid');
    return;
  }

  const statusPembayaran = req.body?.status_pembayaran;
  if (!isOneOf(PAYMENT_STATUSES, statusPembayaran)) {
    fail(res, 400, 'Status pembayaran tidak valid');
    return;
  }

  const [existingRows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_payments WHERE registration_id = ? LIMIT 1',
    [registrationId],
  );
  const existing = existingRows[0];

  const metodeBayar = isOneOf(PAYMENT_METHODS, req.body?.metode_bayar)
    ? req.body.metode_bayar
    : existing?.metode_bayar ?? 'transfer';
  const nominal =
    req.body?.nominal_transfer !== undefined
      ? optionalPositiveInt(req.body.nominal_transfer, 100000000)
      : existing?.nominal_transfer ?? null;
  const catatan = text(req.body?.catatan_verifikasi, 500) || null;
  const noKwitansi =
    statusPembayaran === 'lunas' ? existing?.no_kwitansi || formatReceiptNumber(registrationId) : existing?.no_kwitansi ?? null;

  await pool.query(
    `INSERT INTO psmb_payments (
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
       verified_at = NOW()`,
    [registrationId, metodeBayar, nominal, statusPembayaran, noKwitansi, catatan, req.user?.id ?? null],
  );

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
export const exportPsmbRegistrations = asyncHandler(async (req: Request, res: Response) => {
  const conditions: string[] = [];
  const params: (string | number)[] = [];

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
  if (isOneOf(REGISTRATION_STATUSES, req.query.status)) {
    conditions.push('r.status = ?');
    params.push(req.query.status);
  }
  if (isOneOf(PAYMENT_STATUSES, req.query.status_pembayaran)) {
    conditions.push("COALESCE(pay.status_pembayaran, 'belum_bayar') = ?");
    params.push(req.query.status_pembayaran);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT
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
     ORDER BY r.created_at DESC, r.id DESC`,
    params,
  );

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
  const csvCell = (val: unknown) => {
    if (val === null || val === undefined) return '';
    let str = val instanceof Date ? val.toISOString().slice(0, 10) : String(val);
    if (FORMULA_PREFIX.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((r) =>
      [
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
        .join(','),
    ),
  ];

  const filename = `rekap-psmb-alfatich-${new Date().toISOString().slice(0, 10)}.csv`;
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(`\uFEFF${lines.join('\r\n')}`);
});

// DELETE /api/psmb/admin/registrations/:id (dan legacy DELETE /api/psmb/:id — superadmin only)
export const deletePSMB = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID tidak valid');
    return;
  }

  // Ambil seluruh file privat terkait sebelum hapus baris DB
  const [docs] = await pool.query<RowDataPacket[]>(
    'SELECT file_path FROM psmb_documents WHERE registration_id = ? AND file_path IS NOT NULL',
    [id],
  );
  const [pays] = await pool.query<RowDataPacket[]>(
    'SELECT bukti_file_path FROM psmb_payments WHERE registration_id = ? AND bukti_file_path IS NOT NULL',
    [id],
  );

  const [result] = await pool.query<ResultSetHeader>('DELETE FROM psmb_registrations WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    fail(res, 404, 'Data pendaftaran tidak ditemukan');
    return;
  }

  for (const d of docs) removePrivateFile(d.file_path);
  for (const p of pays) removePrivateFile(p.bukti_file_path);

  res.json({ success: true, message: 'Data pendaftaran beserta berkasnya berhasil dihapus' });
});
