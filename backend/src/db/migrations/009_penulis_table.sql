USE alfatich_db;

-- ============================================================
-- 009: Tabel Penulis Artikel & Relasi dengan Artikel
-- ============================================================

-- 1. Buat tabel penulis jika belum ada
CREATE TABLE IF NOT EXISTS penulis (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama VARCHAR(200) NOT NULL UNIQUE,
  peran VARCHAR(200) DEFAULT 'Dewan Asatidz & Pengajar',
  bio TEXT,
  foto_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. Inisialisasi seed penulis awal
INSERT INTO penulis (nama, peran, bio, foto_url) VALUES
('Ust. Ahmad Fauzan, Lc.', 'Pengajar Madrasah Al-Qur''an & Diniyah', 'Lulusan Fakultas Ushuluddin dengan sanad Al-Qur''an bersambung hingga Rasulullah SAW. Pengampu kajian tafsir dan tajwid di PP Al-Fatich.', '/images/asatidz-1.jpg'),
('KH. Ali Tamam', 'Pendiri & Pengasuh Utama PP Al-Fatich', 'Ulama kharismatik yang mendirikan PP Salafi Al-Fatich sejak 1988, senantiasa berkhidmah mendidik ribuan santri dengan keteladanan akhlaq salafus sholih.', '/images/asatidz-2.jpg'),
('Ny. Hj. Maknah (Pengasuh)', 'Pengasuh Pondok Putri PP Al-Fatich', 'Pendamping setia perjuangan pesantren, membina karakter dan akhlaq santriwati dalam keseharian asrama pondok.', '/images/asatidz-3.jpg'),
('Dewan Asatidz PP Al-Fatich', 'Dewan Guru & Pengajar', 'Kolektif para asatidz dan alumni senior yang berdedikasi dalam transmisi keilmuan kitab turats dan bimbingan rohani santri.', NULL)
ON DUPLICATE KEY UPDATE peran = VALUES(peran);

-- 3. Tambah kolom penulis_id di tabel artikel jika belum ada
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'artikel' AND COLUMN_NAME = 'penulis_id'),
  'ALTER TABLE artikel ADD COLUMN penulis_id INT NULL AFTER penulis',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 4. Sinkronisasikan artikel lama dengan penulis_id
UPDATE artikel a
JOIN penulis p ON a.penulis = p.nama
SET a.penulis_id = p.id
WHERE a.penulis_id IS NULL;
