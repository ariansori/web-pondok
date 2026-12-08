USE alfatich_db;

-- ============================================================
-- 006: Konten halaman per-lembaga
-- ============================================================
-- Menambah 3 kolom untuk halaman /lembaga/<singkatan>:
--   kegiatan         : daftar kegiatan, satu per baris
--   galeri           : URL gambar, satu per baris
--   info_pendaftaran : poin informasi pendaftaran, satu per baris
-- Idempoten: kolom dicek lewat INFORMATION_SCHEMA sebelum ditambah.

SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lembaga' AND COLUMN_NAME = 'kegiatan'),
  'ALTER TABLE lembaga ADD COLUMN kegiatan TEXT NULL AFTER kurikulum',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lembaga' AND COLUMN_NAME = 'galeri'),
  'ALTER TABLE lembaga ADD COLUMN galeri TEXT NULL AFTER kegiatan',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lembaga' AND COLUMN_NAME = 'info_pendaftaran'),
  'ALTER TABLE lembaga ADD COLUMN info_pendaftaran TEXT NULL AFTER galeri',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- ── Isi konten awal (hanya bila kolom masih kosong, agar tidak menimpa editan admin) ──

UPDATE lembaga SET
kegiatan = 'Halaqah tahfidz harian ba''da Shubuh dan Maghrib (target 30 Juz)\nSorogan tajwid dan makharijul huruf per santri\nSetoran hafalan (ziyadah) dan muraja''ah berpasangan\nImtihan hafalan tiap semester\nHaflah Khotmil Qur''an dan wisuda tahfidz tahunan\nDauroh Qira''ah Sab''ah bersama qari bersanad',
galeri = '/images/lembaga/maq-1.jpg\n/images/lembaga/maq-2.jpg\n/images/lembaga/maq-3.jpg',
info_pendaftaran = 'Terbuka untuk santri putra dan putri usia 9-15 tahun\nTes penempatan: membaca Al-Qur''an (tajwid dan makharijul huruf)\nTarget minimal 5 Juz per tahun ajaran\nBiaya pendaftaran Rp 150.000 (sekali bayar)\nSyahriah Rp 175.000 per bulan\nGelombang baru dibuka setiap Juli dan Januari'
WHERE singkatan = 'MAQ' AND (kegiatan IS NULL OR kegiatan = '');

UPDATE lembaga SET
kegiatan = 'Bandongan kitab kuning ba''da Isya (Fathul Qarib, Ummul Barahin)\nSorogan Nahwu-Sharaf (Jurumiyah, Alfiyah) tiap pagi\nBahtsul Masail santri tiap malam Jum''at\nMudzakarah bersama asatidz sekali sepekan\nImtihan diniyah akhir tahun ajaran\nPeringatan haul masyayikh dan haul pendiri pesantren',
galeri = '/images/lembaga/md-1.jpg\n/images/lembaga/md-2.jpg\n/images/lembaga/md-3.jpg',
info_pendaftaran = 'Wajib bagi seluruh santri mukim (satu paket dengan MI/MTs/MA)\nKelas mulai dari Ula, Wustha, hingga Ulya\nPenempatan kelas berdasarkan tes diniyah dasar\nKitab pegangan disediakan pondok tanpa biaya tambahan\nTidak ada biaya terpisah, sudah termasuk syahriah pondok'
WHERE singkatan = 'MD' AND (kegiatan IS NULL OR kegiatan = '');

UPDATE lembaga SET
kegiatan = 'Belajar sambil bermain dengan pendekatan sentra\nHafalan Juz Amma dan doa harian dengan lagu\nPraktik wudhu, shalat, dan adab Islami\nManasik haji cilik dan market day tahunan\nPentas seni Islami akhir tahun\nKunjungan edukatif (outing class) sekali per semester',
galeri = '/images/lembaga/ra-1.jpg\n/images/lembaga/ra-2.jpg\n/images/lembaga/ra-3.jpg',
info_pendaftaran = 'Usia minimal 4 tahun per 1 Juli tahun berjalan\nKuota terbatas 40 santri per angkatan\nMembawa fotokopi Akta Kelahiran dan Kartu Keluarga\nTes observasi ringan (kesiapan belajar dan motorik)\nBiaya pendaftaran Rp 100.000\nSyahriah Rp 125.000 per bulan (5 hari sekolah)'
WHERE singkatan = 'RA' AND (kegiatan IS NULL OR kegiatan = '');
