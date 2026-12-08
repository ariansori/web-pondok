USE alfatich_db;

-- ============================================================
-- 011: Menambahkan kolom gambar_url di agenda
-- ============================================================

-- 1. Tambah kolom gambar_url di tabel agenda jika belum ada
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'agenda' AND COLUMN_NAME = 'gambar_url'),
  'ALTER TABLE agenda ADD COLUMN gambar_url VARCHAR(500) NULL AFTER status',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;


