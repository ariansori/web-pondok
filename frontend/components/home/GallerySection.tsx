'use client';

import Link from 'next/link';
import { useState, useEffect } from 'react';
import { Image as ImageIcon, Play, ChevronRight, X, ExternalLink, Calendar, Tag } from 'lucide-react';
import { fetchGaleri, GaleriItem, getMediaUrl } from '@/lib/api';

const DEFAULT_GALLERY: GaleriItem[] = [
  {
    id: 1,
    judul: 'Haflah Akhirussanah & Wisuda Santri',
    tipe: 'foto',
    kategori: 'Wisuda',
    url: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?w=1200&auto=format&fit=crop&q=80',
    deskripsi: 'Pelepasan dan wisuda kelulusan santri jenjang Diniyah, Madrasah Aliyah, dan Tahfidzul Qur\'an.',
  },
  {
    id: 2,
    judul: 'Khataman Al-Qur\'an 30 Juz Bil Ghoib',
    tipe: 'foto',
    kategori: 'Akademik',
    url: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    thumbnail: 'https://images.unsplash.com/photo-1609599006353-e629aaabfeae?w=1200&auto=format&fit=crop&q=80',
    deskripsi: 'Ujian tasmi\' dan khataman Al-Qur\'an 30 juz sekali duduk santri Madrasah Al-Qur\'an.',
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
    deskripsi: 'Gema sholawat dan pembacaan Diba\'iyyah dalam rangka memperingati Maulid Nabi Muhammad SAW.',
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

const FILTERS = ['Semua', 'Foto', 'Video'];

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1` : null;
}

export function GallerySection() {
  const [items, setItems] = useState<GaleriItem[]>([]);
  const [active, setActive] = useState('Semua');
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

  const filtered = active === 'Semua'
    ? items
    : items.filter((item) => (item.tipe || 'foto').toLowerCase() === active.toLowerCase());

  return (
    <section id="galeri" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <span className="badge-green mb-3 inline-block">Dokumentasi</span>
            <h2 className="section-title">Galeri Kegiatan</h2>
            <p className="text-[#52665A] text-sm mt-1">
              Dokumentasi visual kiprah, suasana asrama, dan tradisi santri PP Al-Fatich Surabaya.
            </p>
          </div>
          <div className="flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setActive(f)}
                className="px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all"
                style={
                  active === f
                    ? { background: '#169645', color: '#fff', boxShadow: '0 2px 8px rgba(22, 150, 69, 0.25)' }
                    : { background: '#EBF3EE', color: '#0A2E1C' }
                }
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-[#EBF3EE] animate-pulse h-52" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 mb-10">
            {filtered.map((item, i) => {
              const displayImg = getMediaUrl(item.thumbnail || item.url);
              return (
                <div
                  key={item.id}
                  onClick={() => setActiveModal(item)}
                  className={`group relative rounded-2xl overflow-hidden card-hover cursor-pointer ${
                    i === 0 ? 'md:col-span-2 md:row-span-2' : ''
                  }`}
                  style={{
                    aspectRatio: i === 0 ? '16/9' : '4/3',
                    background: '#0A2E1C',
                  }}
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
                      <ImageIcon size={48} />
                    </div>
                  )}

                  {/* Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent group-hover:from-black/85 transition-colors" />

                  {/* Icon Center */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-30 group-hover:opacity-80 transition-opacity pointer-events-none">
                    {item.tipe === 'video' ? (
                      <div className="w-12 h-12 rounded-full bg-[#169645] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Play size={22} className="fill-white translate-x-0.5" />
                      </div>
                    ) : (
                      <ImageIcon size={44} className="text-white" />
                    )}
                  </div>

                  {/* Info Bottom */}
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <span className="text-[11px] font-bold text-[#22B056] uppercase tracking-wider">
                      {item.kategori}
                    </span>
                    <p className="text-white font-bold text-sm sm:text-base mt-0.5 line-clamp-2 leading-snug">
                      {item.judul}
                    </p>
                  </div>

                  {/* Video Badge */}
                  {item.tipe === 'video' && (
                    <div className="absolute top-3 right-3 bg-[#0A2E1C]/80 backdrop-blur-xs text-[#EBF3EE] text-[10px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-white/20 shadow-md">
                      <Play size={10} className="fill-[#169645] text-[#169645]" /> VIDEO
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* CTA Button */}
        <div className="text-center">
          <Link href="/informasi/galeri" className="btn-green inline-flex items-center gap-2">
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
              onClick={() => setActiveModal(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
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
                          Tonton Video <ExternalLink size={14} />
                        </a>
                      )}
                    </div>
                  );
                })()
              ) : activeModal.url || activeModal.thumbnail ? (
                <img
                  src={getMediaUrl(activeModal.url || activeModal.thumbnail)}
                  alt={activeModal.judul}
                  className="w-full h-full object-contain"
                />
              ) : (
                <ImageIcon size={64} className="text-white/30" />
              )}
            </div>

            {/* Content Details */}
            <div className="p-6 sm:p-7">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-xs font-bold text-[#0A2E1C] bg-[#EBF3EE] border border-[#D5E3DA] px-2.5 py-0.5 rounded-full uppercase flex items-center gap-1">
                  <Tag size={11} /> {activeModal.kategori}
                </span>
                {activeModal.tanggal && (
                  <span className="text-xs text-[#52665A] flex items-center gap-1">
                    <Calendar size={12} />
                    {new Date(activeModal.tanggal).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>
              <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2 tracking-tight">
                {activeModal.judul}
              </h3>
              {activeModal.deskripsi && (
                <p className="text-sm text-[#52665A] leading-relaxed">
                  {activeModal.deskripsi}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
