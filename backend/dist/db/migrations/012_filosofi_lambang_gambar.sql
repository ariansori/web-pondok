USE alfatich_db;

-- ============================================================
-- 012: Tambah kolom gambar di tabel filosofi_lambang & seed profil lambang
-- ============================================================

-- 1. Tambah kolom gambar di tabel filosofi_lambang jika belum ada
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'filosofi_lambang' AND COLUMN_NAME = 'gambar'),
  'ALTER TABLE filosofi_lambang ADD COLUMN gambar VARCHAR(500) NULL AFTER icon',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Inisialisasi default foto lambang dan deskripsi di tabel profil
INSERT INTO profil (key_name, value) VALUES
('lambang_foto', '/lambang-alfatich.png'),
('lambang_deskripsi', 'Lambang resmi Pondok Pesantren Salafi Al-Fatich Surabaya memuat simbol-simbol luhur yang merefleksikan perpaduan nilai tauhid, sumber keilmuan Al-Qur\'an dan Sunnah, tradisi intelektual salafus shalih, syi\'ar dakwah Islam, serta wawasan peradaban global.')
ON DUPLICATE KEY UPDATE value = VALUES(value);
