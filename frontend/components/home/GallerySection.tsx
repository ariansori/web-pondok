'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import {
  Image as ImageIcon,
  Play,
  ChevronRight,
  X,
  ExternalLink,
  Calendar,
  Tag,
  Maximize2,
} from 'lucide-react';
import { fetchGaleri, GaleriItem, getMediaUrl } from '@/lib/api';

const DEFAULT_GALLERY: GaleriItem[] = [
  {
    id: 1,
    judul: 'Haflah Akhirussanah & Wisuda Santri',
    tipe: 'foto',
    kategori: 'Wisuda',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
    deskripsi: "Pelepasan dan wisuda kelulusan santri jenjang Diniyah, Madrasah Aliyah, dan Tahfidzul Qur'an.",
  },
  {
    id: 2,
    judul: "Khataman Al-Qur'an 30 Juz Bil Ghoib",
    tipe: 'foto',
    kategori: 'Akademik',
    url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    deskripsi: "Ujian tasmi' dan khataman Al-Qur'an 30 juz sekali duduk santri Madrasah Al-Qur'an.",
  },
  {
    id: 3,
    judul: 'Kajian Turats Kitab Fathul Qorib',
    tipe: 'foto',
    kategori: 'Kajian',
    url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=1200&auto=format&fit=crop&q=80',
    deskripsi: 'Pengajian rutin sorogan dan bandongan kitab fiqih bersama para asatidz dan dewan pengasuh.',
  },
  {
    id: 4,
    judul: 'Peringatan Maulid Nabi Muhammad SAW',
    tipe: 'video',
    kategori: 'Kegiatan',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    thumbnail: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?w=1200&auto=format&fit=crop&q=80',
    deskripsi: "Gema sholawat dan pembacaan Diba'iyyah dalam rangka memperingati Maulid Nabi Muhammad SAW.",
  },
  {
    id: 5,
    judul: 'Bakti Sosial Lingkungan Osowilangun',
    tipe: 'foto',
    kategori: 'Sosial',
    url: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1559027615-cd4628902d4a?w=1200&auto=format&fit=crop&q=80',
    deskripsi: 'Pengabdian santri dalam kerja bakti kebersihan dan kepedulian lingkungan Tambak Osowilangun.',
  },
  {
    id: 6,
    judul: 'Fasilitas Asrama & Perpustakaan Salaf',
    tipe: 'foto',
    kategori: 'Fasilitas',
    url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=1200&auto=format&fit=crop&q=80',
    deskripsi: 'Suasana asrama bersih dan sarana perpustakaan santri yang mendukung iklim belajar kondusif.',
  },
];

