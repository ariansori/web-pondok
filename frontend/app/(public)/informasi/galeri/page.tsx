'use client';

import { useState, useEffect, useMemo } from 'react';
import { ChevronRight, Image as ImageIcon, Play, Search, X, ExternalLink, Calendar, Tag, RefreshCw, Maximize2 } from 'lucide-react';
import Link from 'next/link';
import { fetchGaleri, GaleriItem, getMediaUrl } from '@/lib/api';

const DEFAULT_CATEGORIES = ['Semua', 'Kegiatan', 'Wisuda', 'Akademik', 'Fasilitas', 'Kajian', 'Prestasi', 'Sosial', 'PSMB'];
const TYPES = ['Semua', 'Foto', 'Video'];

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1` : null;
}

export default function GaleriPage() {
  const [galleryList, setGalleryList] = useState<GaleriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('Semua');
  const [type, setType] = useState('Semua');
  const [search, setSearch] = useState('');
  const [activeModal, setActiveModal] = useState<GaleriItem | null>(null);

  useEffect(() => {
    fetchGaleri({ limit: 100 })
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setGalleryList(data);
        } else {
          setGalleryList([]);
        }
      })
      .catch(() => setGalleryList([]))
      .finally(() => setLoading(false));
  }, []);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!activeModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal]);

  // Kategori dinamis mengikuti data yang ada di database
  const categories = useMemo(() => {
    const fromData = Array.from(new Set(galleryList.map((g) => g.kategori).filter(Boolean)));
    const merged = ['Semua', ...Array.from(new Set([...fromData, ...DEFAULT_CATEGORIES.slice(1)]))];
    return merged;
  }, [galleryList]);

  const filtered = useMemo(() => {
    return galleryList.filter((g) => {
      const matchCat = category === 'Semua' || (g.kategori || '').toLowerCase() === category.toLowerCase();
      const matchType = type === 'Semua' || (g.tipe || 'foto').toLowerCase() === type.toLowerCase();
      const matchSearch =
        g.judul.toLowerCase().includes(search.toLowerCase()) ||
        (g.deskripsi && g.deskripsi.toLowerCase().includes(search.toLowerCase()));
      return matchCat && matchType && matchSearch;
    });
  }, [galleryList, category, type, search]);

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Banner ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex items-center gap-2 text-white/60 text-xs sm:text-sm mb-4">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Informasi</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Galeri Dokumentasi</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 tracking-tight">
            Galeri Dokumentasi Pesantren
          </h1>
          <p className="text-white/80 max-w-2xl text-sm sm:text-base leading-relaxed">
            Arsip dokumentasi foto dan video beragam kegiatan santri, khataman Al-Qur&apos;an, kajian kitab turats, upacara kelulusan, dan sarana fasilitas di Pondok Pesantren Salafi Al-Fatich Surabaya.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* ── Search & Type Controls ── */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="relative flex-1 w-full">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari dokumentasi kegiatan, wisuda, kajian..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
              >
                Hapus
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider hidden sm:inline">Tipe:</span>
            <div className="flex gap-1.5 p-1 bg-[#F4F8F5] border border-[#D5E3DA] rounded-2xl w-full sm:w-auto">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => setType(t)}
                  className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    type === t
                      ? 'bg-[#169645] text-white shadow-xs'
                      : 'text-[#52665A] hover:text-[#0A2E1C] hover:bg-white/80'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Category Filter Pills ── */}
        <div className="flex gap-2 flex-wrap items-center">
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mr-1">Kategori:</span>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                category === c
                  ? 'bg-[#0A2E1C] text-white shadow-xs'
                  : 'bg-white text-[#52665A] border border-gray-200 hover:border-[#169645] hover:text-[#169645]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* ── Gallery Grid ── */}
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 pt-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-white border border-gray-100 p-2 space-y-2 animate-pulse">
                <div className="h-44 bg-gray-200 rounded-xl" />
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-4 bg-gray-200 rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200 p-8">
            <ImageIcon size={48} className="mx-auto text-gray-300 mb-3" />
            <h3 className="text-base font-bold text-gray-800">Tidak ada dokumentasi ditemukan</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto mt-1">
              Tidak ada arsip foto/video yang cocok dengan kata kunci &ldquo;{search}&rdquo; atau filter yang dipilih.
            </p>
            {(search || category !== 'Semua' || type !== 'Semua') && (
              <button
                onClick={() => {
                  setSearch('');
                  setCategory('Semua');
                  setType('Semua');
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-[#EBF3EE] text-[#0A2E1C] text-xs font-bold hover:bg-[#DDEAE1] transition-colors inline-flex items-center gap-1.5"
              >
                <RefreshCw size={12} /> Reset Semua Filter
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filtered.map((item) => {
              const displayImg = getMediaUrl(item.thumbnail || item.url);
              return (
                <div
                  key={item.id}
                  onClick={() => setActiveModal(item)}
                  className="group relative rounded-2xl overflow-hidden cursor-pointer hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-end border border-gray-100 bg-[#0A2E1C]"
                  style={{ aspectRatio: '4/3' }}
                >
                  {displayImg ? (
                    <img
                      src={displayImg}
                      alt={item.judul}
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#0A2E1C] text-white/30">
                      <ImageIcon size={40} />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-gradient-to-t from-[#0A2E1C]/90 via-[#0A2E1C]/20 to-transparent group-hover:from-[#0A2E1C]/95 transition-colors" />

                  {/* Top Badges */}
                  <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2">
                    {item.kategori ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0A2E1C]/75 backdrop-blur-sm text-emerald-200 border border-white/15">
                        {item.kategori}
                      </span>
                    ) : (
                      <span />
                    )}

                    {item.tipe === 'video' ? (
                      <span className="bg-[#169645] text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-sm">
                        <Play size={9} className="fill-white" /> VIDEO
                      </span>
                    ) : (
                      <span className="w-7 h-7 rounded-full bg-white/15 backdrop-blur-sm text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border border-white/20">
                        <Maximize2 size={13} />
                      </span>
                    )}
                  </div>

                  {/* Video Play Center Button (hanya untuk video) */}
                  {item.tipe === 'video' && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-12 h-12 rounded-full bg-[#169645]/95 text-white flex items-center justify-center shadow-lg border-2 border-white/30 group-hover:scale-110 transition-transform">
                        <Play size={20} className="fill-white translate-x-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Details Overlay */}
                  <div className="relative z-10 p-3.5 sm:p-4">
                    <p className="text-white font-bold text-xs sm:text-sm line-clamp-2 leading-snug">
                      {item.judul}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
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

            {/* Media Display Area */}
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
                      <p className="text-white font-medium text-sm">Pratinjau Video Kegiatan</p>
                      {activeModal.url && (
                        <a
                          href={activeModal.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#169645] text-white rounded-full text-xs font-bold shadow hover:bg-[#0A2E1C] transition-colors"
                        >
                          Tonton di YouTube <ExternalLink size={14} />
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

            {/* Description & Metadata */}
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
    </div>
  );
}
