'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { fetchLembaga, LembagaItem } from '@/lib/api';

type Lembaga = {
  id: string;
  nama: string;
  singkatan: string;
  kategori: 'Dloruriyat' | 'Hajiyat';
  desc: string;
  gambar: string;
  href: string;
};

// Taruh foto di: public/images/lembaga/{singkatan-huruf-kecil}.jpg
// Rekomendasi ukuran: 800x500 px (rasio 16:10)
const DEFAULT_LEMBAGA: Lembaga[] = [
  {
    id: 'mq',
    nama: "Madrasah Al-Qur'an",
    singkatan: 'MAQ',
    kategori: 'Dloruriyat',
    desc: "Program hafalan Al-Qur'an 30 juz dengan metode talaqqi bersanad.",
    gambar: '/images/lembaga/maq.jpg',
    href: '/lembaga',
  },
  {
    id: 'md',
    nama: 'Madrasah Diniyah',
    singkatan: 'MD',
    kategori: 'Dloruriyat',
    desc: 'Kajian kitab kuning secara sistematis dan mendalam untuk memahami ilmu agama.',
    gambar: '/images/lembaga/md.jpg',
    href: '/lembaga',
  },
  {
    id: 'ra',
    nama: 'Raudhatul Athfal',
    singkatan: 'RA',
    kategori: 'Hajiyat',
    desc: 'Pendidikan anak usia dini Islami yang menyenangkan dan stimulatif.',
    gambar: '/images/lembaga/ra.jpg',
    href: '/lembaga',
  },
  {
    id: 'mi',
    nama: 'Madrasah Ibtidaiyah',
    singkatan: 'MI',
    kategori: 'Hajiyat',
    desc: 'Setingkat SD dengan kurikulum terpadu agama dan ilmu pengetahuan.',
    gambar: '/images/lembaga/mi.jpg',
    href: '/lembaga',
  },
  {
    id: 'mts',
    nama: 'Madrasah Tsanawiyah',
    singkatan: 'MTs',
    kategori: 'Hajiyat',
    desc: 'Setingkat SMP dengan pendalaman kitab kuning dan ilmu modern.',
    gambar: '/images/lembaga/mts.jpg',
    href: '/lembaga',
  },
  {
    id: 'ma',
    nama: 'Madrasah Aliyah',
    singkatan: 'MA',
    kategori: 'Hajiyat',
    desc: 'Setingkat SMA dengan persiapan menuju perguruan tinggi berkualitas.',
    gambar: '/images/lembaga/ma.jpg',
    href: '/lembaga',
  },
];

function LembagaCard({ item }: { item: Lembaga }) {
  const [imgError, setImgError] = useState(false);

  return (
    <Link
      href={item.href}
      className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all duration-300"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
        {!imgError ? (
          <img
            src={item.gambar}
            alt={`Gedung ${item.nama}`}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          // Placeholder jika foto belum tersedia
          <div
            className="w-full h-full flex items-center justify-center"
            style={{ background: 'var(--color-off-white)' }}
          >
            <span
              className="text-5xl font-bold tracking-wide"
              style={{ color: 'var(--color-green-primary)', opacity: 0.25 }}
            >
              {item.singkatan}
            </span>
          </div>
        )}

        {/* Label singkatan */}
        <span className="absolute top-3 left-3 bg-white/95 text-gray-900 text-xs font-bold tracking-wide px-2.5 py-1 rounded-md shadow-sm">
          {item.singkatan}
        </span>
      </div>

      {/* Konten */}
      <div className="flex flex-col flex-1 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
          {item.kategori}
        </p>
        <h3 className="text-lg font-bold text-gray-900 mb-2 transition-colors group-hover:text-[var(--color-green-primary)]">
          {item.nama}
        </h3>
        <p className="text-sm text-gray-500 leading-relaxed mb-5 line-clamp-3">{item.desc}</p>

        <span
          className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold"
          style={{ color: 'var(--color-green-primary)' }}
        >
          Selengkapnya
          <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
        </span>
      </div>
    </Link>
  );
}

export function LembagaCards() {
  const [lembagaList, setLembagaList] = useState<Lembaga[]>(DEFAULT_LEMBAGA);

  useEffect(() => {
    fetchLembaga()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          const mapped: Lembaga[] = data.map((item: LembagaItem, i: number) => {
            const fallback = DEFAULT_LEMBAGA[i % DEFAULT_LEMBAGA.length];
            const singkatan =
              item.singkatan ||
              item.nama
                .split(' ')
                .map((w) => w[0])
                .join('');
            const anyItem = item as any;

            return {
              id: String(item.id),
              nama: item.nama,
              singkatan,
              kategori: item.kategori === 'dloruriyat' ? 'Dloruriyat' : 'Hajiyat',
              desc: item.deskripsi || fallback.desc,
              // Pakai foto dari API kalau ada, kalau tidak pakai file lokal berdasarkan singkatan
              gambar:
                anyItem.gambar ||
                anyItem.foto ||
                anyItem.image ||
                `/images/lembaga/${singkatan.toLowerCase()}.jpg`,
              href: `/lembaga/${singkatan.toLowerCase()}`,
            };
          });
          setLembagaList(mapped);
        }
      })
      .catch(() => { });
  }, []);

  return (
    <section id="lembaga-preview" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="badge-gold mb-4 inline-block">Unit Pendidikan</span>
            <h2 className="section-title mb-4">Lembaga Pendidikan Al-Fatich</h2>
            <p className="section-subtitle">
              Dua program utama, yaitu <strong>Dloruriyat</strong> (kebutuhan primer keislaman) dan{' '}
              <strong>Hajiyat</strong> (pendidikan formal), dirancang untuk mencetak generasi yang
              unggul dalam ilmu agama sekaligus siap menghadapi tantangan zaman.
            </p>
          </div>

          <Link
            href="/lembaga"
            className="inline-flex items-center gap-1.5 text-sm font-semibold shrink-0 hover:underline underline-offset-4"
            style={{ color: 'var(--color-green-primary)' }}
          >
            Lihat semua lembaga <ArrowUpRight size={16} />
          </Link>
        </div>

        {/* Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {lembagaList.map((item) => (
            <LembagaCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </section>
  );
}