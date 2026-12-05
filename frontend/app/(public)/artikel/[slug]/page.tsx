'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  ChevronRight, 
  Calendar, 
  Clock, 
  ArrowLeft, 
  Copy, 
  Check, 
  BookOpen, 
  Sparkles,
  ArrowRight,
  Share2,
  User
} from 'lucide-react';
import { fetchArtikelBySlug, fetchArtikel, getMediaUrl, ArtikelItem } from '@/lib/api';
import { FALLBACK_ARTIKEL } from '@/app/(public)/artikel/page';
import { FormattedText } from '@/components/ui/FormattedText';

export default function ArtikelDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [artikel, setArtikel] = useState<ArtikelItem | null>(null);
  const [otherArticles, setOtherArticles] = useState<ArtikelItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;

    // 1. Ambil detail artikel berdasarkan slug dari API (dengan fallback)
    fetchArtikelBySlug(slug)
      .then((data) => {
        if (data && data.judul) {
          setArtikel(data);
        } else {
          const found = FALLBACK_ARTIKEL.find((a) => a.slug === slug);
          setArtikel(found || FALLBACK_ARTIKEL[0]);
        }
      })
      .catch(() => {
        const found = FALLBACK_ARTIKEL.find((a) => a.slug === slug);
        setArtikel(found || FALLBACK_ARTIKEL[0]);
      })
      .finally(() => {
        setLoading(false);
      });

    // 2. Ambil daftar artikel terbaru untuk sidebar kanan
    fetchArtikel({ limit: 10, published: 'true' })
      .then((res) => {
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          setOtherArticles(res.data);
        } else {
          setOtherArticles(FALLBACK_ARTIKEL);
        }
      })
      .catch(() => {
        setOtherArticles(FALLBACK_ARTIKEL);
      });
  }, [slug]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Terbaru';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const currentItem = artikel || FALLBACK_ARTIKEL[0];
  const namaPenulis = currentItem.penulis_nama || currentItem.penulis || 'Dewan Asatidz PP Al-Fatich';

  // Urutkan artikel terbaru (descending) & saring agar tidak memunculkan artikel yang sedang aktif
  const sortedRecentArticles = [...otherArticles]
    .sort((a, b) => {
      const dateA = new Date(a.published_at || (a as any).created_at || 0).getTime();
      const dateB = new Date(b.published_at || (b as any).created_at || 0).getTime();
      return dateB - dateA;
    })
    .filter((a) => a.slug !== currentItem.slug)
    .slice(0, 6);

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Header / Breadcrumbs (Lebar 7xl Konsisten) ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-6 flex-wrap">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <Link href="/artikel" className="hover:text-white transition-colors">Artikel</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium truncate max-w-xs">{currentItem.judul}</span>
          </nav>

          <span className="px-3.5 py-1 bg-[#EBF3EE] text-[#0A2E1C] rounded-full text-xs font-black uppercase tracking-wider mb-4 inline-block shadow-xs">
            {currentItem.kategori}
          </span>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight mb-6 tracking-tight max-w-4xl">
            {currentItem.judul}
          </h1>

          <div className="flex items-center gap-6 text-sm text-white/80 border-t border-white/10 pt-4 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#EBF3EE] text-[#0A2E1C] flex items-center justify-center font-bold text-xs">
                {namaPenulis.charAt(0)}
              </div>
              <span className="font-semibold text-white">{namaPenulis}</span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Calendar size={15} />
              <span>{formatDate(currentItem.published_at)}</span>
            </div>
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <Clock size={15} />
              <span>4 Menit Membaca</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Layout: Konten Utama di Kiri (8 cols) & Artikel Terbaru di Kanan (4 cols) ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ═════════════════════════════════════════════════════════ */}
          {/* KONTEN UTAMA ARTIKEL LIVE (KIRI - 8 COLS)                */}
          {/* ═════════════════════════════════════════════════════════ */}
          <main className="lg:col-span-8 xl:col-span-8 space-y-8">
            <article className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-gray-100">
              
              {/* ── GAMBAR COVER 16:9 DI PALING ATAS ARTIKEL LIVE ── */}
              <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden mb-8 border border-gray-100 shadow-sm bg-gray-50 aspect-video w-full">
                {currentItem.thumbnail ? (
                  <img
                    src={getMediaUrl(currentItem.thumbnail)}
                    alt={currentItem.judul}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0A2E1C] via-[#0e4429] to-[#169645] flex flex-col items-center justify-center text-white p-6 relative overflow-hidden">
                    <img
                      src="/kaligrafi-alfatich.png"
                      alt="Al-Fatich Pattern"
                      className="absolute inset-0 w-full h-full object-contain opacity-10 scale-125 pointer-events-none"
                    />
                    <div className="relative z-10 flex flex-col items-center text-center max-w-md">
                      <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 flex items-center justify-center mb-3 shadow-lg">
                        <BookOpen size={28} className="text-emerald-300" />
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300 bg-emerald-950/40 px-3 py-1 rounded-full mb-2 border border-emerald-400/20">
                        {currentItem.kategori}
                      </span>
                      <h3 className="text-base sm:text-xl font-bold line-clamp-2 text-white/95">
                        {currentItem.judul}
                      </h3>
                    </div>
                  </div>
                )}
              </div>

              {/* Summary Quote Box */}
              {currentItem.ringkasan && (
                <div className="bg-emerald-50/70 border-l-4 border-emerald-600 p-5 rounded-r-2xl mb-8 text-gray-700 italic text-base leading-relaxed">
                  &ldquo;{currentItem.ringkasan}&rdquo;
                </div>
              )}

              {/* Article Body dengan FormattedText yang fleksibel & konsisten */}
              <div className="text-gray-800 leading-relaxed text-base sm:text-lg">
                <FormattedText content={currentItem.konten} justify={true} />
              </div>

              {/* Tags */}
              {currentItem.tags && (
                <div className="flex items-center gap-2 flex-wrap pt-8 mt-8 border-t border-gray-100">
                  <span className="text-xs font-bold uppercase text-gray-400">Kata Kunci:</span>
                  {currentItem.tags.split(',').map((tag) => (
                    <span
                      key={tag.trim()}
                      className="px-3 py-1 bg-gray-100 hover:bg-emerald-50 hover:text-emerald-700 text-gray-600 rounded-full text-xs font-semibold transition-colors"
                    >
                      #{tag.trim()}
                    </span>
                  ))}
                </div>
              )}

              {/* Share Section */}
              <div className="bg-gray-50 rounded-2xl p-6 mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-center sm:text-left">
                  <p className="font-bold text-gray-800 text-sm">Bagikan artikel ini</p>
                  <p className="text-gray-500 text-xs">Sebarkan wawasan keislaman dan kebaikan kepada sesama</p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                      `${currentItem.judul} - Baca selengkapnya di Web Al-Fatich`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm"
                  >
                    WhatsApp
                  </a>
                  <button
                    onClick={handleCopyLink}
                    className="px-4 py-2 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                  >
                    {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                    {copied ? 'Tersalin!' : 'Salin Tautan'}
                  </button>
                </div>
              </div>
            </article>

            {/* ── Author Box (Terintegrasi Data Penulis) ── */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm flex flex-col sm:flex-row items-center gap-6">
              {currentItem.penulis_foto ? (
                <img
                  src={getMediaUrl(currentItem.penulis_foto)}
                  alt={namaPenulis}
                  className="w-16 h-16 rounded-full object-cover shadow-md shrink-0 border-2 border-emerald-500"
                />
              ) : (
                <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-emerald-700 to-emerald-500 text-white flex items-center justify-center font-bold text-2xl shadow-md shrink-0 tracking-tight">
                  {namaPenulis.charAt(0)}
                </div>
              )}
              <div className="text-center sm:text-left flex-1">
                <h4 className="text-lg font-bold text-gray-900">
                  {namaPenulis}
                </h4>
                <p className="text-xs text-emerald-700 font-bold mb-2">
                  {currentItem.penulis_peran || 'Dewan Penulis & Pengajar PP Salafi Al-Fatich'}
                </p>
                <p className="text-gray-600 text-xs leading-relaxed">
                  {currentItem.penulis_bio || 'Berdedikasi dalam penyebaran khazanah keilmuan Islam Ahlussunnah wal Jama\'ah dan tradisi keilmuan pesantren.'}
                </p>
              </div>
            </div>

            {/* Back button */}
            <div className="text-center pt-2 pb-6">
              <Link
                href="/artikel"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 text-sm font-bold shadow-sm transition-all hover:scale-105"
              >
                <ArrowLeft size={16} /> Kembali ke Indeks Artikel
              </Link>
            </div>
          </main>

          {/* ═════════════════════════════════════════════════════════ */}
          {/* SIDEBAR KANAN: ARTIKEL TERBARU LAINNYA (4 COLS)          */}
          {/* ═════════════════════════════════════════════════════════ */}
          <aside className="lg:col-span-4 xl:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm">
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">Artikel Terbaru</h3>
                    <p className="text-[11px] text-gray-400">Khazanah &amp; wawasan terkini</p>
                  </div>
                </div>
                <Link
                  href="/artikel"
                  className="text-xs font-bold text-emerald-700 hover:text-emerald-800 transition-colors flex items-center gap-0.5"
                >
                  Semua <ChevronRight size={13} />
                </Link>
              </div>

              {/* List Item Terbaru */}
              <div className="space-y-4">
                {sortedRecentArticles.length === 0 ? (
                  <p className="text-xs text-gray-400 text-center py-4">Belum ada artikel lainnya.</p>
                ) : (
                  sortedRecentArticles.map((rel) => {
                    const thumbUrl = (rel as any).thumbnail ? getMediaUrl((rel as any).thumbnail) : null;
                    return (
                      <Link
                        key={rel.id}
                        href={`/artikel/${rel.slug}`}
                        className="group flex gap-3 items-start p-2.5 rounded-2xl hover:bg-emerald-50/50 transition-all border border-transparent hover:border-emerald-100"
                      >
                        {/* Mini Thumbnail */}
                        <div className="w-16 h-16 rounded-xl bg-gray-100 overflow-hidden shrink-0 border border-gray-200 flex items-center justify-center">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={rel.judul}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <BookOpen size={18} className="text-gray-400 group-hover:text-emerald-600 transition-colors" />
                          )}
                        </div>

                        {/* Title & Info */}
                        <div className="flex-1 min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md inline-block mb-1">
                            {rel.kategori}
                          </span>
                          <h4 className="text-xs font-bold text-gray-900 group-hover:text-emerald-700 transition-colors line-clamp-2 leading-snug">
                            {rel.judul}
                          </h4>
                          <span className="text-[11px] text-gray-400 block mt-1 flex items-center gap-1">
                            <Calendar size={11} /> {formatDate(rel.published_at)}
                          </span>
                        </div>
                      </Link>
                    );
                  })
                )}
              </div>

              <div className="pt-5 mt-5 border-t border-gray-100">
                <Link
                  href="/artikel"
                  className="w-full py-2.5 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  Jelajahi Semua Artikel <ArrowRight size={13} />
                </Link>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
}
