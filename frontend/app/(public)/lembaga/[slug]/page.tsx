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
      <div className="pt-20 min-h-screen" style={{ background: 'var(--color-off-white)' }}>
        <div className="h-56 animate-pulse" style={{ background: 'linear-gradient(135deg, #0D5C2B, #169645)' }} />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-4">
          <div className="h-32 bg-white rounded-2xl animate-pulse border border-gray-100" />
          <div className="h-64 bg-white rounded-2xl animate-pulse border border-gray-100" />
        </div>
      </div>
    );
  }

  if (notFound || !lembaga) {
    return (
      <div className="pt-20 min-h-screen flex items-center justify-center px-4" style={{ background: 'var(--color-off-white)' }}>
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center max-w-md">
          <AlertCircle size={40} className="text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Lembaga tidak ditemukan</h1>
          <p className="text-sm text-gray-600 mb-6">
            Halaman untuk &ldquo;{slug}&rdquo; tidak tersedia. Silakan pilih lembaga dari daftar.
          </p>
          <Link
            href="/lembaga"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition-colors"
          >
            Lihat Semua Lembaga <ArrowRight size={16} />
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
  const kategoriLabel = lembaga.kategori === 'dloruriyat' ? 'Dloruriyat' : 'Hajiyat';

  return (
    <div className="pt-20 min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Hero ── */}
      <div style={{ background: 'linear-gradient(135deg, #0D5C2B, #169645)' }} className="py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex flex-wrap items-center gap-2 text-white/60 text-xs sm:text-sm mb-5">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <Link href="/lembaga" className="hover:text-white">Lembaga</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">{singkatan}</span>
          </nav>

          <div className="flex items-start gap-4 sm:gap-5">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
              <Icon size={28} className="text-white" />
            </div>
            <div className="min-w-0">
              <span className="inline-block text-[11px] sm:text-xs font-bold uppercase tracking-widest text-yellow-300 mb-1">
                {kategoriLabel}
              </span>
              <h1
                className="text-white text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight"
                style={{ fontFamily: 'var(--font-playfair)' }}
              >
                {lembaga.nama}
              </h1>
              {singkatan && (
                <p className="text-white/70 text-sm mt-1">Program {singkatan} &bull; Pondok Pesantren Al-Fatich</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10 sm:space-y-14">
        {/* ── 1. Deskripsi ── */}
        <section>
          <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-3">Tentang Lembaga</h2>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-7">
            <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
              {lembaga.deskripsi || 'Deskripsi lembaga ini belum diisi.'}
            </p>

            {kurikulum.length > 0 && (
              <div className="mt-6 pt-6 border-t border-gray-100">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                  Fokus &amp; Kurikulum Pokok
                </h3>
                <ul className="grid sm:grid-cols-2 gap-2.5">
                  {kurikulum.map((k, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle2 size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
                      <span>{k}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>

        {/* ── 2. Kegiatan ── */}
        <section>
          <div className="flex items-center gap-2.5 mb-3">
            <CalendarDays size={20} className="text-green-700" />
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Kegiatan Rutin</h2>
          </div>
          {kegiatan.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-6 text-sm text-gray-500 text-center">
              Daftar kegiatan belum diisi.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {kegiatan.map((k, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-start gap-3 hover:border-green-200 transition-colors"
                >
                  <span
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black shrink-0"
                    style={{ background: `${theme.color}15`, color: theme.color }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <p className="text-sm text-gray-700 leading-relaxed">{k}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── 3. Galeri ── */}
        <section>
          <div className="flex items-center gap-2.5 mb-3">
            <ImageIcon size={20} className="text-green-700" />
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Galeri Kegiatan</h2>
          </div>
          {galeri.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-gray-200 p-6 text-sm text-gray-500 text-center">
              Foto galeri belum diunggah.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {galeri.map((src, i) => (
                <div
                  key={i}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-gray-100 bg-white shadow-sm"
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

        {/* ── 4. Informasi Pendaftaran ── */}
        <section>
          <div className="flex items-center gap-2.5 mb-3">
            <ClipboardList size={20} className="text-green-700" />
            <h2 className="text-lg sm:text-xl font-bold text-gray-900">Informasi Pendaftaran</h2>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-7">
            {infoDaftar.length === 0 ? (
              <p className="text-sm text-gray-500">
                Informasi pendaftaran belum diisi. Silakan hubungi sekretariat pesantren.
              </p>
            ) : (
              <ul className="space-y-3">
                {infoDaftar.map((info, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-gray-700">
                    <CheckCircle2 size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{info}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col sm:flex-row gap-3">
              <Link
                href="/psmb"
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition-colors"
              >
                Daftar Sekarang <ArrowRight size={16} />
              </Link>
              {WHATSAPP_ADMIN && (
                <a
                  href={getWhatsAppUrl(
                    WHATSAPP_ADMIN,
                    `Assalamu'alaikum, saya ingin bertanya tentang pendaftaran ${lembaga.nama}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-green-200 bg-green-50 hover:bg-green-100 text-green-800 text-sm font-bold transition-colors"
                >
                  <Phone size={16} /> Tanya via WhatsApp
                </a>
              )}
            </div>
          </div>
        </section>

        {/* ── Navigasi lembaga lain ── */}
        {lainnya.length > 1 && (
          <section>
            <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-3">
              Lembaga Lainnya
            </h2>
            <div className="flex flex-wrap gap-2.5">
              {lainnya
                .filter((l) => toSlug(l.nama, l.singkatan) !== slug.toLowerCase())
                .map((l) => {
                  const t = getLembagaTheme(l.singkatan);
                  return (
                    <Link
                      key={String(l.id)}
                      href={`/lembaga/${toSlug(l.nama, l.singkatan)}`}
                      className="group inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 hover:border-green-300 hover:shadow-sm text-sm font-semibold text-gray-700 transition-all"
                    >
                      <t.icon size={15} style={{ color: t.color }} />
                      {l.singkatan ? l.singkatan.toUpperCase() : l.nama}
                      <ChevronRight size={14} className="text-gray-300 group-hover:text-green-600 transition-colors" />
                    </Link>
                  );
                })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
