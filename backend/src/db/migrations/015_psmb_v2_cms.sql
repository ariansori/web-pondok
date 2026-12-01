USE alfatich_db;

-- ============================================================
-- 015: PSMB v2 Standalone CMS, Formulir Lengkap, Berkas, Bukti TF & Role admin_psmb
-- Kompatibel penuh dengan mysql2 (multipleStatements: true) & idempoten
-- ============================================================

-- ── 1. Tambah Role admin_psmb pada Tabel users ──
ALTER TABLE users
  MODIFY COLUMN role ENUM('superadmin', 'admin', 'admin_psmb') NOT NULL DEFAULT 'admin';

-- Seed akun contoh Admin PSMB (Password default: '@Alfatich1989.' — ganti setelah login pertama)
INSERT INTO users (nama, email, password, role, email_verified, two_factor_enabled, aktif)
VALUES (
  'Admin Panitia PSMB Al-Fatich',
  'psmb@alfatich.ponpes.id',
  'pbkdf2$210000$a2d859c597c5e31a6bd599fbb0d4aeab$e8262d13149839f6cdbf1cb292f6ab590e59c0a6fae09d3136357f54391cdfd4bf5d324221931cf4c67f050f689a4f7a53bba4f2a6b59d0310feedf91d40b19b',
  'admin_psmb',
  TRUE,
  TRUE,
  TRUE
)
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama),
  role = VALUES(role),
  aktif = VALUES(aktif);

-- ── 2. Tabel Gelombang & Tahun Ajaran PSMB ──
CREATE TABLE IF NOT EXISTS psmb_periods (
  id INT PRIMARY KEY AUTO_INCREMENT,
  tahun_ajaran VARCHAR(20) NOT NULL,
  nama_gelombang VARCHAR(100) NOT NULL,
  slug VARCHAR(120) UNIQUE NOT NULL,
  tanggal_buka DATE NOT NULL,
  tanggal_tutup DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  biaya_pendaftaran INT NOT NULL DEFAULT 0,
  kuota_ra INT DEFAULT NULL,
  kuota_mi INT DEFAULT NULL,
  kuota_mts INT DEFAULT NULL,
  kuota_ma INT DEFAULT NULL,
  kuota_madin INT DEFAULT NULL,
  kuota_mq INT DEFAULT NULL,
  catatan_jadwal TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── 3. Perluas Tabel psmb_registrations (Formulir A.1–A.15, B.1–B.9, MADIN/MQ) ──
ALTER TABLE psmb_registrations
  MODIFY COLUMN jenjang ENUM('RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ') NOT NULL,
  MODIFY COLUMN status ENUM(
    'pending',
    'verifikasi_berkas',
    'menunggu_tes',
    'diterima',
    'cadangan',
    'ditolak',
    'mengundurkan_diri'
  ) NOT NULL DEFAULT 'pending';

-- Identitas sistem & akses pendaftar
SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'period_id'),
  'ALTER TABLE psmb_registrations ADD COLUMN period_id INT NULL AFTER id', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'no_pendaftaran'),
  'ALTER TABLE psmb_registrations ADD COLUMN no_pendaftaran VARCHAR(40) NULL AFTER period_id', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'kode_akses'),
  'ALTER TABLE psmb_registrations ADD COLUMN kode_akses VARCHAR(20) NULL AFTER no_pendaftaran', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'jalur_input'),
  "ALTER TABLE psmb_registrations ADD COLUMN jalur_input ENUM('online', 'offline') NOT NULL DEFAULT 'online' AFTER kode_akses", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Bagian A: Data Siswa (A.4 – A.15)
SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'anak_ke'),
  'ALTER TABLE psmb_registrations ADD COLUMN anak_ke TINYINT UNSIGNED NULL AFTER jenis_kelamin', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'jumlah_saudara'),
  'ALTER TABLE psmb_registrations ADD COLUMN jumlah_saudara TINYINT UNSIGNED NULL AFTER anak_ke', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'status_anak'),
  "ALTER TABLE psmb_registrations ADD COLUMN status_anak ENUM('anak_kandung', 'anak_angkat', 'lainnya') NULL DEFAULT 'anak_kandung' AFTER jumlah_saudara", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'status_anak_lainnya'),
  'ALTER TABLE psmb_registrations ADD COLUMN status_anak_lainnya VARCHAR(100) NULL AFTER status_anak', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'nik'),
  'ALTER TABLE psmb_registrations ADD COLUMN nik VARCHAR(20) NULL AFTER status_anak_lainnya', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'tinggi_badan_cm'),
  'ALTER TABLE psmb_registrations ADD COLUMN tinggi_badan_cm SMALLINT UNSIGNED NULL AFTER nik', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'berat_badan_kg'),
  'ALTER TABLE psmb_registrations ADD COLUMN berat_badan_kg SMALLINT UNSIGNED NULL AFTER tinggi_badan_cm', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'golongan_darah'),
  "ALTER TABLE psmb_registrations ADD COLUMN golongan_darah ENUM('A', 'B', 'AB', 'O', 'tidak_tahu') NULL DEFAULT 'tidak_tahu' AFTER berat_badan_kg", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'tanggal_diterima'),
  'ALTER TABLE psmb_registrations ADD COLUMN tanggal_diterima DATE NULL AFTER alamat', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'masuk_kelas'),
  'ALTER TABLE psmb_registrations ADD COLUMN masuk_kelas VARCHAR(30) NULL AFTER jenjang', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'program_pendidikan'),
  "ALTER TABLE psmb_registrations ADD COLUMN program_pendidikan ENUM('reguler', 'terpadu', 'mukim_pesantren') NULL DEFAULT 'terpadu' AFTER masuk_kelas", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'lembaga_tambahan'),
  'ALTER TABLE psmb_registrations ADD COLUMN lembaga_tambahan VARCHAR(100) NULL AFTER program_pendidikan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'is_mutasi'),
  'ALTER TABLE psmb_registrations ADD COLUMN is_mutasi BOOLEAN NOT NULL DEFAULT FALSE AFTER lembaga_tambahan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'alamat_sekolah_asal'),
  'ALTER TABLE psmb_registrations ADD COLUMN alamat_sekolah_asal TEXT NULL AFTER asal_sekolah', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'nisn'),
  'ALTER TABLE psmb_registrations ADD COLUMN nisn VARCHAR(20) NULL AFTER alamat_sekolah_asal', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'prestasi'),
  'ALTER TABLE psmb_registrations ADD COLUMN prestasi TEXT NULL AFTER nisn', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ukuran_seragam'),
  "ALTER TABLE psmb_registrations ADD COLUMN ukuran_seragam ENUM('S', 'M', 'L', 'XL', 'XXL') NULL AFTER prestasi", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Bagian B: Data Orang Tua / Wali (B.1 – B.9)
SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ayah_tempat_lahir'),
  'ALTER TABLE psmb_registrations ADD COLUMN ayah_tempat_lahir VARCHAR(100) NULL AFTER nama_ayah', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ayah_tanggal_lahir'),
  'ALTER TABLE psmb_registrations ADD COLUMN ayah_tanggal_lahir DATE NULL AFTER ayah_tempat_lahir', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ayah_pekerjaan'),
  'ALTER TABLE psmb_registrations ADD COLUMN ayah_pekerjaan VARCHAR(120) NULL AFTER ayah_tanggal_lahir', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ayah_pendidikan'),
  'ALTER TABLE psmb_registrations ADD COLUMN ayah_pendidikan VARCHAR(100) NULL AFTER ayah_pekerjaan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ayah_status'),
  "ALTER TABLE psmb_registrations ADD COLUMN ayah_status ENUM('masih_hidup', 'sudah_meninggal') NULL DEFAULT 'masih_hidup' AFTER ayah_pendidikan", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ibu_tempat_lahir'),
  'ALTER TABLE psmb_registrations ADD COLUMN ibu_tempat_lahir VARCHAR(100) NULL AFTER nama_ibu', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ibu_tanggal_lahir'),
  'ALTER TABLE psmb_registrations ADD COLUMN ibu_tanggal_lahir DATE NULL AFTER ibu_tempat_lahir', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ibu_pekerjaan'),
  'ALTER TABLE psmb_registrations ADD COLUMN ibu_pekerjaan VARCHAR(120) NULL AFTER ibu_tanggal_lahir', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ibu_pendidikan'),
  'ALTER TABLE psmb_registrations ADD COLUMN ibu_pendidikan VARCHAR(100) NULL AFTER ibu_pekerjaan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'ibu_status'),
  "ALTER TABLE psmb_registrations ADD COLUMN ibu_status ENUM('masih_hidup', 'sudah_meninggal') NULL DEFAULT 'masih_hidup' AFTER ibu_pendidikan", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'penghasilan_ortu'),
  "ALTER TABLE psmb_registrations ADD COLUMN penghasilan_ortu ENUM('lt_1jt', '1jt_2jt', '2jt_4jt', 'gt_4jt') NULL AFTER ibu_status", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'alamat_ortu'),
  'ALTER TABLE psmb_registrations ADD COLUMN alamat_ortu TEXT NULL AFTER penghasilan_ortu', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'jenis_bantuan'),
  "ALTER TABLE psmb_registrations ADD COLUMN jenis_bantuan ENUM('tidak_ada', 'KIP', 'PKH', 'KKS', 'KPS', 'lainnya') NULL DEFAULT 'tidak_ada' AFTER no_hp", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'jenis_bantuan_lainnya'),
  'ALTER TABLE psmb_registrations ADD COLUMN jenis_bantuan_lainnya VARCHAR(100) NULL AFTER jenis_bantuan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'no_kartu_bantuan'),
  'ALTER TABLE psmb_registrations ADD COLUMN no_kartu_bantuan VARCHAR(80) NULL AFTER jenis_bantuan_lainnya', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_nama'),
  'ALTER TABLE psmb_registrations ADD COLUMN wali_nama VARCHAR(150) NULL AFTER no_kartu_bantuan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_pekerjaan'),
  'ALTER TABLE psmb_registrations ADD COLUMN wali_pekerjaan VARCHAR(120) NULL AFTER wali_nama', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_pendidikan'),
  'ALTER TABLE psmb_registrations ADD COLUMN wali_pendidikan VARCHAR(100) NULL AFTER wali_pekerjaan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_penghasilan'),
  "ALTER TABLE psmb_registrations ADD COLUMN wali_penghasilan ENUM('lt_1jt', '1jt_2jt', '2jt_4jt', 'gt_4jt') NULL AFTER wali_pendidikan", 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_alamat'),
  'ALTER TABLE psmb_registrations ADD COLUMN wali_alamat TEXT NULL AFTER wali_penghasilan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'wali_no_hp'),
  'ALTER TABLE psmb_registrations ADD COLUMN wali_no_hp VARCHAR(20) NULL AFTER wali_alamat', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'catatan_panitia'),
  'ALTER TABLE psmb_registrations ADD COLUMN catatan_panitia TEXT NULL AFTER catatan', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Index unik no_pendaftaran & index pencarian nik / period_id (idempoten)
SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND INDEX_NAME = 'uq_psmb_no_pendaftaran'),
  'ALTER TABLE psmb_registrations ADD UNIQUE INDEX uq_psmb_no_pendaftaran (no_pendaftaran)', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF((SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND INDEX_NAME = 'idx_psmb_nik_period'),
  'ALTER TABLE psmb_registrations ADD INDEX idx_psmb_nik_period (nik, period_id)', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- ── 4. Tabel Berkas Persyaratan & Checklist Fisik (Ada / Tidak Ada) ──
CREATE TABLE IF NOT EXISTS psmb_documents (
  id INT PRIMARY KEY AUTO_INCREMENT,
  registration_id INT NOT NULL,
  doc_type ENUM(
    'formulir',
    'ijazah',
    'kartu_nisn',
    'kk',
    'ktp_ortu',
    'akta_kelahiran',
    'pas_foto',
    'rapor'
  ) NOT NULL,
  file_path VARCHAR(500) NULL,
  original_name VARCHAR(255) NULL,
  mime_type VARCHAR(100) NULL,
  file_size INT UNSIGNED NULL,
  status_digital ENUM('belum_upload', 'terunggah', 'valid', 'revisi') NOT NULL DEFAULT 'belum_upload',
  status_fisik ENUM('tidak_ada', 'ada') NOT NULL DEFAULT 'tidak_ada',
  catatan VARCHAR(500) NULL,
  verified_by INT NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_reg_doc_type (registration_id, doc_type),
  CONSTRAINT fk_psmb_doc_reg FOREIGN KEY (registration_id) REFERENCES psmb_registrations(id) ON DELETE CASCADE
);

-- ── 5. Tabel Pembayaran & Slot Upload Bukti Transfer ──
CREATE TABLE IF NOT EXISTS psmb_payments (
  id INT PRIMARY KEY AUTO_INCREMENT,
  registration_id INT NOT NULL UNIQUE,
  metode_bayar ENUM('transfer', 'tunai') NOT NULL DEFAULT 'transfer',
  bank_pengirim VARCHAR(100) NULL,
  nama_pengirim VARCHAR(150) NULL,
  nominal_transfer INT UNSIGNED NULL,
  tanggal_transfer DATETIME NULL,
  bukti_file_path VARCHAR(500) NULL,
  bukti_original_name VARCHAR(255) NULL,
  bukti_mime_type VARCHAR(100) NULL,
  bukti_file_size INT UNSIGNED NULL,
  status_pembayaran ENUM('belum_bayar', 'menunggu_verifikasi', 'lunas', 'ditolak') NOT NULL DEFAULT 'belum_bayar',
  no_kwitansi VARCHAR(50) NULL,
  catatan_verifikasi VARCHAR(500) NULL,
  verified_by INT NULL,
  verified_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_psmb_pay_reg FOREIGN KEY (registration_id) REFERENCES psmb_registrations(id) ON DELETE CASCADE
);

-- ── 6. Audit Trail Perubahan Status Pendaftaran & Pembayaran ──
CREATE TABLE IF NOT EXISTS psmb_status_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  registration_id INT NOT NULL,
  kategori ENUM('pendaftaran', 'pembayaran', 'berkas') NOT NULL DEFAULT 'pendaftaran',
  old_status VARCHAR(50) NULL,
  new_status VARCHAR(50) NOT NULL,
  note VARCHAR(500) NULL,
  changed_by INT NULL,
  changed_by_name VARCHAR(150) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_psmb_log_reg (registration_id),
  CONSTRAINT fk_psmb_log_reg FOREIGN KEY (registration_id) REFERENCES psmb_registrations(id) ON DELETE CASCADE
);

