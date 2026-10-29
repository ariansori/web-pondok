'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Calendar, MapPin, ChevronRight, Pin, Eye, FileText, Image as ImageIcon } from 'lucide-react';
import { formatDateShort } from '@/lib/utils';
import { fetchAgenda, fetchMaklumat, AgendaItem, MaklumatItem, getMediaUrl } from '@/lib/api';
import { MaklumatModal } from '@/components/ui/MaklumatModal';

const STATUS_STYLES = {
  upcoming: { bg: '#EBF5EB', color: '#169645', label: 'Upcoming' },
  ongoing: { bg: '#FFF8E1', color: '#D4970E', label: 'Berlangsung' },
  done: { bg: '#F5F5F5', color: '#777', label: 'Selesai' },
};

export function AgendaMaklumatSection() {
  const [agendas, setAgendas] = useState<AgendaItem[]>([]);
  const [maklumats, setMaklumats] = useState<MaklumatItem[]>([]);
  const [activeMaklumatModal, setActiveMaklumatModal] = useState<MaklumatItem | null>(null);

  const [loadingAgenda, setLoadingAgenda] = useState(true);
  const [loadingMaklumat, setLoadingMaklumat] = useState(true);

  useEffect(() => {
    // Fetch 4 Agenda Terdekat
    fetchAgenda({ limit: 4, status: 'upcoming' })
      .then(data => {
        if (data) setAgendas(data);
      })
      .catch(err => console.error("Gagal load agenda:", err))
      .finally(() => setLoadingAgenda(false));

    // Fetch 3 Maklumat Terbaru
    fetchMaklumat({ limit: 3 })
      .then(data => {
        if (data) setMaklumats(data);
      })
      .catch(err => console.error("Gagal load maklumat:", err))
      .finally(() => setLoadingMaklumat(false));
  }, []);

  const formatTanggal = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <section id="informasi-pesantren" className="py-16 md:py-20" style={{ background: 'var(--color-off-white)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12">

          {/* ========================================= */}
          {/* KOLOM KIRI: AGENDA PESANTREN              */}
          {/* ========================================= */}
          <div className="flex flex-col">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="badge-green mb-2 inline-block">Kegiatan</span>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F1713]">
                  Agenda Pesantren
                </h2>
              </div>
              <Link href="/informasi/agenda" className="text-green-700 font-semibold text-sm md:text-base flex items-center gap-1 hover:gap-2 transition-all">
                Lihat Semua <ChevronRight size={18} />
              </Link>
            </div>

            <div className="flex flex-col gap-4">
              {loadingAgenda ? (
                // UX: Skeleton Loading Agenda
                [...Array(4)].map((_, i) => (
                  <div key={i} className="animate-pulse flex bg-white rounded-2xl border border-gray-100 h-28 overflow-hidden">
                    <div className="w-20 md:w-24 bg-gray-200"></div>
                    <div className="flex-1 p-4 md:p-5 space-y-3">
                      <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    </div>
                  </div>
                ))
              ) : agendas.length === 0 ? (
                <div className="p-8 text-center text-gray-500 bg-white rounded-2xl border border-gray-100">
                  Belum ada agenda terdekat.
                </div>
              ) : (
                agendas.map((item) => {
                  const dateInfo = formatDateShort(item.tanggal_mulai);
                  const statusStyle = STATUS_STYLES[item.status] || STATUS_STYLES.upcoming;

                  return (
                    <div key={item.id} className="group bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-lg transition-all duration-300 flex">
                      <div className="flex-shrink-0 w-20 md:w-24 flex flex-col items-center justify-center p-4 text-white transition-colors" style={{ background: 'linear-gradient(180deg, #169645, #0D5C2B)' }}>
                        <span className="text-3xl md:text-4xl font-extrabold leading-none">{dateInfo.day}</span>
                        <span className="text-xs md:text-sm font-medium text-green-200 uppercase mt-1">{dateInfo.month}</span>
                      </div>
                      <div className="flex-1 p-4 md:p-5">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                            {statusStyle.label}
                          </span>
                          <span className="text-[10px] md:text-xs text-gray-400">{item.kategori}</span>
                        </div>
                        <h3 className="font-bold text-gray-900 text-sm md:text-base leading-snug mb-2 group-hover:text-green-700 transition-colors">
                          {item.judul}
                        </h3>
                        {item.lokasi && (
                          <div className="flex items-center gap-1.5 text-gray-500 text-sm md:text-base">
                            <MapPin size={16} className="flex-shrink-0" />
                            <span className="truncate">{item.lokasi}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ========================================= */}
          {/* KOLOM KANAN: MAKLUMAT & PENGUMUMAN        */}
          {/* ========================================= */}
          <div className="flex flex-col">
            <div className="flex items-end justify-between mb-6">
              <div>
                <span className="badge-gold mb-2 inline-block">
                  Warta Resmi
                </span>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-[#0F1713]">
                  Maklumat Terbaru
                </h2>
              </div>
              <Link href="/informasi/maklumat" className="text-green-700 font-semibold text-sm md:text-base flex items-center gap-1 hover:gap-2 transition-all">
                Lihat Semua <ChevronRight size={18} />
              </Link>
            </div>

            <div className="flex flex-col gap-4">
              {loadingMaklumat ? (
                // UX: Skeleton Loading Maklumat
                [...Array(3)].map((_, i) => (
                  <div key={i} className="animate-pulse block bg-white rounded-2xl p-4 md:p-5 border border-gray-100 space-y-3">
                    <div className="flex gap-2 mb-2">
                      <div className="h-4 bg-gray-200 rounded-full w-20"></div>
                      <div className="h-4 bg-gray-200 rounded-full w-24"></div>
                    </div>
                    <div className="h-5 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  </div>
                ))
              ) : maklumats.length === 0 ? (
                <div className="p-8 text-center text-gray-500 bg-white rounded-2xl border border-gray-100">
                  Belum ada maklumat terbaru.
                </div>
              ) : (
                maklumats.map((item) => {
                  const isPenting = Boolean(item.penting);
                  const isPdf = item.file_url ? item.file_url.toLowerCase().endsWith('.pdf') : false;
                  const hasFile = Boolean(item.file_url);

                  return (
                    <div
                      key={item.id}
                      onClick={() => setActiveMaklumatModal(item)}
                      className={`group cursor-pointer bg-white rounded-2xl p-4 md:p-5 border transition-all duration-300 hover:shadow-lg hover:border-green-300 ${
                        isPenting
                          ? 'border-amber-300 shadow-amber-500/5 bg-gradient-to-r from-amber-50/30 to-white'
                          : 'border-gray-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            {isPenting && (
                              <span className="px-2 py-0.5 bg-amber-100 text-amber-900 rounded-full text-[10px] md:text-xs font-extrabold flex items-center gap-1 shadow-xs">
                                <Pin size={10} className="rotate-45" /> PENTING
                              </span>
                            )}
                            <span className="px-2 py-0.5 bg-green-50 text-green-700 rounded-full text-[10px] md:text-xs font-bold uppercase">
                              {item.kategori}
                            </span>
                            {hasFile && (
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full text-[10px] md:text-xs font-semibold flex items-center gap-1">
                                {isPdf ? <FileText size={10} /> : <ImageIcon size={10} />}
                                {isPdf ? 'PDF' : 'Pamflet'}
                              </span>
                            )}
                            <span className="text-[10px] md:text-xs text-gray-500 flex items-center gap-1">
                              <Calendar size={12} />
                              {formatTanggal(item.published_at || item.created_at)}
                            </span>
                          </div>

                          <h3 className="font-bold text-gray-900 text-sm md:text-base group-hover:text-green-700 transition-colors mb-1.5 leading-snug">
                            {item.judul}
                          </h3>

                          <p className="text-gray-600 text-xs md:text-sm line-clamp-2 leading-relaxed">
                            {item.konten}
                          </p>
                        </div>

                        {/* Thumbnail pamflet if available */}
                        {hasFile && !isPdf && (
                          <div className="w-14 h-14 rounded-xl overflow-hidden bg-gray-100 border border-gray-200 shrink-0 relative group-hover:border-green-500 transition-colors">
                            <img
                              src={getMediaUrl(item.file_url)}
                              alt={`Lampiran ${item.judul}`}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Eye size={14} className="text-white drop-shadow" />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between text-xs font-semibold text-green-700 group-hover:text-green-800">
                        <span className="flex items-center gap-1">
                          <Eye size={13} /> Baca Maklumat Lengkap
                        </span>
                        <ChevronRight size={14} className="transition-transform group-hover:translate-x-1" />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Enhanced Modal Pembaca Surat Maklumat ── */}
      <MaklumatModal
        item={activeMaklumatModal}
        onClose={() => setActiveMaklumatModal(null)}
      />
    </section>
  );
}