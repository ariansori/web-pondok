import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import pool from '../db/connection';
import { asyncHandler } from '../middleware/errorHandler';
import { text, isOneOf, fail, parseId } from '../lib/validate';

const JENJANG_LIST = ['RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ'] as const;
const FEE_PROGRAMS = ['reguler', 'terpadu', 'mukim_pesantren', 'semua'] as const;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 110);
}

function optionalInt(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isInteger(num) && num >= 0 ? num : null;
}

// ── Public Config (dikonsumsi Portal PSMB & Web Profile) ──

// GET /api/psmb/public/config
export const getPsmbPublicConfig = asyncHandler(async (_req: Request, res: Response) => {
  const [periodRows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM psmb_periods ORDER BY is_active DESC, tanggal_buka DESC, id DESC`,
  );
  const activePeriod = periodRows.find((p) => Boolean(p.is_active)) || periodRows[0] || null;

  const [settingRows] = await pool.query<RowDataPacket[]>(
    `SELECT key_name, value FROM psmb_cms_settings`,
  );
  const settings = settingRows.reduce<Record<string, string>>((acc, row) => {
    acc[String(row.key_name)] = row.value ?? '';
    return acc;
  }, {});

  const [feeRows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM psmb_fee_items
     WHERE period_id IS NULL ${activePeriod ? 'OR period_id = ?' : ''}
     ORDER BY jenjang ASC, sort_order ASC, id ASC`,
    activePeriod ? [activePeriod.id] : [],
  );

  const [faqRows] = await pool.query<RowDataPacket[]>(
    `SELECT id, question, answer, sort_order FROM psmb_faqs
     WHERE aktif = TRUE ORDER BY sort_order ASC, id ASC`,
  );

  let registeredByJenjang: Record<string, number> = {};
  if (activePeriod) {
    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT jenjang, COUNT(*) AS total
       FROM psmb_registrations
       WHERE period_id = ? AND status NOT IN ('ditolak', 'mengundurkan_diri')
       GROUP BY jenjang`,
      [activePeriod.id],
    );
    registeredByJenjang = countRows.reduce<Record<string, number>>((acc, r) => {
      acc[String(r.jenjang)] = Number(r.total) || 0;
      return acc;
    }, {});
  }

  const today = new Date().toISOString().slice(0, 10);
  const isRegistrationOpen = Boolean(
    activePeriod &&
      Boolean(activePeriod.is_active) &&
      today >= String(activePeriod.tanggal_buka).slice(0, 10) &&
      today <= String(activePeriod.tanggal_tutup).slice(0, 10),
  );

  res.json({
    success: true,
    data: {
      is_open: isRegistrationOpen,
      active_period: activePeriod,
      periods: periodRows,
      settings,
      fees: feeRows,
      faqs: faqRows,
      registered_counts: registeredByJenjang,
    },
  });
});

// ── Admin: Gelombang & Tahun Ajaran (psmb_periods) ──

// GET /api/psmb/admin/periods
export const listPeriods = asyncHandler(async (_req: Request, res: Response) => {
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT p.*,
       (SELECT COUNT(*) FROM psmb_registrations r WHERE r.period_id = p.id) AS total_pendaftar
     FROM psmb_periods p
     ORDER BY p.is_active DESC, p.tanggal_buka DESC, p.id DESC`,
  );
  res.json({ success: true, data: rows });
});

// POST /api/psmb/admin/periods
export const createPeriod = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const tahunAjaran = text(body.tahun_ajaran, 20);
  const namaGelombang = text(body.nama_gelombang, 100);
  const tanggalBuka = text(body.tanggal_buka, 10);
  const tanggalTutup = text(body.tanggal_tutup, 10);

  if (!tahunAjaran || !namaGelombang || !DATE_REGEX.test(tanggalBuka) || !DATE_REGEX.test(tanggalTutup)) {
    fail(res, 400, 'Tahun ajaran, nama gelombang, tanggal buka, dan tanggal tutup (YYYY-MM-DD) wajib diisi');
    return;
  }

  const slug = text(body.slug, 120) || toSlug(`${tahunAjaran}-${namaGelombang}-${Date.now().toString().slice(-4)}`);
  const isActive = Boolean(body.is_active);
  const biayaPendaftaran = optionalInt(body.biaya_pendaftaran) ?? 0;

  if (isActive) {
    await pool.query('UPDATE psmb_periods SET is_active = FALSE');
  }

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO psmb_periods
         (tahun_ajaran, nama_gelombang, slug, tanggal_buka, tanggal_tutup, is_active,
          biaya_pendaftaran, kuota_ra, kuota_mi, kuota_mts, kuota_ma, kuota_madin, kuota_mq, catatan_jadwal)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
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
        text(body.catatan_jadwal, 2000) || null,
      ],
    );
    res.status(201).json({
      success: true,
      message: 'Gelombang PSMB berhasil ditambahkan',
      data: { id: result.insertId, slug },
    });
  } catch (err) {
    if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
      fail(res, 409, 'Slug gelombang sudah digunakan');
      return;
    }
    throw err;
  }
});