-- ── 7. CMS Settings Portal PSMB (Key-Value) ──
CREATE TABLE IF NOT EXISTS psmb_cms_settings (
  id INT PRIMARY KEY AUTO_INCREMENT,
  key_name VARCHAR(100) UNIQUE NOT NULL,
  value TEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── 8. Rincian Biaya Pendaftaran / Daftar Ulang per Lembaga & Program ──
CREATE TABLE IF NOT EXISTS psmb_fee_items (
  id INT PRIMARY KEY AUTO_INCREMENT,
  period_id INT NULL,
  jenjang ENUM('RA', 'MI', 'MTs', 'MA', 'MADIN', 'MQ') NOT NULL,
  program_pendidikan ENUM('reguler', 'terpadu', 'mukim_pesantren', 'semua') NOT NULL DEFAULT 'semua',
  item_name VARCHAR(200) NOT NULL,
  amount INT UNSIGNED NOT NULL DEFAULT 0,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  keterangan VARCHAR(300) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── 9. FAQ PSMB ──
CREATE TABLE IF NOT EXISTS psmb_faqs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  question VARCHAR(300) NOT NULL,
  answer TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  aktif BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── 10. Seed Awal Gelombang, CMS Settings & FAQ (Idempoten) ──
INSERT INTO psmb_periods (
  tahun_ajaran, nama_gelombang, slug, tanggal_buka, tanggal_tutup, is_active,
  biaya_pendaftaran, kuota_ra, kuota_mi, kuota_mts, kuota_ma, kuota_madin, kuota_mq, catatan_jadwal
) VALUES (
  '2026/2027',
  'Gelombang 1',
  '2026-2027-gelombang-1',
  '2026-01-01',
  '2026-08-31',
  TRUE,
  150000,
  60, 100, 150, 120, 150, 150,
  'Pendaftaran online dibuka 24 jam. Verifikasi berkas fisik dan tes penempatan dilaksanakan di Sekretariat PP Al-Fatich Surabaya.'
)
ON DUPLICATE KEY UPDATE
  tahun_ajaran = VALUES(tahun_ajaran),
  nama_gelombang = VALUES(nama_gelombang);

INSERT INTO psmb_cms_settings (key_name, value) VALUES
('hero_title', 'Penerimaan Santri & Murid Baru (PSMB) Tahun Ajaran 2026/2027'),
('hero_subtitle', 'Yayasan Pondok Pesantren Salafi Al-Fatich Surabaya membuka pendaftaran santri dan murid baru untuk jenjang formal (RA, MI, MTs, MA) serta lembaga pesantren (Madrasah Diniyah & Madrasah Al-Qur''an).'),
('brosur_url', '/uploads/pamflet-psmb.jpg'),
('wa_panitia', '6281333301949'),
('wa_bendahara', '6281333301949'),
('telp_sekretariat', '(031) 7493933 / 081333301949'),
('email_sekretariat', 'pondokpesantrenalfatich@gmail.com'),
('alamat_sekretariat', 'Jl. Raya Tambak Osowilangun 98, Kec. Benowo, Kota Surabaya, 60191'),
('jam_layanan', 'Senin - Ahad, 08.00 - 16.00 WIB'),
('bank_nama', 'Bank Syariah Indonesia (BSI)'),
('bank_rekening', '7123456789'),
('bank_atas_nama', 'Yayasan Pondok Pesantren Al-Fatich'),
('catatan_pembayaran', 'Silakan transfer sesuai nominal biaya pendaftaran dan unggah bukti transfer melalui formulir pendaftaran atau halaman Cek Status. Pembayaran juga dapat dilakukan tunai di Kantor Sekretariat.'),
('kop_nama_yayasan', 'YAYASAN PONDOK PESANTREN AL-FATICH'),
('kop_arab', 'المعهد الإسلامي السلفي الشافعي الفاتح'),
('kop_alamat', 'Sekretariat : Jl. Raya Tambak Osowilangun 98, Kec. Benowo Kota Surabaya, 60191'),
('kop_kontak', 'Telp. (031) 7493933/081333301949, Email : pondokpesantrenalfatich@gmail.com'),
('pengumuman_banner', 'Pendaftaran Gelombang 1 Tahun Ajaran 2026/2027 telah dibuka! Pastikan mengisi data sesuai Ijazah dan Kartu Keluarga.')
ON DUPLICATE KEY UPDATE
  key_name = VALUES(key_name);

INSERT INTO psmb_faqs (id, question, answer, sort_order, aktif) VALUES
(1, 'Apakah berkas persyaratan harus langsung diunggah saat mendaftar online?', 'Sangat disarankan langsung diunggah agar verifikasi lebih cepat. Namun bila belum memiliki scan berkas, Anda tetap dapat menyelesaikan pendaftaran dan mengunggah berkas susulan melalui halaman Cek Status atau menyerahkan fotokopi langsung ke Sekretariat.', 1, TRUE),
(2, 'Apa perbedaan program Reguler dan Terpadu?', 'Program Reguler diperuntukkan bagi murid sekolah formal non-mukim, sedangkan Program Terpadu memadukan sekolah formal (RA/MI/MTs/MA) dengan pendidikan mukim di Pondok Pesantren (Madrasah Diniyah dan/atau Madrasah Al-Qur''an).', 2, TRUE),
(3, 'Apakah bisa mendaftar hanya di Madrasah Diniyah (MADIN) atau Madrasah Al-Qur''an (MQ) saja?', 'Bisa. Pada langkah pertama formulir pendaftaran, pilih lembaga utama MADIN atau MQ (jalur Pesantren Non-Formal). Santri formal juga dapat memilih MADIN dan/atau MQ sebagai program tambahan.', 3, TRUE),
(4, 'Bagaimana cara mengunggah bukti transfer jika belum sempat transfer saat mendaftar?', 'Simpan Nomor Pendaftaran dan Tanggal Lahir Anda, lalu buka menu Cek Status kapan saja untuk melihat nomor rekening resmi dan mengunggah foto/PDF bukti transfer.', 4, TRUE)
ON DUPLICATE KEY UPDATE
  question = VALUES(question),
  answer = VALUES(answer);
