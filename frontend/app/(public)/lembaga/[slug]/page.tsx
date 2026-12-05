'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronRight,
  CheckCircle2,
  CalendarDays,
  ImageIcon,
  ClipboardList,
  ArrowRight,
  Phone,
  AlertCircle,
  Sparkles,
  Building2,
} from 'lucide-react';
import { fetchLembagaBySlug, fetchLembaga, toLines, LembagaItem } from '@/lib/api';
import { getLembagaTheme, toSlug } from '@/lib/lembagaTheme';
import { WHATSAPP_ADMIN } from '@/lib/constants';
import { getWhatsAppUrl } from '@/lib/utils';

/** Fallback ikon/tekstur bila URL gambar galeri belum tersedia. */
function GalleryTile({ src, alt, singkatan, color }: { src: string; alt: string; singkatan: string; color: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className="w-full h-full flex items-center justify-center"
        style={{ background: `${color}12` }}
      >
        <span className="text-2xl font-black tracking-wide" style={{ color, opacity: 0.3 }}>
          {singkatan}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  );
}

export default function LembagaDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = String(params?.slug ?? '');

  const [lembaga, setLembaga] = useState<LembagaItem | null>(null);
  const [lainnya, setLainnya] = useState<LembagaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchLembagaBySlug(slug)
      .then((data) => {
        if (cancelled) return;
        if (!data) {
          setNotFound(true);
          return;
        }
        setLembaga(data);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // Lembaga lain untuk navigasi antar-halaman
    fetchLembaga()
      .then((list) => {
        if (!cancelled) setLainnya(list);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
        <div className="h-72 sm:h-80 animate-pulse" style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <div className="h-32 bg-white rounded-3xl animate-pulse border border-gray-100" />
          <div className="h-64 bg-white rounded-3xl animate-pulse border border-gray-100" />
        </div>
      </div>
    );
  }

  if (notFound || !lembaga) {
    return (
      <div className="pt-28 md:pt-36 min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--color-off-white)' }}>
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center max-w-md">
          <AlertCircle size={40} className="text-[#52665A] mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Lembaga tidak ditemukan</h1>
          <p className="text-sm text-gray-600 mb-6">
            Halaman untuk &ldquo;{slug}&rdquo; tidak tersedia. Silakan pilih lembaga dari navigasi.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition-colors"
          >
            Kembali ke Beranda <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    );
  }

  const theme = getLembagaTheme(lembaga.singkatan);
  const Icon = theme.icon;
  const singkatan = (lembaga.singkatan ?? '').toUpperCase();
  const kurikulum = toLines(lembaga.kurikulum);
  const kegiatan = toLines(lembaga.kegiatan);
  const galeri = toLines(lembaga.galeri);
  const infoDaftar = toLines(lembaga.info_pendaftaran);
  const kategoriLabel = lembaga.kategori === 'dloruriyat' ? 'Dloruriyat (Utama)' : 'Hajiyat (Formal)';

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Hero Section ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex flex-wrap items-center gap-2 text-white/60 text-xs sm:text-sm mb-6">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Lembaga</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">{singkatan || lembaga.nama}</span>
          </nav>

          <div className="flex flex-col sm:flex-row items-start gap-5 sm:gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 shadow-lg backdrop-blur-sm">
              <Icon size={34} className="text-white" />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[11px] sm:text-xs font-bold uppercase tracking-widest mb-2.5 border border-white/20">
                <Sparkles size={12} />
                {kategoriLabel}
              </span>
              <h1
                className="text-white text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight"
              >
                {lembaga.nama}
              </h1>
              {singkatan && (
                <p className="text-white/80 text-sm sm:text-base mt-2 font-medium">
                  Unit Pendidikan {singkatan} &bull; Pondok Pesantren Salafi Al-Fatich Surabaya
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Layout: Consistent max-w-7xl Width with Home & Profile ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 sm:gap-10 items-start">
          
          {/* ── Left / Main Content (2 Spans on Desktop) ── */}
          <div className="lg:col-span-2 space-y-10">
            {/* 1. Tentang Lembaga */}
            <section className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-green-700">Profil Unit</span>
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mt-1 tracking-tight">
                  Tentang {lembaga.nama}
                </h2>
              </div>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                {lembaga.deskripsi || 'Deskripsi lembaga ini belum diisi.'}
              </p>

              {kurikulum.length > 0 && (
                <div className="pt-6 border-t border-gray-100">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-green-600" />
                    Fokus Pembelajaran &amp; Kurikulum Pokok
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {kurikulum.map((k, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-gray-50/70 border border-gray-100/80 text-sm text-gray-700"
                      >
                        <CheckCircle2 size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
                        <span className="leading-snug">{k}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* 2. Kegiatan Rutin */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5">
                <CalendarDays size={22} className="text-green-700" />
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Kegiatan Rutin &amp; Pembiasaan
                </h2>
              </div>
              {kegiatan.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-8 text-sm text-gray-400 text-center">
                  Daftar kegiatan belum diisi.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-4">
                  {kegiatan.map((k, i) => (
                    <div
                      key={i}
                      className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5 flex items-start gap-3.5 hover:border-green-200 hover:shadow-md transition-all group"
                    >
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 transition-transform group-hover:scale-110"
                        style={{ background: `${theme.color}18`, color: theme.color }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <p className="text-sm text-gray-700 leading-relaxed font-medium">{k}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3. Galeri Kegiatan */}
            <section className="space-y-4">
              <div className="flex items-center gap-2.5">
                <ImageIcon size={22} className="text-green-700" />
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Dokumentasi &amp; Galeri
                </h2>
              </div>
              {galeri.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-gray-200 p-8 text-sm text-gray-400 text-center">
                  Foto galeri kegiatan belum diunggah.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {galeri.map((src, i) => (
                    <div
                      key={i}
                      className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-gray-100 bg-white shadow-sm hover:shadow-md transition-shadow"
                    >
                      <GalleryTile
                        src={src}
                        alt={`${lembaga.nama} — dokumentasi ${i + 1}`}
                        singkatan={singkatan || 'AF'}
                        color={theme.color}
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ── Right Column: Sidebar (Pendaftaran, Kontak & Lembaga Lainnya) ── */}
          <div className="space-y-8">
            {/* Box Informasi Pendaftaran & WhatsApp */}
            <div className="bg-white rounded-3xl border border-gray-100 shadow-lg shadow-green-950/5 p-6 sm:p-7 space-y-6 lg:sticky lg:top-24">
              <div className="flex items-center gap-2.5 border-b border-gray-100 pb-4">
                <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center text-green-700 shrink-0">
                  <ClipboardList size={20} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-base">Pendaftaran Santri</h3>
                  <p className="text-xs text-gray-400">Penerimaan Santri Murid Baru (PSMB)</p>
                </div>
              </div>

              {infoDaftar.length === 0 ? (
                <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                  Pendaftaran untuk unit ini dibuka sesuai kalender akademik PP Al-Fatich. Untuk informasi syarat dan jadwal, silakan hubungi narahubung pesantren.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {infoDaftar.map((info, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-700">
                      <CheckCircle2 size={15} className="text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="leading-relaxed">{info}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="space-y-2.5 pt-2 border-t border-gray-100">
                <Link
                  href="/psmb"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold shadow-md shadow-green-900/10 transition-all hover:scale-[1.02]"
                >
                  Daftar Online (PSMB) <ArrowRight size={15} />
                </Link>

                {WHATSAPP_ADMIN && (
                  <a
                    href={getWhatsAppUrl(
                      WHATSAPP_ADMIN,
                      `Assalamu'alaikum, saya ingin bertanya tentang informasi pendaftaran ${lembaga.nama}.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-green-200 bg-green-50/70 hover:bg-green-100 text-green-800 text-sm font-bold transition-all hover:scale-[1.02]"
                  >
                    <Phone size={15} /> Tanya via WhatsApp
                  </a>
                )}
              </div>

              {/* Sekilas Informasi Kelembagaan */}
              <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-500">
                <div className="flex items-center justify-between">
                  <span>Kategori</span>
                  <span className="font-semibold text-gray-800">{kategoriLabel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Naungan</span>
                  <span className="font-semibold text-gray-800">PP Al-Fatich Surabaya</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Status</span>
                  <span className="font-semibold text-green-700">Aktif &bull; Terdaftar</span>
                </div>
              </div>
            </div>

            {/* Navigasi Lembaga Lainnya */}
            {lainnya.length > 1 && (
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <Building2 size={16} className="text-green-700" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
                    Unit Pendidikan Lainnya
                  </h3>
                </div>
                <div className="space-y-2">
                  {lainnya
                    .filter((l) => toSlug(l.nama, l.singkatan) !== slug.toLowerCase())
                    .map((l) => {
                      const t = getLembagaTheme(l.singkatan);
                      return (
                        <Link
                          key={String(l.id)}
                          href={`/lembaga/${toSlug(l.nama, l.singkatan)}`}
                          className="group flex items-center justify-between p-3 rounded-2xl border border-gray-100 hover:border-green-300 hover:bg-green-50/40 text-sm font-semibold text-gray-700 transition-all"
                        >
                          <div className="flex items-center gap-2.5 truncate">
                            <t.icon size={16} style={{ color: t.color }} className="shrink-0" />
                            <span className="truncate">{l.nama}</span>
                          </div>
                          <ChevronRight size={14} className="text-gray-300 group-hover:text-green-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                        </Link>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
