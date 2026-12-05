'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { CalendarDays, Search, ChevronRight, Calendar, MapPin, X, Download, FileText, Image as ImageIcon } from 'lucide-react';
import { fetchAgenda, getErrorMessage, AgendaItem, getMediaUrl } from '@/lib/api';
import { formatDateShort, formatDateLong } from '@/lib/utils';

type AgendaStatus = AgendaItem['status'];

const ALL_CATEGORIES = 'Semua Kategori';

const STATUS_FILTERS: { label: string; value: 'all' | AgendaStatus }[] = [
  { label: 'Semua Status', value: 'all' },
  { label: 'Akan Datang', value: 'upcoming' },
  { label: 'Sedang Berlangsung', value: 'ongoing' },
  { label: 'Selesai', value: 'done' },
];

const STATUS_STYLES: Record<AgendaStatus, { bg: string; color: string; label: string }> = {
  upcoming: { bg: '#EBF5EB', color: '#169645', label: 'Akan Datang' },
  ongoing: { bg: '#FFF8E1', color: '#D4970E', label: 'Sedang Berlangsung' },
  done: { bg: '#F5F5F5', color: '#777777', label: 'Selesai' },
};

export default function PublicAgendaPage() {
  const [agendas, setAgendas] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AgendaStatus>('all');
  const [selectedCategory, setSelectedCategory] = useState(ALL_CATEGORIES);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<AgendaItem | null>(null);

  // Fetch di dalam effect lewat .then(): setState hanya dipanggil di callback, bukan sinkron.
  // `reloadKey` dinaikkan untuk memuat ulang (tombol "Coba Lagi").
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchAgenda({ limit: 100 })
      .then((data) => {
        if (cancelled) return;
        setAgendas(data);
        setError('');
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err, 'Gagal memuat agenda. Silakan coba lagi.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const retry = () => {
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  // Daftar kategori mengikuti data yang ada, sehingga selalu sama dengan yang diisi admin
  const categories = useMemo(() => {
    const unique = new Set(agendas.map((a) => a.kategori).filter((k): k is string => Boolean(k)));
    return [ALL_CATEGORIES, ...unique];
  }, [agendas]);

  const filtered = useMemo(() => {
    const keyword = searchQuery.toLowerCase();
    return agendas.filter((item) => {
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchCategory = selectedCategory === ALL_CATEGORIES || item.kategori === selectedCategory;
      const matchSearch =
        item.judul.toLowerCase().includes(keyword) ||
        (item.deskripsi?.toLowerCase().includes(keyword) ?? false) ||
        (item.lokasi?.toLowerCase().includes(keyword) ?? false);
      return matchStatus && matchCategory && matchSearch;
    });
  }, [agendas, statusFilter, selectedCategory, searchQuery]);

  // Tutup modal dengan tombol Escape
  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem]);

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
            <span className="text-white font-medium">Agenda & Kegiatan</span>
          </nav>
          <div className="flex items-center gap-2 mb-3">
            <span className="px-3 py-1 bg-white/10 text-white rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1.5">
              <CalendarDays size={13} /> Jadwal Kegiatan Santri
            </span>
          </div>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 tracking-tight">
            Agenda Pesantren Al-Fatich
          </h1>
          <p className="text-white/80 max-w-2xl text-sm sm:text-base leading-relaxed">
            Ikuti kalender acara, pengajian akbar, khataman Al-Qur&apos;an, peringatan hari besar Islam, dan jadwal akademik pondok pesantren.
          </p>
        </div>
      </div>

      {/* ── Main Container ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* ── Filter & Search Bar ── */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 mb-8 space-y-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-96">
              <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama agenda atau lokasi acara..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100 transition-all"
              />
            </div>

            {/* Status Pills */}
            <div className="flex gap-2 flex-wrap w-full md:w-auto">
              {STATUS_FILTERS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStatusFilter(s.value)}
                  className="px-4 py-2 rounded-xl text-xs font-bold transition-all"
                  style={
                    statusFilter === s.value
                      ? { background: '#0A2E1C', color: '#ffffff', boxShadow: '0 2px 8px rgba(13,92,43,0.25)' }
                      : { background: '#f3f4f6', color: '#374151' }
                  }
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter Pills */}
          {categories.length > 2 && (
            <div className="pt-3 border-t border-gray-100 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-xs font-semibold text-gray-500 whitespace-nowrap mr-1">Kategori:</span>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${selectedCategory === cat
                      ? 'bg-[#EBF3EE] text-[#0A2E1C] font-bold'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Agendas List ── */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm animate-pulse flex gap-5">
                <div className="w-20 h-24 bg-gray-200 rounded-xl" />
                <div className="flex-1 space-y-3">
                  <div className="h-4 bg-gray-200 rounded w-1/4" />
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-red-100 text-gray-600">
            <p className="font-semibold text-base text-red-700">{error}</p>
            <button
              onClick={retry}
              className="mt-4 px-5 py-2.5 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold text-sm transition-colors"
            >
              Coba Lagi
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 text-gray-500">
            <CalendarDays size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="font-semibold text-base">
              {agendas.length === 0 ? 'Belum ada agenda.' : 'Tidak ada agenda yang sesuai dengan filter.'}
            </p>
            {agendas.length > 0 && (
              <p className="text-sm text-gray-400 mt-1">Coba gunakan kata kunci lain atau ubah pilihan filter Anda.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((item) => {
              const dateInfo = formatDateShort(item.tanggal_mulai);
              const statusStyle = STATUS_STYLES[item.status] ?? STATUS_STYLES.upcoming;

              return (
                <div
                  key={item.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedItem(item)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedItem(item);
                    }
                  }}
                  className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-green-600"
                >
                  {/* Date Badge Banner */}
                  <div
                    className="flex-shrink-0 w-24 sm:w-28 flex flex-col items-center justify-center p-4 text-white text-center transition-colors"
                    style={{ background: 'linear-gradient(180deg, #169645, #0A2E1C)' }}
                  >
                    <span className="text-3xl sm:text-4xl font-black leading-none">{dateInfo.day}</span>
                    <span className="text-xs sm:text-sm font-bold text-green-200 uppercase mt-1 tracking-wider">
                      {dateInfo.month}
                    </span>
                    <span className="text-[10px] text-white/60 mt-1">{item.tanggal_mulai.slice(0, 4)}</span>
                  </div>

                  {/* Body Content */}
                  <div className="flex-1 p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-2 flex-wrap">
                        <span
                          className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                          style={{ background: statusStyle.bg, color: statusStyle.color }}
                        >
                          {statusStyle.label}
                        </span>
                        {item.kategori && (
                          <span className="text-[11px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md font-medium">
                            {item.kategori}
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-gray-900 text-base sm:text-lg group-hover:text-green-700 transition-colors mb-2 leading-snug">
                        {item.judul}
                      </h3>

                      {item.deskripsi && (
                        <p className="text-gray-600 text-xs sm:text-sm line-clamp-2 leading-relaxed mb-4">
                          {item.deskripsi}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
                      {item.lokasi ? (
                        <span className="flex items-center gap-1.5 truncate max-w-[200px]">
                          <MapPin size={14} className="text-green-600 flex-shrink-0" />
                          <span className="truncate">{item.lokasi}</span>
                        </span>
                      ) : (
                        <span />
                      )}

                      <span className="text-green-700 font-bold group-hover:translate-x-1 transition-transform flex items-center gap-1">
                        Detail <ChevronRight size={14} />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Detail Modal ── */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="agenda-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative animate-fade-in"
          >
            <button
              onClick={() => setSelectedItem(null)}
              aria-label="Tutup"
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2 mb-3">
              <span
                className="text-xs font-bold px-3 py-1 rounded-full"
                style={{
                  background: (STATUS_STYLES[selectedItem.status] ?? STATUS_STYLES.upcoming).bg,
                  color: (STATUS_STYLES[selectedItem.status] ?? STATUS_STYLES.upcoming).color,
                }}
              >
                {(STATUS_STYLES[selectedItem.status] ?? STATUS_STYLES.upcoming).label}
              </span>
              {selectedItem.kategori && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md font-medium">
                  {selectedItem.kategori}
                </span>
              )}
            </div>

            <h3
              id="agenda-modal-title"
              className="text-xl sm:text-2xl font-bold text-gray-900 mb-4 tracking-tight"
            >
              {selectedItem.judul}
            </h3>

            <div className="space-y-3 bg-gray-50 rounded-2xl p-4 mb-5 text-sm text-gray-700">
              <div className="flex items-start gap-3">
                <Calendar size={18} className="text-green-700 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">Tanggal Pelaksanaan</p>
                  <p className="text-gray-600">
                    {formatDateLong(selectedItem.tanggal_mulai)}
                    {selectedItem.tanggal_selesai && ` s/d ${formatDateLong(selectedItem.tanggal_selesai)}`}
                  </p>
                </div>
              </div>

              {selectedItem.lokasi && (
                <div className="flex items-start gap-3">
                  <MapPin size={18} className="text-green-700 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Lokasi Acara</p>
                    <p className="text-gray-600">{selectedItem.lokasi}</p>
                  </div>
                </div>
              )}
            </div>

            {selectedItem.deskripsi && (
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Keterangan Kegiatan</p>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line">{selectedItem.deskripsi}</p>
              </div>
            )}

            {/* Pamflet / Poster Acara */}
            {selectedItem.gambar_url && (
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Pamflet / Poster Resmi</p>
                {selectedItem.gambar_url.endsWith('.pdf') ? (
                  <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                    <FileText size={32} className="text-red-500 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-800">Dokumen PDF Resmi</p>
                      <p className="text-xs text-gray-400 truncate">{selectedItem.gambar_url.split('/').pop()}</p>
                    </div>
                    <a
                      href={getMediaUrl(selectedItem.gambar_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="shrink-0 px-3 py-2 bg-red-50 text-red-700 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-red-100 transition-colors"
                    >
                      <Download size={13} /> Buka PDF
                    </a>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-full rounded-2xl overflow-hidden border border-gray-200 bg-gray-50">
                      <img
                        src={getMediaUrl(selectedItem.gambar_url)}
                        alt={`Pamflet ${selectedItem.judul}`}
                        className="w-full object-contain max-h-72"
                      />
                    </div>
                    <a
                      href={getMediaUrl(selectedItem.gambar_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="w-full flex items-center justify-center gap-2 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-semibold transition-colors"
                    >
                      <Download size={15} /> Unduh Pamflet
                    </a>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setSelectedItem(null)}
              className="w-full py-3 bg-green-700 hover:bg-green-800 text-white rounded-xl font-bold text-sm transition-colors shadow-md"
            >
              Tutup Rincian
            </button>
          </div>
        </div>
      )}
    </div>
  );
}