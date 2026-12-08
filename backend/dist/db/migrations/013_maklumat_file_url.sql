USE alfatich_db;

-- ============================================================
-- 013: Menambahkan kolom file_url di maklumat (opsional berkas/foto)
-- ============================================================

SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'maklumat' AND COLUMN_NAME = 'file_url'),
  'ALTER TABLE maklumat ADD COLUMN file_url VARCHAR(500) NULL AFTER penting',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- Set sampel pamflet jika masih kosong
UPDATE maklumat 
SET file_url = '/images/maklumat/pamflet-psmb.jpg' 
WHERE id = 1 AND (file_url IS NULL OR file_url = '');
