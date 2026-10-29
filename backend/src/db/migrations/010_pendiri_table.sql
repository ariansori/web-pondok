USE alfatich_db;

-- ============================================================
-- 010: Tabel Pendiri & Pengasuh PP Al-Fatich
-- ============================================================

CREATE TABLE IF NOT EXISTS pendiri (
  id INT PRIMARY KEY AUTO_INCREMENT,
  nama VARCHAR(250) NOT NULL,
  gelar VARCHAR(150) DEFAULT 'Pendiri & Pengasuh',
  jabatan VARCHAR(200) DEFAULT 'Pengasuh PP Al-Fatich',
  periode VARCHAR(100) DEFAULT 'Pendiri sejak 1988',
  tempat_tanggal_lahir VARCHAR(200) NULL,
  foto_url VARCHAR(500) NULL,
  bio_singkat TEXT NULL,
  riwayat_pendidikan TEXT NULL,
  perjuangan TEXT NULL,
  visi_misi TEXT NULL,
  kutipan TEXT NULL,
  sort_order INT DEFAULT 0,
  aktif BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Seed 2 Pendiri Utama PP Al-Fatich
INSERT INTO pendiri (
  id, nama, gelar, jabatan, periode, tempat_tanggal_lahir, foto_url,
  bio_singkat, riwayat_pendidikan, perjuangan, visi_misi, kutipan, sort_order, aktif
) VALUES
(
  1,
  'KH. Ali Tamam bin Mu''abih. Abdul Mu''in',
  'Pendiri & Pengasuh Utama',
  'Pengasuh Pondok Pesantren Al-Fatich',
  'Pendiri sejak 1988',
  'Tambak Osowilangun, Surabaya',
  NULL,
  'KH. Ali Tamam bin Mu''abih. Abdul Mu''in adalah seorang ulama kharismatik yang mendedikasikan seluruh hidupnya untuk pendidikan Islam. Beliau lahir dan besar di lingkungan pesantren, sehingga semangat keilmuan Islam telah mengakar dalam dirinya sejak kecil.',
  'Mengenyam pendidikan salaf di berbagai pesantren terkemuka di tanah Jawa, mendalami kitab turats, fiqih, tafsir, dan tasawuf.',
  'Pada tahun 1988, bersama sang istri tercinta Nyai Hj. Nah''ah binti Mbah H. Sa''id, beliau mendirikan Pondok Pesantren Al-Fatich di Tambak Osowilangun V/10 Kecamatan Benowo Kota Surabaya. Diawali dengan 8 santri generasi pertama, pesantren ini tumbuh menjadi lembaga pendidikan Islam yang terpercaya dan disegani.',
  'Beliau berkomitmen menjadikan Al-Fatich sebagai pesantren salafi yang tidak hanya mewarisi tradisi keilmuan Islam klasik melalui kajian kitab kuning, tetapi juga mempersiapkan santri untuk menghadapi tantangan zaman modern dengan wawasan yang luas dan akhlaq yang mulia.',
  'Tekun dalam Bertafaqquh fid-Din, Amanah dalam Berkhidmah dan Teguh dalam Perjuangan Agama dan Bangsa.',
  1,
  TRUE
),
(
  2,
  'Nyai Hj. Nah''ah binti Mbah H. Sa''id',
  'Pendiri & Pengasuh Pondok Putri',
  'Pembina Asrama Santriwati PP Al-Fatich',
  'Pendiri sejak 1988',
  'Tambak Osowilangun, Surabaya',
  NULL,
  'Nyai Hj. Nah''ah binti Mbah H. Sa''id adalah sosok ibunda teladan yang setia mendampingi perjuangan KH. Ali Tamam sejak awal perintisan pesantren. Beliau dikenal penuh kasih sayang, tawadhu'', dan mengayomi santriwati bagaikan anak kandung sendiri.',
  'Pendidikan kultur pesantren salaf putri, bimbingan akhlaq karimah, tahsin Al-Qur''an, dan adab an-nisa.',
  'Turut serta secara langsung dalam meletakkan pondasi berdirinya PP Al-Fatich pada tahun 1988. Bersama KH. Ali Tamam, beliau mengurus kebutuhan santri generasi awal dengan segala kesederhanaan dan keikhlasan hingga pondok berkembang pesat.',
  'Menanamkan nilai-nilai keibuan, kesucian hati, ketertiban ibadah harian, serta melahirkan generasi santriwati yang sholihah, mandiri, dan berakhlak mulia di tengah masyarakat.',
  'Keikhlasan dalam berkhidmah dan kesabaran dalam mendidik adalah kunci utama menggapai ridha Allah dan keberkahan hidup.',
  2,
  TRUE
)
ON DUPLICATE KEY UPDATE
  nama = VALUES(nama),
  gelar = VALUES(gelar),
  jabatan = VALUES(jabatan),
  periode = VALUES(periode);