const FILTERS = ['Semua', 'Foto', 'Video'] as const;

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1` : null;
}

export function GallerySection() {
  const [items, setItems] = useState<GaleriItem[]>([]);
  const [active, setActive] = useState<(typeof FILTERS)[number]>('Semua');
  const [loading, setLoading] = useState(true);
  const [activeModal, setActiveModal] = useState<GaleriItem | null>(null);

  useEffect(() => {
    fetchGaleri({ limit: 6 })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setItems(data);
        } else {
          setItems(DEFAULT_GALLERY);
        }
      })
      .catch(() => setItems(DEFAULT_GALLERY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  const filtered =
    active === 'Semua'
      ? items
      : items.filter((item) => (item.tipe || 'foto').toLowerCase() === active.toLowerCase());

  const useBento = filtered.length >= 3;

  return (
    <section id="galeri" className="py-16 md:py-24 bg-[#F4F8F5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ── Header Section ── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 md:mb-12 gap-5">
          <div>
            <span className="badge-green mb-3 inline-block">Dokumentasi</span>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F1713]">
              Galeri Kegiatan
            </h2>
            <p className="text-[#52665A] text-sm md:text-base mt-2 max-w-2xl">
              Dokumentasi visual kiprah, suasana asrama, dan tradisi santri PP Al-Fatich Surabaya.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#D5E3DA] shadow-2xs self-start sm:self-auto">
            {FILTERS.map((f) => {
              const isActive = active === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setActive(f)}
                  className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#169645] text-white shadow-xs'
                      : 'text-[#52665A] hover:text-[#0A2E1C] hover:bg-[#EBF3EE]'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Grid Dokumentasi ── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
            <div className="sm:col-span-2 lg:row-span-2 rounded-3xl bg-[#EBF3EE] animate-pulse min-h-[260px] lg:min-h-[440px]" />
            {[...Array(5)].map((_, i) => (
              <div key={i} className="rounded-3xl bg-[#EBF3EE] animate-pulse aspect-[4/3]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-3xl border border-[#D5E3DA]/80 p-12 text-center mb-10">
            <div className="w-14 h-14 rounded-2xl bg-[#EBF3EE] text-[#169645] flex items-center justify-center mx-auto mb-3">
              <ImageIcon size={26} />
            </div>
            <p className="text-[#0F1713] font-bold text-base">
              Belum ada dokumentasi {active.toLowerCase()}
            </p>
            <p className="text-[#52665A] text-sm mt-1">
              Silakan pilih filter lainnya atau lihat arsip galeri lengkap kami.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-10">
            {filtered.map((item, i) => {
              const displayImg = getMediaUrl(item.thumbnail || item.url);
              const isHeroCard = useBento && i === 0;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModal(item)}
                  className={`group relative text-left rounded-3xl overflow-hidden bg-[#0A2E1C] border border-[#D5E3DA]/60 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#169645] ${
                    isHeroCard
                      ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 aspect-[16/10] sm:aspect-[16/9] lg:aspect-auto lg:h-full lg:min-h-[440px]'
                      : 'aspect-[4/3]'
                  }`}
                >
                  {displayImg ? (
                    <img
                      src={displayImg}
                      alt={item.judul}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-[#0A2E1C] text-white/30">
                      <ImageIcon size={42} />
                    </div>
                  )}

                  {/* Gradient Overlay Bersih */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A2E1C]/90 via-[#0A2E1C]/20 to-transparent group-hover:from-[#0A2E1C]/95 transition-colors duration-300" />

                  {/* Top Badges */}
                  <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                    {item.kategori ? (
                      <span className="px-3 py-1 rounded-full text-[11px] font-bold tracking-wide uppercase bg-[#0A2E1C]/75 backdrop-blur-sm text-emerald-200 border border-white/15">
                        {item.kategori}
                      </span>
                    ) : (
                      <span />
                    )}

                    {item.tipe === 'video' ? (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#169645] text-white flex items-center gap-1 shadow-sm">
                        <Play size={10} className="fill-white" /> Video
                      </span>
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-white/15 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 border border-white/20">
                        <Maximize2 size={14} />
                      </span>
                    )}
                  </div>

                  {/* Video Play Center Button (hanya untuk item video) */}
                  {item.tipe === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-14 h-14 rounded-full bg-[#169645]/95 text-white flex items-center justify-center shadow-xl border-2 border-white/30 group-hover:scale-110 transition-transform duration-300">
                        <Play size={24} className="fill-white translate-x-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Caption Bawah */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                    <h3
                      className={`text-white font-bold leading-snug line-clamp-2 ${
                        isHeroCard ? 'text-lg sm:text-xl lg:text-2xl' : 'text-sm sm:text-base'
                      }`}
                    >
                      {item.judul}
                    </h3>
                    {isHeroCard && item.deskripsi && (
                      <p className="hidden sm:block text-white/80 text-xs sm:text-sm mt-1.5 line-clamp-2 max-w-2xl">
                        {item.deskripsi}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* ── CTA Button ── */}
        <div className="text-center">
          <Link
            href="/informasi/galeri"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#169645] hover:bg-[#22B056] text-white font-semibold text-sm shadow-[0_4px_14px_rgba(22,150,69,0.25)] hover:-translate-y-0.5 transition-all"
          >
            Lihat Galeri Lengkap <ChevronRight size={16} />
          </Link>
        </div>
      </div>

      {/* ── Modal Lightbox Preview ── */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl relative border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveModal(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            {/* Media Area */}
            <div className="w-full bg-black aspect-video flex items-center justify-center relative overflow-hidden">
              {activeModal.tipe === 'video' ? (
                (() => {
                  const embed = getYouTubeEmbedUrl(activeModal.url);
                  if (embed) {
                    return (
                      <iframe
                        src={embed}
                        title={activeModal.judul}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }
                  return (
                    <div className="text-center p-6 space-y-3">
                      <Play size={48} className="mx-auto text-[#169645]" />
                      <p className="text-white font-medium text-sm">Dokumentasi Video Kegiatan</p>
                      {activeModal.url && (
                        <a
                          href={activeModal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#169645] text-white rounded-full text-xs font-bold shadow hover:bg-[#0A2E1C] transition-colors"
                        >
                          Buka Video di Tab Baru <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  );
                })()
              ) : (
                <img
                  src={getMediaUrl(activeModal.url || activeModal.thumbnail)}
                  alt={activeModal.judul}
                  className="w-full h-full object-contain max-h-[65vh]"
                />
              )}
            </div>

            {/* Detail Info */}
            <div className="p-6">
              <div className="flex flex-wrap items-center gap-2 mb-2.5">
                {activeModal.kategori && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#EBF3EE] text-[#0A2E1C] text-xs font-bold">
                    <Tag size={11} className="text-[#169645]" /> {activeModal.kategori}
                  </span>
                )}
                {activeModal.tanggal && (
                  <span className="inline-flex items-center gap-1 text-xs text-[#52665A]">
                    <Calendar size={12} />
                    {new Date(activeModal.tanggal).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-bold text-[#0F1713]">{activeModal.judul}</h3>
              {activeModal.deskripsi && (
                <p className="text-[#52665A] text-sm mt-2 leading-relaxed">{activeModal.deskripsi}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