// PUT /api/psmb/admin/periods/:id
export const updatePeriod = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID gelombang tidak valid');
    return;
  }

  const body = req.body ?? {};
  const tahunAjaran = text(body.tahun_ajaran, 20);
  const namaGelombang = text(body.nama_gelombang, 100);
  const tanggalBuka = text(body.tanggal_buka, 10);
  const tanggalTutup = text(body.tanggal_tutup, 10);

  if (!tahunAjaran || !namaGelombang || !DATE_REGEX.test(tanggalBuka) || !DATE_REGEX.test(tanggalTutup)) {
    fail(res, 400, 'Tahun ajaran, nama gelombang, tanggal buka, dan tanggal tutup wajib diisi');
    return;
  }

  const isActive = Boolean(body.is_active);
  if (isActive) {
    await pool.query('UPDATE psmb_periods SET is_active = FALSE WHERE id <> ?', [id]);
  }

  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE psmb_periods
     SET tahun_ajaran = ?, nama_gelombang = ?, tanggal_buka = ?, tanggal_tutup = ?,
         is_active = ?, biaya_pendaftaran = ?,
         kuota_ra = ?, kuota_mi = ?, kuota_mts = ?, kuota_ma = ?, kuota_madin = ?, kuota_mq = ?,
         catatan_jadwal = ?
     WHERE id = ?`,
    [
      tahunAjaran,
      namaGelombang,
      tanggalBuka,
      tanggalTutup,
      isActive,
      optionalInt(body.biaya_pendaftaran) ?? 0,
      optionalInt(body.kuota_ra),
      optionalInt(body.kuota_mi),
      optionalInt(body.kuota_mts),
      optionalInt(body.kuota_ma),
      optionalInt(body.kuota_madin),
      optionalInt(body.kuota_mq),
      text(body.catatan_jadwal, 2000) || null,
      id,
    ],
  );

  if (result.affectedRows === 0) {
    fail(res, 404, 'Gelombang PSMB tidak ditemukan');
    return;
  }

  res.json({ success: true, message: 'Gelombang PSMB berhasil diperbarui' });
});

// DELETE /api/psmb/admin/periods/:id
export const deletePeriod = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID gelombang tidak valid');
    return;
  }

  const [used] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM psmb_registrations WHERE period_id = ?',
    [id],
  );
  if (Number(used[0]?.cnt) > 0) {
    fail(res, 400, 'Gelombang tidak dapat dihapus karena sudah memiliki data pendaftar');
    return;
  }

  const [result] = await pool.query<ResultSetHeader>('DELETE FROM psmb_periods WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    fail(res, 404, 'Gelombang PSMB tidak ditemukan');
    return;
  }
  res.json({ success: true, message: 'Gelombang PSMB berhasil dihapus' });
});

// ── Admin: CMS Settings (psmb_cms_settings) ──

// GET /api/psmb/admin/cms
export const getPsmbCms = asyncHandler(async (_req: Request, res: Response) => {
  const [settingsRows] = await pool.query<RowDataPacket[]>('SELECT key_name, value FROM psmb_cms_settings');
  const settings = settingsRows.reduce<Record<string, string>>((acc, r) => {
    acc[String(r.key_name)] = r.value ?? '';
    return acc;
  }, {});
  const [fees] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_fee_items ORDER BY jenjang ASC, sort_order ASC, id ASC',
  );
  const [faqs] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_faqs ORDER BY sort_order ASC, id ASC',
  );
  res.json({ success: true, data: { settings, fees, faqs } });
});

// PUT /api/psmb/admin/cms
export const updatePsmbCms = asyncHandler(async (req: Request, res: Response) => {
  const updates = req.body;
  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    fail(res, 400, 'Data CMS tidak valid');
    return;
  }

  for (const [key, value] of Object.entries(updates)) {
    const cleanKey = text(key, 100);
    if (!cleanKey || value === undefined) continue;
    await pool.query(
      'INSERT INTO psmb_cms_settings (key_name, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
      [cleanKey, value === null ? '' : String(value)],
    );
  }

  res.json({ success: true, message: 'Pengaturan CMS PSMB berhasil disimpan' });
});

// ── Admin: Rincian Biaya (psmb_fee_items) ──

// GET /api/psmb/admin/fees
export const listFees = asyncHandler(async (_req: Request, res: Response) => {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM psmb_fee_items ORDER BY jenjang ASC, sort_order ASC, id ASC',
  );
  res.json({ success: true, data: rows });
});

// POST /api/psmb/admin/fees
export const createFee = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const jenjang = body.jenjang;
  const program = body.program_pendidikan ?? 'semua';
  const itemName = text(body.item_name, 200);
  const amount = optionalInt(body.amount);

  if (!isOneOf(JENJANG_LIST, jenjang)) {
    fail(res, 400, 'Jenjang/lembaga biaya tidak valid');
    return;
  }
  if (!isOneOf(FEE_PROGRAMS, program)) {
    fail(res, 400, 'Program pendidikan tidak valid');
    return;
  }
  if (!itemName || amount === null) {
    fail(res, 400, 'Nama komponen biaya dan nominal wajib diisi');
    return;
  }

  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO psmb_fee_items (period_id, jenjang, program_pendidikan, item_name, amount, is_mandatory, keterangan, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      optionalInt(body.period_id),
      jenjang,
      program,
      itemName,
      amount,
      body.is_mandatory === undefined ? true : Boolean(body.is_mandatory),
      text(body.keterangan, 300) || null,
      optionalInt(body.sort_order) ?? 0,
    ],
  );
  res.status(201).json({ success: true, message: 'Komponen biaya berhasil ditambahkan', data: { id: result.insertId } });
});

// PUT /api/psmb/admin/fees/:id
export const updateFee = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID biaya tidak valid');
    return;
  }
  const body = req.body ?? {};
  const jenjang = body.jenjang;
  const program = body.program_pendidikan ?? 'semua';
  const itemName = text(body.item_name, 200);
  const amount = optionalInt(body.amount);

  if (!isOneOf(JENJANG_LIST, jenjang) || !isOneOf(FEE_PROGRAMS, program) || !itemName || amount === null) {
    fail(res, 400, 'Data komponen biaya tidak valid');
    return;
  }

  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE psmb_fee_items
     SET period_id = ?, jenjang = ?, program_pendidikan = ?, item_name = ?, amount = ?,
         is_mandatory = ?, keterangan = ?, sort_order = ?
     WHERE id = ?`,
    [
      optionalInt(body.period_id),
      jenjang,
      program,
      itemName,
      amount,
      body.is_mandatory === undefined ? true : Boolean(body.is_mandatory),
      text(body.keterangan, 300) || null,
      optionalInt(body.sort_order) ?? 0,
      id,
    ],
  );
  if (result.affectedRows === 0) {
    fail(res, 404, 'Komponen biaya tidak ditemukan');
    return;
  }
  res.json({ success: true, message: 'Komponen biaya berhasil diperbarui' });
});

