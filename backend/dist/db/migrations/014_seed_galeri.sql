USE alfatich_db;

-- ============================================================
-- 014: Seed sampel awal galeri foto & video kegiatan jika kosong
-- ============================================================

INSERT INTO galeri (judul, deskripsi, tipe, url, thumbnail, kategori, tanggal)
SELECT * FROM (
  SELECT 
    'Haflah Akhirussanah & Wisuda Santri' AS judul,
    'Pelepasan dan wisuda kelulusan santri jenjang Diniyah, Madrasah Aliyah, dan Tahfidzul Qur\'an Pondok Pesantren Al-Fatich.' AS deskripsi,
    'foto' AS tipe,
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80' AS url,
    'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80' AS thumbnail,
    'Wisuda' AS kategori,
    '2026-05-12' AS tanggal
  UNION ALL
  SELECT 
    'Khataman Al-Qur\'an 30 Juz Bil Ghoib Santri MAQ',
    'Ujian tasmi\' dan prosesi khataman Al-Qur\'an 30 juz sekali duduk santri Madrasah Al-Qur\'an (MAQ).',
    'foto',
    'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    'Akademik',
    '2026-04-20'
  UNION ALL
  SELECT 
    'Kajian Turats Kitab Fathul Qorib & Arbain Nawawi',
    'Kegiatan pengajian rutin sorogan dan bandongan kitab fiqih bersama para asatidz dan dewan pengasuh.',
    'foto',
    'https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80',
    'Kajian',
    '2026-03-15'
  UNION ALL
  SELECT 
    'Peringatan Maulid Nabi Muhammad SAW & Gema Sholawat',
    'Gema sholawat dan pembacaan Diba\'iyyah dalam rangka memperingati Maulid Nabi Muhammad SAW bersama santri dan alumni.',
    'video',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://images.unsplash.com/photo-1519817650390-64a93db51149?w=1200&auto=format&fit=crop&q=80',
    'Kegiatan',
    '2026-02-18'
  UNION ALL
  SELECT 
    'Musabaqah Qira\'atil Kutub (MQK) Tingkat Jawa Timur',
    'Prestasi delegasi santri Al-Fatich meraih juara dalam ajang musabaqah baca kitab kuning dan hafalan nadzom.',
    'foto',
    'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1577495508048-b635879837f1?w=1200&auto=format&fit=crop&q=80',
    'Prestasi',
    '2026-01-25'
  UNION ALL
  SELECT 
    'Bakti Sosial & Gotong Royong Lingkungan Osowilangun',
    'Pengabdian santri dalam kerja bakti kebersihan dan kepedulian sosial di lingkungan masyarakat Tambak Osowilangun.',
    'foto',
    'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&auto=format&fit=crop&q=80',
    'Sosial',
    '2026-01-10'
  UNION ALL
  SELECT 
    'Fasilitas Asrama & Perpustakaan Kitab Salaf',
    'Suasana asrama yang bersih dan sarana perpustakaan santri yang mendukung iklim belajar tafaqquh fid-din.',
    'foto',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&auto=format&fit=crop&q=80',
    'Fasilitas',
    '2025-12-14'
  UNION ALL
  SELECT 
    'Khutbatul Arsy & Orientasi Santri Murid Baru',
    'Pekan orientasi pengenalan disiplin kepesantrenan dan pembekalan nilai-nilai keikhlasan bagi santri baru.',
    'video',
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    'https://images.unsplash.com/photo-1511632765486-a01980e01a18?w=1200&auto=format&fit=crop&q=80',
    'PSMB',
    '2025-07-20'
) AS tmp
WHERE (SELECT COUNT(*) FROM galeri) = 0;
