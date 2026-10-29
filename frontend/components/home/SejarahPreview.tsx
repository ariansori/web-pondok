'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { fetchProfil, fetchSejarah, getMediaUrl } from '@/lib/api';

/**
 * Buat ringkasan/excerpt singkat dari teks deskripsi lengkap untuk tampilan section beranda
 */
function getExcerpt(text: string, maxLength = 360): string {
  if (!text) return '';
  // Bersihkan tag markdown agar teks preview tampil bersih
  const plain = text
    .replace(/^##+\s+[^\n]+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/^[-*]\s+/gm, '')
    .trim();

  const firstParagraph = plain.split('\n\n')[0] || plain;
  if (firstParagraph.length <= maxLength) {
    return firstParagraph;
  }
  return firstParagraph.slice(0, maxLength).trim() + '...';
}

export function ProfilPreview() {
  const [deskripsi, setDeskripsi] = useState('');
  const [foto, setFoto] = useState('');
  const [tahunBerdiri, setTahunBerdiri] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchProfil(), fetchSejarah()])
      .then(([profil, sejarahList]) => {
        if (cancelled) return;
        if (profil?.sejarah_deskripsi) {
          setDeskripsi(profil.sejarah_deskripsi);
        }
        if (profil?.sejarah_foto) {
          setFoto(profil.sejarah_foto);
        }
        if (profil?.tahun_berdiri) {
          const t = parseInt(profil.tahun_berdiri, 10);
          if (!isNaN(t)) setTahunBerdiri(t);
        } else if (sejarahList && sejarahList.length > 0) {
          const minYear = Math.min(...sejarahList.map((s) => s.tahun));
          if (minYear && isFinite(minYear)) setTahunBerdiri(minYear);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const excerpt = useMemo(() => getExcerpt(deskripsi), [deskripsi]);
  const tahunMengabdi = tahunBerdiri ? Math.max(1, new Date().getFullYear() - tahunBerdiri) : null;

  if (loading) {
    return (
      <section
        id="sejarah"
        className="pt-16 pb-20 lg:pt-20"
        style={{ background: 'var(--color-off-white)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-pulse space-y-4">
              <div className="h-6 w-32 bg-gray-200 rounded-full" />
              <div className="h-10 w-3/4 bg-gray-200 rounded-xl" />
              <div className="h-32 w-full bg-gray-200 rounded-2xl" />
            </div>
            <div className="animate-pulse">
              <div className="w-full h-[380px] bg-gray-200 rounded-3xl" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!deskripsi && !foto) {
    return null;
  }

  return (
    <section
      id="sejarah"
      className="pt-16 pb-20 lg:pt-20"
      style={{ background: 'var(--color-off-white)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* ── Left: Text ── */}
          <div>
            <span className="badge-green mb-4 inline-block">Profil Pesantren</span>
            <h2 className="section-title mb-4">
              Sejarah Singkat
              <br />
              <span
                className="text-gradient-green"
                style={{ WebkitTextFillColor: 'var(--color-green-primary)' }}
              >
                PP. Al-Fatich Surabaya
              </span>
            </h2>
            <div className="divider-green mb-6" />
            <p className="section-subtitle mb-8 whitespace-pre-line leading-relaxed text-justify">
              {excerpt}
            </p>
            <Link href="/profil/sejarah" className="btn-green inline-flex items-center gap-1.5">
              Baca Selengkapnya <ChevronRight size={16} />
            </Link>
          </div>

          {/* ── Right: Gambar ── */}
          {foto && (
            <div className="relative">
              <div className="rounded-3xl overflow-hidden shadow-xl border border-gray-100 bg-emerald-950/20">
                <img
                  src={getMediaUrl(foto)}
                  alt="Perjalanan Pondok Pesantren Al-Fatich"
                  className="w-full h-[420px] object-cover"
                />
              </div>

              {/* Floating badge */}
              {tahunBerdiri && (
                <div className="absolute -bottom-6 -left-6 bg-white rounded-2xl shadow-xl border border-gray-100 px-6 py-4 flex items-center gap-4">
                  <div className="text-3xl font-extrabold" style={{ color: 'var(--color-green-primary)' }}>
                    {tahunBerdiri}
                  </div>
                  <div>
                    <p className="text-gray-900 font-semibold text-sm leading-tight">Sejak Berdiri</p>
                    <p className="text-gray-500 text-xs">{tahunMengabdi}+ Tahun Mengabdi</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}