// DELETE /api/psmb/admin/fees/:id
export const deleteFee = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID biaya tidak valid');
    return;
  }
  const [result] = await pool.query<ResultSetHeader>('DELETE FROM psmb_fee_items WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    fail(res, 404, 'Komponen biaya tidak ditemukan');
    return;
  }
  res.json({ success: true, message: 'Komponen biaya berhasil dihapus' });
});

// ── Admin: FAQ PSMB (psmb_faqs) ──

// GET /api/psmb/admin/faqs
export const listFaqs = asyncHandler(async (_req: Request, res: Response) => {
  const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM psmb_faqs ORDER BY sort_order ASC, id ASC');
  res.json({ success: true, data: rows });
});

// POST /api/psmb/admin/faqs
export const createFaq = asyncHandler(async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const question = text(body.question, 300);
  const answer = text(body.answer, 3000);
  if (!question || !answer) {
    fail(res, 400, 'Pertanyaan dan jawaban FAQ wajib diisi');
    return;
  }
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO psmb_faqs (question, answer, sort_order, aktif) VALUES (?, ?, ?, ?)',
    [question, answer, optionalInt(body.sort_order) ?? 0, body.aktif === undefined ? true : Boolean(body.aktif)],
  );
  res.status(201).json({ success: true, message: 'FAQ berhasil ditambahkan', data: { id: result.insertId } });
});

// PUT /api/psmb/admin/faqs/:id
export const updateFaq = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID FAQ tidak valid');
    return;
  }
  const body = req.body ?? {};
  const question = text(body.question, 300);
  const answer = text(body.answer, 3000);
  if (!question || !answer) {
    fail(res, 400, 'Pertanyaan dan jawaban FAQ wajib diisi');
    return;
  }
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE psmb_faqs SET question = ?, answer = ?, sort_order = ?, aktif = ? WHERE id = ?',
    [question, answer, optionalInt(body.sort_order) ?? 0, body.aktif === undefined ? true : Boolean(body.aktif), id],
  );
  if (result.affectedRows === 0) {
    fail(res, 404, 'FAQ tidak ditemukan');
    return;
  }
  res.json({ success: true, message: 'FAQ berhasil diperbarui' });
});

// DELETE /api/psmb/admin/faqs/:id
export const deleteFaq = asyncHandler(async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  if (!id) {
    fail(res, 400, 'ID FAQ tidak valid');
    return;
  }
  const [result] = await pool.query<ResultSetHeader>('DELETE FROM psmb_faqs WHERE id = ?', [id]);
  if (result.affectedRows === 0) {
    fail(res, 404, 'FAQ tidak ditemukan');
    return;
  }
  res.json({ success: true, message: 'FAQ berhasil dihapus' });
});
