USE alfatich_db;

-- ── Users & Admin Authentication Table ──
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama VARCHAR(200) NOT NULL,
  email VARCHAR(200) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'admin') NOT NULL DEFAULT 'admin',
  email_verified BOOLEAN DEFAULT TRUE,
  two_factor_enabled BOOLEAN DEFAULT TRUE,
  otp_code VARCHAR(10) NULL,
  otp_expires_at TIMESTAMP NULL,
  reset_token VARCHAR(255) NULL,
  reset_token_expires TIMESTAMP NULL,
  aktif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ── Seed Initial Superadmin & Admin ──
-- Password default kedua akun: '@Alfatich1989.'
-- Hash format baru: pbkdf2$iterasi$salt$hash (PBKDF2-HMAC-SHA512, 210.000 iterasi, 64 byte).
-- Ganti password ini setelah login pertama.
INSERT INTO users (nama, email, password, role, email_verified, two_factor_enabled, aktif)
VALUES 
(
  'Super Admin Al-Fatich', 
  'pondokputraaf@gmail.com', 
  'pbkdf2$210000$a2d859c597c5e31a6bd599fbb0d4aeab$e8262d13149839f6cdbf1cb292f6ab590e59c0a6fae09d3136357f54391cdfd4bf5d324221931cf4c67f050f689a4f7a53bba4f2a6b59d0310feedf91d40b19b', 
  'superadmin', 
  TRUE, 
  TRUE, 
  TRUE
),
(
  'Admin Redaksi Konten', 
  'admin@alfatich.ponpes.id', 
  'pbkdf2$210000$a2d859c597c5e31a6bd599fbb0d4aeab$e8262d13149839f6cdbf1cb292f6ab590e59c0a6fae09d3136357f54391cdfd4bf5d324221931cf4c67f050f689a4f7a53bba4f2a6b59d0310feedf91d40b19b', 
  'admin', 
  TRUE, 
  TRUE, 
  TRUE
)
ON DUPLICATE KEY UPDATE 
  nama = VALUES(nama),
  role = VALUES(role),
  aktif = VALUES(aktif);
