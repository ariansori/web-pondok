USE alfatich_db;

-- Lanjutan seed konten halaman per-lembaga (MI, MTs, MA).
-- Hanya mengisi bila kolom masih kosong agar editan admin tidak tertimpa.

UPDATE lembaga SET
kegiatan = 'Pembiasaan shalat berjamaah dan tadarus pagi\nTahfidz Juz Amma hingga Juz 5 secara bertahap\nPraktik ibadah dan bimbingan akhlaq harian\nEkstrakurikuler: kaligrafi, hadrah, pramuka, futsal\nPekan Literasi dan lomba sains madrasah\nStudy tour dan kunjungan museum edukatif',
galeri = '/images/lembaga/mi-1.jpg\n/images/lembaga/mi-2.jpg\n/images/lembaga/mi-3.jpg',
info_pendaftaran = 'Usia minimal 6 tahun per 1 Juli tahun berjalan\nMengikuti tes baca Al-Qur''an dan wawancara wali\nRombel maksimal 28 santri\nSeragam dan buku panduan disediakan madrasah\nBiaya pendaftaran Rp 125.000\nSyahriah Rp 150.000 per bulan'
WHERE singkatan = 'MI' AND (kegiatan IS NULL OR kegiatan = '');

UPDATE lembaga SET
kegiatan = 'Kajian kitab Jurumiyah dan Fathul Qarib dasar\nPendalaman Bahasa Arab dan Bahasa Inggris\nPraktikum IPA di laboratorium madrasah\nBahtsul Masail dan latihan pidato tiga bahasa\nEkstrakurikuler: banjari, paskibra, tahfidz, robotik\nProgram mukim asrama bagi santri luar kota',
galeri = '/images/lembaga/mts-1.jpg\n/images/lembaga/mts-2.jpg\n/images/lembaga/mts-3.jpg',
info_pendaftaran = 'Terbuka bagi lulusan MI/SD sederajat\nPilihan mukim asrama atau non-mukim (pulang harian)\nTes penempatan: Al-Qur''an, diniyah dasar, dan matematika\nBiaya pendaftaran Rp 150.000\nSyahriah Rp 200.000 per bulan (non-mukim)\nSyahriah mukim Rp 550.000 per bulan termasuk konsumsi'
WHERE singkatan = 'MTs' AND (kegiatan IS NULL OR kegiatan = '');

UPDATE lembaga SET
kegiatan = 'Pendalaman kitab turats lanjutan (Alfiyah, Fathul Mu''in)\nProgram peminatan IPA, IPS, dan Keagamaan\nBimbingan riset ilmiah dan karya tulis santri\nPersiapan intensif masuk PTKIN dan PTN\nLatihan khutbah Jum''at dan kepemimpinan organisasi\nMagang mengajar di lembaga diniyah pondok',
galeri = '/images/lembaga/ma-1.jpg\n/images/lembaga/ma-2.jpg\n/images/lembaga/ma-3.jpg',
info_pendaftaran = 'Terbuka bagi lulusan MTs/SMP sederajat\nWajib mukim di asrama pondok\nTes penempatan: Al-Qur''an, diniyah, dan potensi akademik\nPilihan peminatan: IPA, IPS, atau Keagamaan\nBiaya pendaftaran Rp 175.000\nSyahriah mukim Rp 600.000 per bulan termasuk konsumsi'
WHERE singkatan = 'MA' AND (kegiatan IS NULL OR kegiatan = '');
