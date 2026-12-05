'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Network, ZoomIn, Download, ExternalLink, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { fetchProfil, getMediaUrl } from '@/lib/api';

const DEFAULT_ORG = {
  pengasuh: { label: 'Pengasuh', name: 'KH. Ali Tamam bin Mu\'abih. Abdul Mu\'in', sub: 'Pendiri & Pengasuh Utama' },
  wakil: { label: 'Wakil Pengasuh', name: 'Nyai Hj. Nah\'ah binti Mbah H. Sa\'id', sub: 'Pengasuh Pondok Putri' },
  ketua: { label: 'Ketua Yayasan', name: 'H. Ahmad Fauzan, S.Pd.', sub: 'Ketua Umum Yayasan' },
  divisi: [
    { label: 'Madrasah Diniyah', name: 'Ust. Muhammad Sholeh', role: 'Koordinator Pendidikan Diniyah' },
    { label: 'Madrasah Al-Qur\'an', name: 'Ust. Hafidz Qur\'ani', role: 'Koordinator Tahfidz Al-Qur\'an' },
    { label: 'Kepala RA/MI', name: 'Ustadzah Khodijah, S.Pd.', role: 'Kepala RA & MI Al-Fatich' },
    { label: 'Kepala MTs', name: 'H. Miftahul Ulum, M.Pd.', role: 'Kepala MTs Al-Fatich' },
    { label: 'Kepala MA', name: 'Drs. Abdul Hamid', role: 'Kepala MA Al-Fatich' },
    { label: 'Bag. Administrasi', name: 'Ahmad Rizki, S.E.', role: 'Kepala Tata Usaha & Keuangan' },
  ],
};

function OrgCard({ name, label, sub, color = '#169645' }: { name: string; label: string; sub: string; color?: string }) {
  return (
    <div
      className="bg-white rounded-2xl p-4 shadow-md border-t-4 text-center min-w-[180px] max-w-xs"
      style={{ borderColor: color }}
    >
      <div
        className="w-12 h-12 rounded-full mx-auto mb-2 flex items-center justify-center text-white text-lg shadow-sm"
        style={{ background: `linear-gradient(135deg, ${color}, #0A2E1C)` }}
      >
        👳
      </div>
      <p className="text-xs font-bold uppercase tracking-wide mb-1" style={{ color }}>
        {label}
      </p>
      <p className="font-bold text-gray-900 text-sm leading-snug">{name}</p>
      <p className="text-gray-400 text-xs mt-1">{sub}</p>
    </div>
  );
}

export default function StrukturPage() {
  const [profil, setProfil] = useState<any>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchProfil()
      .then((data) => {
        if (!cancelled && data) setProfil(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const fotoBagan = profil?.struktur_organisasi_foto;
  const deskripsiBagan =
    profil?.struktur_organisasi_deskripsi ||
    'Bagan struktur organisasi kepengurusan dan dewan pengasuh Pondok Pesantren Salafi Al-Fatich Surabaya.';

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Header ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Struktur Organisasi</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl font-bold tracking-tight">
            Struktur Organisasi
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl">
            Susunan kepengurusan, dewan pengasuh, dan pimpinan unit pendidikan Pondok Pesantren Salafi Al-Fatich Surabaya.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {/* ── Jika Ada Gambar Bagan Struktur yang Diunggah Admin ── */}
        {fotoBagan ? (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-lg border border-gray-100 text-center">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-gray-100 pb-4">
                <div className="text-left">
                  <h2 className="text-xl font-bold text-gray-900">
                    Bagan Resmi Kepengurusan
                  </h2>
                  <p className="text-xs text-gray-500 mt-1">{deskripsiBagan}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-green-50 text-green-700 hover:bg-green-100 rounded-xl text-xs font-bold transition-colors"
                  >
                    <ZoomIn size={14} /> Perbesar Gambar
                  </button>
                  <a
                    href={getMediaUrl(fotoBagan)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition-colors"
                  >
                    <ExternalLink size={14} /> Buka Tab Baru
                  </a>
                </div>
              </div>

              {/* Tampilan Gambar Bagan */}
              <div
                onClick={() => setModalOpen(true)}
                className="cursor-zoom-in group relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 p-2 sm:p-4 inline-block max-w-full"
              >
                <img
                  src={getMediaUrl(fotoBagan)}
                  alt="Bagan Struktur Organisasi PP Al-Fatich"
                  className="mx-auto rounded-xl shadow-sm max-h-[750px] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                />
              </div>
            </div>

            {/* Modal Lightbox Perbesar */}
            {modalOpen && (
              <div
                onClick={() => setModalOpen(false)}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in cursor-zoom-out"
              >
                <div className="relative max-w-6xl max-h-[92vh] overflow-auto rounded-2xl bg-white p-2 sm:p-4 shadow-2xl">
                  <img
                    src={getMediaUrl(fotoBagan)}
                    alt="Bagan Struktur Organisasi Full"
                    className="w-full h-auto object-contain max-h-[85vh] rounded-lg"
                  />
                  <div className="text-center mt-2 text-xs text-gray-500">
                    Klik di mana saja untuk menutup pratinjau
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* ── Fallback Susunan Bagan Kartu Default Bila Belum Unggah Gambar ── */
          <div className="space-y-12">
            <div className="text-center max-w-xl mx-auto mb-8">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                Bagan Kepengurusan Pesantren
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">{deskripsiBagan}</p>
            </div>

            {/* Top Level: Pengasuh & Pendiri */}
            <div className="flex flex-col sm:flex-row justify-center items-center gap-6">
              <OrgCard {...DEFAULT_ORG.pengasuh} color="#169645" />
              <OrgCard {...DEFAULT_ORG.wakil} color="#169645" />
            </div>

            <div className="flex justify-center -my-6">
              <div className="w-0.5 h-10 bg-green-300" />
            </div>

            {/* Ketua Yayasan */}
            <div className="flex justify-center">
              <OrgCard {...DEFAULT_ORG.ketua} color="#F4B41A" />
            </div>

            <div className="flex justify-center -my-6">
              <div className="w-0.5 h-10 bg-green-300" />
            </div>

            {/* Division Level */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
              {DEFAULT_ORG.divisi.map((d) => (
                <div key={d.label} className="bg-white rounded-2xl p-4 shadow-md border border-gray-100 text-center card-hover">
                  <div
                    className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center text-white"
                    style={{ background: 'linear-gradient(135deg, #169645, #0A2E1C)' }}
                  >
                    👤
                  </div>
                  <p className="text-xs font-bold text-green-700 uppercase tracking-wide mb-1">{d.label}</p>
                  <p className="font-bold text-gray-900 text-sm">{d.name}</p>
                  <p className="text-gray-400 text-xs mt-1">{d.role}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
