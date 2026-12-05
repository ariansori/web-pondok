'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Megaphone, Search, ChevronRight, Calendar, Eye, Pin, FileText, Image as ImageIcon } from 'lucide-react';
import { fetchMaklumat, MaklumatItem, getMediaUrl } from '@/lib/api';
import { MaklumatModal } from '@/components/ui/MaklumatModal';

const CATEGORIES = [
  { label: 'Semua', value: 'all' },
  { label: 'Maklumat Resmi', value: 'maklumat' },
  { label: 'Pengumuman', value: 'pengumuman' },
  { label: 'Berita Penting', value: 'berita' },
];

export default function MaklumatPage() {
  const [maklumatList, setMaklumatList] = useState<MaklumatItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeModal, setActiveModal] = useState<MaklumatItem | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetchMaklumat()
      .then((data) => {
        if (data) setMaklumatList(data);
      })
      .catch((err) => console.error('Gagal memuat maklumat:', err))
      .finally(() => setIsLoading(false));
  }, []);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Baru saja';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric', month: 'long', year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const filtered = maklumatList.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.kategori === selectedCategory;
    const matchSearch =
      item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.konten.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Banner Header ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Informasi</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Maklumat & Pengumuman</span>
          </nav>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-3 py-1 bg-white/10 text-white rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <Megaphone size={13} /> Warta Resmi Pesantren
            </span>
          </div>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 tracking-tight">
            Maklumat & Pengumuman
          </h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* ── Filters & Search ── */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari surat maklumat atau pengumuman..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 transition-all"
            />
          </div>
          <div className="flex gap-2 flex-wrap w-full md:w-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setSelectedCategory(cat.value)}
                className="px-4 py-2 rounded-xl text-xs font-bold transition-all"
                style={
                  selectedCategory === cat.value
                    ? { background: '#0A2E1C', color: '#ffffff', boxShadow: '0 2px 8px rgba(13,92,43,0.25)' }
                    : { background: '#f3f4f6', color: '#374151' }
                }
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── List Maklumat ── */}
        <div className="space-y-4">
          {isLoading ? (
            // Skeleton Loader UX
            [...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse bg-white rounded-2xl p-6 border border-gray-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-3 flex-1">
                  <div className="flex gap-2">
                    <div className="h-5 w-24 bg-gray-200 rounded-full"></div>
                    <div className="h-5 w-20 bg-gray-200 rounded-full"></div>
                  </div>
                  <div className="h-6 w-3/4 bg-gray-200 rounded"></div>
                  <div className="h-4 w-full bg-gray-200 rounded"></div>
                </div>
                <div className="h-10 w-32 bg-gray-200 rounded-xl"></div>
              </div>
            ))
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-gray-500 bg-white rounded-2xl border border-gray-100">
              Tidak ada maklumat yang sesuai dengan pencarian Anda.
            </div>
          ) : (
            filtered.map((item) => {
              const isPenting = Boolean(item.penting);
              const isPdf = item.file_url ? item.file_url.toLowerCase().endsWith('.pdf') : false;
              const hasFile = Boolean(item.file_url);

              return (
                <div
                  key={item.id}
                  className={`group bg-white rounded-2xl p-5 sm:p-6 border transition-all duration-300 hover:shadow-lg hover:border-green-300 ${
                    isPenting
                      ? 'border-[#169645]/40 shadow-[#169645]/5 bg-gradient-to-r from-[#EBF3EE]/60 to-white'
                      : 'border-gray-100'
                  }`}
                >
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
                    {/* Content Section */}
                    <div className="space-y-2.5 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {isPenting && (
                          <span className="px-2.5 py-1 bg-[#EBF3EE] text-[#0A2E1C] border border-[#D5E3DA] rounded-full text-xs font-extrabold flex items-center gap-1 shadow-xs">
                            <Pin size={12} className="rotate-45" /> PENTING / UTAMA
                          </span>
                        )}
                        <span className="px-2.5 py-1 bg-green-50 text-green-700 rounded-full text-xs font-bold uppercase tracking-wider">
                          {item.kategori}
                        </span>
                        {hasFile && (
                          <span className="px-2.5 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold flex items-center gap-1">
                            {isPdf ? <FileText size={12} /> : <ImageIcon size={12} />}
                            {isPdf ? 'Lampiran Dokumen PDF' : 'Lampiran Pamflet Foto'}
                          </span>
                        )}
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <Calendar size={13} />
                          {formatDate(item.published_at || item.created_at)}
                        </span>
                      </div>

                      <h2
                        className="text-lg sm:text-xl font-bold text-gray-900 group-hover:text-green-700 transition-colors cursor-pointer leading-snug"
                        onClick={() => setActiveModal(item)}
                      >
                        {item.judul}
                      </h2>

                      <p className="text-gray-600 text-sm line-clamp-2 leading-relaxed">
                        {item.konten}
                      </p>
                    </div>

                    {/* Right side: Thumbnail preview + Action button */}
                    <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end pt-3 md:pt-0 border-t md:border-t-0 border-gray-100 flex-shrink-0">
                      {hasFile && !isPdf && (
                        <div
                          onClick={() => setActiveModal(item)}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 cursor-pointer shrink-0 relative group/thumb hover:border-green-500 transition-colors"
                          title="Klik untuk melihat pamflet"
                        >
                          <img
                            src={getMediaUrl(item.file_url)}
                            alt={`Lampiran ${item.judul}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-110"
                          />
                          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center">
                            <Eye size={16} className="text-white drop-shadow" />
                          </div>
                        </div>
                      )}

                      <button
                        onClick={() => setActiveModal(item)}
                        className="px-4 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-xs hover:shadow"
                      >
                        <Eye size={14} /> Baca Maklumat
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Enhanced Modal Pembaca Surat Maklumat ── */}
      <MaklumatModal
        item={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}