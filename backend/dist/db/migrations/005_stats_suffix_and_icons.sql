USE alfatich_db;

-- ============================================================
-- 005: Kolom `suffix` + normalisasi nama icon pada tabel `stats`
-- ============================================================
-- Idempoten: aman dijalankan berulang. Kolom dicek lewat INFORMATION_SCHEMA
-- karena MySQL 8 belum mendukung "ADD COLUMN IF NOT EXISTS".

SET @is_new_column := (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'stats'
    AND COLUMN_NAME = 'suffix'
);

SET @sql := IF(
  @is_new_column,
  'ALTER TABLE stats ADD COLUMN suffix VARCHAR(10) NOT NULL DEFAULT '''' AFTER value',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Icon sebelumnya disimpan dalam kebab-case ('graduation-cap'), sedangkan
-- komponen frontend memakai nama ekspor lucide-react (PascalCase).
-- CASE ini idempoten: nilai yang sudah PascalCase tidak berubah.
UPDATE stats
SET icon = CASE LOWER(icon)
  WHEN 'users' THEN 'Users'
  WHEN 'graduation-cap' THEN 'GraduationCap'
  WHEN 'building' THEN 'Building2'
  WHEN 'calendar' THEN 'Calendar'
  ELSE icon
END
WHERE icon IS NOT NULL AND icon <> '';

-- Statistik tanpa icon eksplisit diisi default agar kartu tidak kosong.
UPDATE stats SET icon = 'Users' WHERE icon IS NULL OR icon = '';

-- Urutan tampil dirapikan bila masih 0 semua.
UPDATE stats SET sort_order = id WHERE sort_order IS NULL OR sort_order = 0;

-- Hanya dijalankan sekali (saat kolom baru dibuat): baris hitungan diberi
-- akhiran '+' agar tampilan beranda tetap sama seperti desain sebelumnya
-- ("1.250+ Santri"). Setelah itu nilai suffix sepenuhnya milik admin.
SET @sql := IF(
  @is_new_column,
  'UPDATE stats SET suffix = ''+'' WHERE label LIKE ''Jumlah%'' AND suffix = ''''',
  'DO 0'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
