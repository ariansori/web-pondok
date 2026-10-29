USE alfatich_db;

-- ============================================================
-- 008: Menambahkan kolom foto_url di tabel sejarah & seed profil sejarah lengkap
-- ============================================================

-- 1. Tambah kolom foto_url di tabel sejarah jika belum ada
SET @sql := IF(
  (SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'sejarah' AND COLUMN_NAME = 'foto_url'),
  'ALTER TABLE sejarah ADD COLUMN foto_url VARCHAR(500) NULL AFTER deskripsi',
  'DO 0'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 2. Inisialisasi default narasi lengkap (dengan formatting markdown) dan foto sejarah di tabel profil
INSERT INTO profil (key_name, value) VALUES
('sejarah_deskripsi', 'Seiring dengan perkembangan zaman yang semakin pesat, kebutuhan manusia yang semakin banyak dan kompleks termasuk kebutuhan akan pendidikan, maka dunia pendidikan dituntut harus mampu menjawab semua kebutuhan tersebut. Diantara lembaga pendidikan yang siap menghadapi tuntutan zaman saat ini adalah Pondok Pesantren Al Fatich yang didirikan oleh KH. Ali Taman Abdul Mu''in diatas area tanah seluas 5 hektar yang akan menjadi kebanggaan untuk perkembangan pendidikan di masa depan.

Melihat sisi letak geografisnya, Pondok Pesantren Al Fatich terletak di wilayah strategis yakni dipinggir jalan raya protokoler yang menghubungkan antara kota Surabaya dan Gresik. Pondok Pesantren Al Fatich akan terus menerus tiada henti untuk melakukan inovasi dan peningkatan mutu disegala bidang, terutama dalam permasalahan ilmu Diniyah (agama) dan ilmu Al Qur''an agar dapat mengikuti perkembangan zaman serta akan terus berusaha memenuhi tuntutan yang berkembang di masyarakat, baik berupa kegiatan belajar mengajar (KBM) maupun sarana prasarana penunjang yang dibutuhkan oleh santri.

Pondok Pesantren Al Fatich hadir ditengah-tengah kita, untuk ikut serta menyiapkan santri menjadi muslim yang berakhlakul karimah dan berpegang teguh pada ajaran Ahlus Sunnah Wal Jama''ah serta mempunyai keahlian yang mampu menjawab tantangan zaman. Pondok pesantren mempunyai peran yang besar dalam mencerdaskan anak bangsa melalui pendidikan agama, sebuah lembaga pendidikan yang keberadaannya jauh sebelum Indonesia merdeka. Pondok pesantren lahir berbarengan dengan sejarah awal dakwah Islam di Indonesia khususnya di pulau Jawa.

## Dua Kategori Unit Pendidikan

Sebagai lembaga pendidikan, Pondok Pesantren Al-Fatich memiliki dua kategori unit pendidikan, yakni:

### 1. Dloruriyat (Keniscayaan)
Terdiri dari lembaga Madrasah Al-Qur''an dan Madrasah Diniyah.

- **Madrasah Al-Qur''an** adalah lembaga pendidikan yang mempelajari tata cara baca tulis Al-Qur''an yang baik dan benar menggunakan metode Yanbu''a dengan program unggulan Tahfidzul Qur''an. Dari lembaga ini diharapkan para santri dapat memahami dan mengamalkan cara baca dan tulis Al-Qur''an yang tepat.
- **Madrasah Diniyah** adalah lembaga pendidikan keagamaan di luar sekolah formal yang mempelajari dan mendalami ilmu-ilmu keislaman mulai dari fiqih, nahwu, shorof, dan lainnya melalui kitab-kitab ulama salaf dengan program sorogan, syawir/musyawarah, halaqoh, dan bahtsul masa''il.

### 2. Hajiyat (Penopang)
Terdiri dari lembaga formal, antara lain MI, MTs, dan MA.

- **Pendidikan Formal** adalah jalur pendidikan yang terstruktur dan berjenjang, terdiri dari pendidikan anak usia dini, pendidikan dasar, dan pendidikan menengah (MI, MTs, MA) yang mengombinasikan kurikulum Kemenag dengan wawasan sains umum.

Dalam dunia pesantren tidak sekedar diajarkan tentang pengetahuan keislaman ataupun umum, melainkan juga didukung dengan pengembangan potensi kemampuan santri melalui ekstrakurikuler seperti Al-Banjari, Kaligrafi, Qiro''atul Qur''an, hingga teknologi digital guna menjawab tantangan zaman.'),
('sejarah_foto', '/images/sejarah-milestone.jpg'),
('sejarah_ebook_url', 'https://drive.google.com/file/d/1N7VyLeAr2Vg0wwpzpN1YOFl3MYM1wTqo/view?usp=sharing')
ON DUPLICATE KEY UPDATE value = VALUES(value);

-- 3. Pastikan data milestone sejarah lengkap di tabel sejarah (idempoten dengan ID eksplisit)
INSERT INTO sejarah (id, tahun, judul, deskripsi, sort_order, foto_url) VALUES
(1, 1988, 'Pendirian PP Al-Fatich', 
 'PP Al-Fatich didirikan oleh KH. Ali Tamam bin Mu''abih. Abdul Mu''in bersama istri Nyai Hj. Nah''ah binti Mbah H. Sa''id. Berlokasi di Tambak Osowilangun V/10 Kec. Benowo Kota Surabaya. Santri generasi pertama berjumlah 8 anak.', 
 1, '/images/sejarah-milestone.jpg'),
(2, 1990, 'Pembukaan Madrasah Diniyah', 
 'Dibuka program Madrasah Diniyah resmi untuk mengkaji kitab-kitab turats secara sistematis dengan metode sorogan dan bandongan.', 
 2, NULL),
(3, 1995, 'Berdirinya Madrasah Al-Qur''an', 
 'Program Tahfidz Al-Qur''an secara resmi dimulai dengan metode talaqqi berlisensi sanad terpercaya yang bersambung hingga Rasulullah SAW.', 
 3, NULL),
(4, 2000, 'Pembukaan RA dan MI Al-Fatich', 
 'Merespons kebutuhan masyarakat akan pendidikan formal Islami, dibuka Raudhatul Athfal dan Madrasah Ibtidaiyah Al-Fatich.', 
 4, NULL),
(5, 2005, 'Berdirinya MTs Al-Fatich', 
 'Madrasah Tsanawiyah Al-Fatich resmi berdiri sebagai kelanjutan MI, memberikan pendidikan terpadu agama dan umum setingkat SMP.', 
 5, NULL),
(6, 2010, 'Pembukaan MA Al-Fatich', 
 'Madrasah Aliyah Al-Fatich dibuka untuk melengkapi jenjang pendidikan formal hingga setingkat SMA.', 
 6, NULL),
(7, 2015, 'Pengembangan Infrastruktur', 
 'Pembangunan asrama baru, gedung madrasah modern, dan masjid jami'' yang megah untuk menampung semakin banyak santri.', 
 7, '/images/sejarah-gedung-alfatich.jpg'),
(8, 2020, 'Digitalisasi Pesantren', 
 'PP Al-Fatich mulai mengadopsi teknologi digital dalam sistem administrasi, pembelajaran, dan komunikasi pesantren.', 
 8, NULL),
(9, 2024, 'Peringatan 36 Tahun', 
 'Merayakan 36 tahun perjalanan pesantren dengan ribuan alumni yang tersebar di seluruh Indonesia dan mancanegara.', 
 9, NULL)
ON DUPLICATE KEY UPDATE 
  tahun = VALUES(tahun),
  judul = VALUES(judul),
  deskripsi = VALUES(deskripsi),
  sort_order = VALUES(sort_order),
  foto_url = IF(foto_url IS NULL OR foto_url = '', VALUES(foto_url), foto_url);
