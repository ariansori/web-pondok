USE alfatich_db;

-- ============================================================
-- 016: Security Hardening — Token Revocation & OTP Attempt Lockout
-- Idempoten untuk mysql2 (multipleStatements: true)
-- ============================================================

-- 1. Kolom token_version pada users untuk revokasi JWT server-side (logout, ganti password, ubah role/status)
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'token_version'),
  'ALTER TABLE users ADD COLUMN token_version INT UNSIGNED NOT NULL DEFAULT 1 AFTER aktif',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Kolom otp_attempts pada users untuk pembatasan percobaan gagal OTP per akun
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'otp_attempts'),
  'ALTER TABLE users ADD COLUMN otp_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER otp_expires_at',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
