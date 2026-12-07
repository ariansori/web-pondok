'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Search, 
  ChevronRight, 
  Calendar, 
  User, 
  Clock, 
  Tag, 
  ArrowRight,
  TrendingUp,
  Sparkles,
  Share2
} from 'lucide-react';
import { fetchArtikel, getMediaUrl, ArtikelItem } from '@/lib/api';
import { FALLBACK_ARTIKEL } from '@/lib/artikelFallback';

const CATEGORIES = ['Semua', 'Pendidikan', 'Keislaman', 'Fiqih', 'Santri'];

export default function ArtikelListPage() {
  const [artikelList, setArtikelList] = useState<ArtikelItem[]>(FALLBACK_ARTIKEL);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchArtikel()
      .then((res) => {
        if (res && Array.isArray(res.data) && res.data.length > 0) {
          setArtikelList(res.data);
        }
      })
      .catch(() => {
        // fallback
      });
  }, []);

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

  const filtered = artikelList.filter((a) => {
    const matchCat = selectedCategory === 'Semua' || a.kategori.toLowerCase() === selectedCategory.toLowerCase();
    const matchSearch =
      a.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.ringkasan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.penulis.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const featured = filtered[0] || FALLBACK_ARTIKEL[0];
  const regularList = filtered.length > 1 ? filtered.slice(1) : filtered;

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Banner ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Artikel & Wawasan</span>
          </nav>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-3 py-1 bg-white/10 text-white rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen size={13} />
              Literasi Keislaman
            </span>
          </div>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 tracking-tight">
            Artikel & Khazanah Ilmu
          </h1>
          <p className="text-white/80 max-w-2xl text-base sm:text-lg">
            Kumpulan tulisan kajian fiqih, tadabbur Al-Qur&apos;an, pengasuhan santri, serta wawasan keislaman dari Masyayikh dan Asatidz PP Al-Fatich.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* ── Search & Filter Controls ── */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul artikel, topik, atau nama penulis..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 transition-all"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex gap-2 flex-wrap w-full md:w-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className="px-4 py-2 rounded-xl text-xs font-bold transition-all"
                style={
                  selectedCategory === cat
                    ? { background: '#169645', color: '#ffffff', boxShadow: '0 2px 8px rgba(22,150,69,0.25)' }
                    : { background: '#f3f4f6', color: '#374151' }
                }
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* ── Featured Article Hero Card (if search is empty and first item exists) ── */}
        {searchQuery === '' && selectedCategory === 'Semua' && featured && (
          <div className="mb-12">
            <Link
              href={`/artikel/${featured.slug}`}
              className="group block bg-gradient-to-br from-green-900 to-green-800 rounded-3xl p-8 sm:p-12 text-white shadow-xl hover:shadow-2xl transition-all duration-300 relative overflow-hidden"
            >
              <div className="absolute right-0 bottom-0 w-80 h-80 bg-white/5 rounded-full blur-2xl pointer-events-none" />
              <div className="max-w-3xl relative z-10 space-y-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="px-3 py-1 bg-[#EBF3EE] text-[#0A2E1C] rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1">
                    <TrendingUp size={12} /> Artikel Pilihan
                  </span>
                  <span className="px-3 py-1 bg-white/10 text-white rounded-full text-xs font-semibold backdrop-blur-sm">
                    {featured.kategori}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight group-hover:text-[#22B056] transition-colors tracking-tight">
                  {featured.judul}
                </h2>

                <p className="text-white/80 text-sm sm:text-base leading-relaxed line-clamp-3">
                  {featured.ringkasan}
                </p>

                <div className="flex items-center gap-6 pt-4 text-xs text-white/70 border-t border-white/10 flex-wrap">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-[#22B056]" />
                    <span className="font-semibold text-white">{featured.penulis}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar size={14} />
                    <span>{formatDate(featured.published_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock size={14} />
                    <span>5 Menit Baca</span>
                  </div>
                  <div className="ml-auto inline-flex items-center gap-1 font-bold text-[#22B056] group-hover:translate-x-1 transition-transform">
                    <span>Baca Lengkap</span>
                    <ArrowRight size={16} />
                  </div>
                </div>
              </div>
            </Link>
          </div>
        )}

        {/* ── Articles Grid ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {(searchQuery === '' && selectedCategory === 'Semua' ? regularList : filtered).map((item) => (
            <Link
              key={item.id}
              href={`/artikel/${item.slug}`}
              className="group bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                {/* Visual Thumbnail or Gradient Header */}
                <div 
                  className="w-full h-36 rounded-2xl mb-5 flex items-center justify-center text-white relative overflow-hidden shadow-inner"
                  style={!item.thumbnail ? { background: 'linear-gradient(135deg, #0A2E1C, #169645)' } : undefined}
                >
                  {item.thumbnail ? (
                    <img
                      src={getMediaUrl(item.thumbnail)}
                      alt={item.judul}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <>
                      <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors" />
                      <BookOpen size={36} className="text-white/40 group-hover:scale-110 group-hover:text-[#22B056] transition-all duration-300" />
                    </>
                  )}
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-white/20 backdrop-blur-md text-white">
                    {item.kategori}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-gray-400 mb-2">
                  <Calendar size={13} />
                  <span>{formatDate(item.published_at)}</span>
                  <span>•</span>
                  <Clock size={13} />
                  <span>4 min baca</span>
                </div>

                <h3
                  className="text-lg font-bold text-gray-900 group-hover:text-green-700 transition-colors mb-3 line-clamp-2 leading-snug"
                >
                  {item.judul}
                </h3>

                <p className="text-gray-600 text-xs leading-relaxed line-clamp-3 mb-6">
                  {item.ringkasan}
                </p>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-gray-700 font-medium">
                  <div className="w-6 h-6 rounded-full bg-green-100 text-green-800 flex items-center justify-center font-bold text-[10px]">
                    {item.penulis.charAt(0)}
                  </div>
                  <span className="truncate max-w-[120px]">{item.penulis}</span>
                </div>

                <span className="text-xs font-bold text-green-700 group-hover:text-green-800 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                  Baca <ArrowRight size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="bg-white rounded-3xl p-16 text-center border border-gray-100 shadow-sm mt-4">
            <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
            <h3 className="text-lg font-bold text-gray-800 mb-1">Artikel tidak ditemukan</h3>
            <p className="text-gray-500 text-sm max-w-md mx-auto">
              Tidak ada artikel yang cocok dengan kata kunci &ldquo;{searchQuery}&rdquo;.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
