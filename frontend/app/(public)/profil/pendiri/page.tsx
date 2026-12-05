'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Award, MapPin, Calendar, Quote, BookOpen, HeartHandshake, Sparkles, User } from 'lucide-react';
import Link from 'next/link';
import { fetchPendiri, getMediaUrl, PendiriItem } from '@/lib/api';

const DEFAULT_PENDIRI: PendiriItem[] = [
  {
    id: 1,
    nama: "KH. Ali Tamam bin Mu'abih. Abdul Mu'in",
    gelar: "Pendiri & Pengasuh Utama",
    jabatan: "Pengasuh Pondok Pesantren Al-Fatich",
    periode: "Pendiri sejak 1988",
    tempat_tanggal_lahir: "Tambak Osowilangun, Surabaya",
    foto_url: null,
    bio_singkat:
      "KH. Ali Tamam bin Mu'abih. Abdul Mu'in adalah seorang ulama kharismatik yang mendedikasikan seluruh hidupnya untuk pendidikan Islam. Beliau lahir dan besar di lingkungan pesantren, sehingga semangat keilmuan Islam telah mengakar dalam dirinya sejak kecil.",
    riwayat_pendidikan:
      "Mengenyam pendidikan salaf di berbagai pesantren terkemuka di tanah Jawa, mendalami kitab turats, fiqih, tafsir, dan tasawuf dengan sanad keilmuan yang kokoh bersambung kepada para ulama salafus sholih.",
    perjuangan:
      "Pada tahun 1988, bersama sang istri tercinta Nyai Hj. Nah'ah binti Mbah H. Sa'id, beliau mendirikan Pondok Pesantren Al-Fatich di Tambak Osowilangun V/10 Kecamatan Benowo Kota Surabaya. Diawali dengan 8 santri generasi pertama, pesantren ini tumbuh menjadi lembaga pendidikan Islam yang terpercaya dan disegani.",
    visi_misi:
      "Beliau berkomitmen menjadikan Al-Fatich sebagai pesantren salafi yang tidak hanya mewarisi tradisi keilmuan Islam klasik melalui kajian kitab kuning, tetapi juga mempersiapkan santri untuk menghadapi tantangan zaman modern dengan wawasan yang luas dan akhlaq yang mulia.",
    kutipan:
      "Tekun dalam Bertafaqquh fid-Din, Amanah dalam Berkhidmah dan Teguh dalam Perjuangan Agama dan Bangsa.",
    sort_order: 1,
    aktif: true,
  },
  {
    id: 2,
    nama: "Nyai Hj. Nah'ah binti Mbah H. Sa'id",
    gelar: "Pendiri & Pengasuh Pondok Putri",
    jabatan: "Pembina Asrama Santriwati PP Al-Fatich",
    periode: "Pendiri sejak 1988",
    tempat_tanggal_lahir: "Tambak Osowilangun, Surabaya",
    foto_url: null,
    bio_singkat:
      "Nyai Hj. Nah'ah binti Mbah H. Sa'id adalah sosok ibunda teladan yang setia mendampingi perjuangan KH. Ali Tamam sejak awal perintisan pesantren. Beliau dikenal sangat penuh kasih sayang, tawadhu', dan mengayomi seluruh santriwati bagaikan anak kandung sendiri.",
    riwayat_pendidikan:
      "Pendidikan agama berbasis kultur pesantren salaf putri, pengasuhan akhlaq karimah, tahsin Al-Qur'an, dan bimbingan adab an-nisa.",
    perjuangan:
      "Turut serta secara langsung dalam meletakkan pondasi berdirinya PP Al-Fatich pada tahun 1988. Bersama KH. Ali Tamam, beliau mengurus kebutuhan santri generasi awal dengan segala kesederhanaan dan keikhlasan hingga pondok berkembang pesat.",
    visi_misi:
      "Menanamkan nilai-nilai keibuan, kesucian hati, ketertiban ibadah harian, serta melahirkan generasi santriwati yang sholihah, mandiri, dan berakhlak mulia di tengah masyarakat.",
    kutipan:
      "Keikhlasan dalam berkhidmah dan kesabaran dalam mendidik adalah kunci utama menggapai ridha Allah dan keberkahan hidup.",
    sort_order: 2,
    aktif: true,
  },
];

