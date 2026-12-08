USE alfatich_db;

-- Menyimpan pilihan program dan catatan dari form pendaftaran PSMB.
-- Idempoten: cek kolom sebelum menambah agar aman dijalankan berulang.
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'program_tambahan'),
  'ALTER TABLE psmb_registrations ADD COLUMN program_tambahan VARCHAR(100) NULL AFTER alamat',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'psmb_registrations' AND COLUMN_NAME = 'catatan'),
  'ALTER TABLE psmb_registrations ADD COLUMN catatan TEXT NULL AFTER program_tambahan',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;