export default function PendiriPage() {
  const [pendiriList, setPendiriList] = useState<PendiriItem[]>(DEFAULT_PENDIRI);
  const [activeId, setActiveId] = useState<number>(DEFAULT_PENDIRI[0].id);

  useEffect(() => {
    let cancelled = false;
    fetchPendiri()
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setPendiriList(data);
          setActiveId(data[0].id);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const activeFounder = pendiriList.find((p) => p.id === activeId) || pendiriList[0] || DEFAULT_PENDIRI[0];

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Hero / Breadcrumbs ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Bio Pendiri</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl font-bold tracking-tight">
            Biografi Pendiri & Pengasuh
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Menelusuri jejak perjuangan, khidmah, dan filosofi kepemimpinan muassis Pondok Pesantren Salafi Al-Fatich Surabaya.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* ── Switcher Tab (Jika ada 2 atau lebih pendiri) ── */}
        {pendiriList.length > 1 && (
          <div className="mb-10 flex flex-wrap gap-3 p-1.5 bg-white rounded-2xl shadow-sm border border-gray-100 w-max max-w-full">
            {pendiriList.map((item) => {
              const isSelected = item.id === activeFounder.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveId(item.id)}
                  className={`flex items-center gap-2.5 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                    isSelected
                      ? 'bg-green-700 text-white shadow-sm'
                      : 'text-gray-600 hover:text-green-800 hover:bg-gray-50'
                  }`}
                >
                  <span className="text-base">
                    {item.nama.includes('Nyai') ? '🧕' : '👳'}
                  </span>
                  <span>{item.nama}</span>
                  {item.gelar && (
                    <span
                      className={`hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {item.gelar}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* ── Grid Layout ── */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* ── Kolom Kiri: Profil Card Sticky ── */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-3xl p-6 shadow-md border border-gray-100 text-center sticky top-24">
              <div
                className="w-32 h-32 rounded-2xl mx-auto mb-4 flex items-center justify-center text-5xl overflow-hidden shadow-inner border-2 border-green-100"
                style={{ background: 'linear-gradient(135deg, #169645, #0A2E1C)' }}
              >
                {activeFounder.foto_url ? (
                  <img
                    src={getMediaUrl(activeFounder.foto_url)}
                    alt={activeFounder.nama}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{activeFounder.nama.includes('Nyai') ? '🧕' : '👳'}</span>
                )}
              </div>

              <h2
                className="font-bold text-gray-900 text-xl mb-1 leading-snug"
              >
                {activeFounder.nama}
              </h2>

              <p className="text-green-700 font-semibold text-xs sm:text-sm mb-1">
                {activeFounder.gelar || 'Pendiri Pesantren'}
              </p>
              {activeFounder.jabatan && (
                <p className="text-gray-500 text-xs mb-4">{activeFounder.jabatan}</p>
              )}

              <div className="text-xs text-gray-500 bg-gray-50 rounded-2xl p-4 space-y-2 border border-gray-100 text-left">
                {activeFounder.periode && (
                  <div className="flex items-center gap-2">
                    <Calendar size={14} className="text-green-600 shrink-0" />
                    <span>{activeFounder.periode}</span>
                  </div>
                )}
                {activeFounder.tempat_tanggal_lahir && (
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-green-600 shrink-0" />
                    <span>{activeFounder.tempat_tanggal_lahir}</span>
                  </div>
                )}
              </div>

              {/* Selector ringkas untuk mobile / switch */}
              {pendiriList.length > 1 && (
                <div className="mt-5 pt-4 border-t border-gray-100 text-left">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider block mb-2">
                    Tokoh Pendiri Lainnya:
                  </span>
                  <div className="space-y-1.5">
                    {pendiriList
                      .filter((p) => p.id !== activeFounder.id)
                      .map((other) => (
                        <button
                          key={other.id}
                          onClick={() => setActiveId(other.id)}
                          className="w-full text-left px-3 py-2 rounded-xl bg-gray-50 hover:bg-green-50 text-xs text-gray-700 hover:text-green-700 font-medium transition-colors flex items-center justify-between"
                        >
                          <span className="truncate">{other.nama}</span>
                          <ChevronRight size={13} className="text-gray-400 shrink-0 ml-1" />
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ── Kolom Kanan: Detail Biografi ── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Latar Belakang */}
            {activeFounder.bio_singkat && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <User size={18} className="text-green-700" />
                  <h3 className="font-bold text-gray-900 text-lg">Latar Belakang & Masa Awal</h3>
                </div>
                <p className="text-gray-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {activeFounder.bio_singkat}
                </p>
              </div>
            )}

            {/* Kisah Perjuangan Mendirikan */}
            {activeFounder.perjuangan && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <HeartHandshake size={18} className="text-green-700" />
                  <h3 className="font-bold text-gray-900 text-lg">Perjuangan Mendirikan Al-Fatich (1988)</h3>
                </div>
                <p className="text-gray-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {activeFounder.perjuangan}
                </p>
              </div>
            )}

            {/* Riwayat Pendidikan & Sanad */}
            {activeFounder.riwayat_pendidikan && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <BookOpen size={18} className="text-green-700" />
                  <h3 className="font-bold text-gray-900 text-lg">Riwayat Keilmuan & Sanad Pesantren</h3>
                </div>
                <p className="text-gray-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {activeFounder.riwayat_pendidikan}
                </p>
              </div>
            )}

            {/* Visi & Komitmen */}
            {activeFounder.visi_misi && (
              <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-gray-100">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles size={18} className="text-green-700" />
                  <h3 className="font-bold text-gray-900 text-lg">Visi & Komitmen Pendidikan</h3>
                </div>
                <p className="text-gray-600 leading-relaxed text-sm sm:text-base whitespace-pre-line">
                  {activeFounder.visi_misi}
                </p>
              </div>
            )}

            {/* Filosofi Kepemimpinan / Kutipan */}
            {activeFounder.kutipan && (
              <div className="bg-[#EBF3EE] rounded-3xl p-6 sm:p-7 shadow-sm border border-[#D5E3DA]">
                <div className="flex items-center gap-2 mb-3">
                  <Quote size={18} className="text-[#0A2E1C]" />
                  <h3 className="font-bold text-[#0A2E1C] text-lg">Filosofi Kepemimpinan & Mutiara Hikmah</h3>
                </div>
                <blockquote
                  className="border-l-4 border-[#169645] pl-4 italic text-gray-700 text-sm sm:text-base leading-relaxed my-3"
                >
                  &ldquo;{activeFounder.kutipan}&rdquo;
                </blockquote>
                <p className="text-gray-500 text-xs mt-3">
                  — Nasihat & Nilai Luhur yang diwariskan oleh {activeFounder.nama}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
