'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, ZoomIn, X, Sparkles, Image as ImageIcon } from 'lucide-react';
import Link from 'next/link';
import { fetchFilosofi, fetchProfil, getMediaUrl, FilosofiItem } from '@/lib/api';

const DEFAULT_FILOSOFI: Array<{ simbol: string; makna: string; gambar: string }> = [
  {
    simbol: "Ka'bah",
    makna: 'Simbol kiblat umat Islam dan pusat peribadatan, melambangkan orientasi pesantren yang selalu berpedoman pada ajaran Islam yang bersumber dari Makkah Al-Mukarramah.',
    gambar: '',
  },
  {
    simbol: "Kitab Suci Al-Qur'an",
    makna: "Melambangkan bahwa PP Al-Fatich menjadikan Al-Qur'an sebagai sumber utama ilmu, pedoman hidup, dan pilar utama seluruh kegiatan pendidikan.",
    gambar: '',
  },
  {
    simbol: 'Pena & Tradisi Keilmuan',
    makna: 'Simbol keilmuan, kepenulisan, dan tradisi intelektual Islam. Melambangkan semangat para santri dalam menimba dan menyebarkan ilmu pengetahuan yang bermanfaat.',
    gambar: '',
  },
  {
    simbol: 'Menara Masjid & Syi\'ar',
    makna: 'Melambangkan keagungan Islam, seruan dakwah (adzan), dan tekad pesantren dalam menjaga syi\'ar agama Islam di tengah masyarakat.',
    gambar: '',
  },
  {
    simbol: 'Bola Dunia & Wawasan Global',
    makna: 'Melambangkan wawasan global santri Al-Fatich yang berakar kuat pada nilai salaf namun siap mengarungi dan menjawab tantangan peradaban dunia modern.',
    gambar: '',
  },
];

export default function FilosofiPage() {
  const [filosofiList, setFilosofiList] = useState<FilosofiItem[]>([]);
  const [profil, setProfil] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchFilosofi().catch(() => []),
      fetchProfil().catch(() => null),
    ]).then(([filosofiData, profilData]) => {
      if (cancelled) return;
      if (Array.isArray(filosofiData) && filosofiData.length > 0) {
        setFilosofiList(filosofiData);
      } else {
        setFilosofiList(
          DEFAULT_FILOSOFI.map((item, idx) => ({
            id: idx + 1,
            simbol: item.simbol,
            makna: item.makna,
            gambar: item.gambar,
            sort_order: idx + 1,
          }))
        );
      }
      if (profilData) {
        setProfil(profilData);
      }
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const fotoLambang = profil?.lambang_foto || '/lambang-alfatich.png';
  const deskripsiLambang =
    profil?.lambang_deskripsi ||
    'Lambang resmi Pondok Pesantren Salafi Al-Fatich Surabaya memuat simbol-simbol luhur yang merefleksikan perpaduan nilai tauhid, sumber keilmuan Al-Qur\'an dan Sunnah, tradisi intelektual salafus shalih, syi\'ar dakwah Islam, serta wawasan peradaban global.';

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Hero Section ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white transition-colors">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Filosofi Lambang</span>
          </nav>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-sm mb-3">
            <Sparkles size={13} className="text-[#22B056]" />
            <span>Identitas Visual & Simbolik</span>
          </div>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Filosofi Lambang PP Al-Fatich
          </h1>
          <p className="text-white/80 mt-3 max-w-2xl text-sm sm:text-base leading-relaxed">
            Setiap goresan, lambang, dan warna dalam logo resmi pesantren mengandung makna mendalam yang merepresentasikan nilai-nilai Islam, khazanah salaf, dan visi perjuangan umat.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {/* ── 1. Showcase Lambang Utama (Di Paling Atas) ── */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-xl border border-gray-100 relative overflow-hidden">
          {/* Subtle decorative background gradient */}
          <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 rounded-full bg-green-50/60 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-80 h-80 rounded-full bg-[#EBF3EE]/60 blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 lg:gap-12">
            {/* Box Preview Lambang Resmi */}
            <div className="relative group shrink-0">
              <div
                onClick={() => setLightboxOpen(true)}
                className="w-48 h-48 sm:w-56 sm:h-56 rounded-3xl bg-gradient-to-b from-[#EBF3EE]/40 via-white to-[#EBF3EE]/30 p-4 border-2 border-green-700/15 shadow-xl shadow-green-900/5 flex items-center justify-center cursor-zoom-in transition-transform duration-300 group-hover:scale-105"
              >
                <img
                  src={getMediaUrl(fotoLambang)}
                  alt="Lambang Resmi PP Al-Fatich"
                  className="max-h-full max-w-full object-contain drop-shadow-md"
                />
              </div>

              <button
                onClick={() => setLightboxOpen(true)}
                className="mt-3 mx-auto flex items-center justify-center gap-1.5 text-xs font-semibold text-green-700 hover:text-green-800 transition-colors"
              >
                <ZoomIn size={14} /> Lihat Lambang Penuh
              </button>
            </div>

            {/* Narasi Pengantar Lambang */}
            <div className="flex-1 text-center md:text-left">
              <span className="inline-block px-3 py-1 rounded-full bg-green-100/70 text-green-800 text-xs font-bold tracking-wide uppercase mb-3">
                Lambang Resmi Pesantren
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 tracking-tight">
                Untaian Makna dalam Lambang PP Al-Fatich
              </h2>
              <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                {deskripsiLambang}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-4 pt-4 border-t border-gray-100 text-xs text-gray-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-green-600" /> Pondok Pesantren Salafi Al-Fatich
                </span>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className="w-2 h-2 rounded-full bg-[#169645]" /> Tambak Osowilangun, Surabaya
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 2. Bagian-Bagian Filosofi Lambang (Potongan Gambar, Nama, Makna) ── */}
        <div className="space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">Bedah Makna Visual</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1 tracking-tight">
              Bagian-Bagian Elemen Lambang
            </h2>
            <p className="text-gray-500 text-xs sm:text-sm mt-2">
              Setiap komponen pada lambang Al-Fatich membawa pesan mendalam yang melandasi kepribadian dan arah langkah santri.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filosofiList.map((item, i) => (
              <div
                key={item.id ?? item.simbol + i}
                className="group bg-white rounded-3xl p-6 shadow-md border border-gray-100 card-hover transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Potongan Gambar Elemen */}
                  <div className="relative w-full h-44 rounded-2xl bg-gradient-to-b from-gray-50/80 to-[#EBF3EE]/20 border border-gray-100 p-4 mb-5 flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-[1.02]">
                    {item.gambar ? (
                      <img
                        src={getMediaUrl(item.gambar)}
                        alt={item.simbol}
                        className="max-h-full max-w-full object-contain drop-shadow-sm"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center text-center p-3">
                        <div className="w-16 h-16 rounded-2xl bg-white/90 border border-gray-200/80 p-2 shadow-xs mb-2 flex items-center justify-center overflow-hidden">
                          <img
                            src={getMediaUrl(fotoLambang)}
                            alt="Potongan Lambang"
                            className="max-h-full max-w-full object-contain opacity-75 group-hover:opacity-100 transition-opacity"
                          />
                        </div>
                        <span className="text-[11px] font-semibold text-gray-400">Bagian Lambang</span>
                      </div>
                    )}

                    {/* Badge Urutan */}
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-white/95 backdrop-blur-sm border border-gray-200/70 text-[11px] font-extrabold text-green-800 shadow-xs">
                      #{item.sort_order ?? i + 1}
                    </div>
                  </div>

                  {/* Nama Elemen */}
                  <h3 className="font-bold text-lg text-gray-900 group-hover:text-green-700 transition-colors mb-2">
                    {item.simbol}
                  </h3>

                  {/* Deskripsi Makna */}
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
                    {item.makna}
                  </p>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                  <span>Elemen Simbolik</span>
                  <span className="font-semibold text-green-700">PP Al-Fatich</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── 3. Makna Warna Lambang ── */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-md border border-gray-100">
          <div className="text-center sm:text-left mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-green-700">Kombinasi Warna</span>
            <h2 className="text-2xl font-bold text-gray-900 mt-1 tracking-tight">
              Makna Warna Lambang
            </h2>
            <p className="text-gray-500 text-xs sm:text-sm mt-1">
              Harmonisasi rona warna yang menguatkan filosofi dan jati diri Ahlus Sunnah Wal Jama&apos;ah.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-6">
            <div className="flex gap-4 p-5 rounded-2xl bg-gray-50/70 border border-gray-100">
              <div
                className="w-14 h-14 rounded-2xl shadow-sm shrink-0 flex items-center justify-center text-white font-bold text-xs"
                style={{ background: '#169645' }}
              >
                Hijau
              </div>
              <div>
                <h4 className="font-bold text-gray-900 mb-1 text-base">Hijau Zamrud (Khasanah Islam)</h4>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
                  Melambangkan keislaman, kedamaian, kesuburan jiwa dan akal, serta harapan generasi yang istiqamah berpegang teguh pada tuntunan syariat.
                </p>
              </div>
            </div>

            <div className="flex gap-4 p-5 rounded-2xl bg-gray-50/70 border border-gray-100">
              <div
                className="w-14 h-14 rounded-2xl shadow-sm shrink-0 flex items-center justify-center text-white font-bold text-xs"
                style={{ background: '#F4B41A' }}
              >
                Emas
              </div>
              <div>
                <h4 className="font-bold text-gray-900 mb-1 text-base">Kuning Keemasan (Cahaya Ilmu)</h4>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
                  Melambangkan kemuliaan akhlak, keluhuran budi pekerti, serta cahaya ilmu pengetahuan yang menerangi jalan kehidupan santri dan masyarakat.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Modal Lightbox untuk Melihat Lambang Ukuran Penuh ── */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in cursor-zoom-out"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl text-center"
          >
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            >
              <X size={18} />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Lambang Resmi Pondok Pesantren Salafi Al-Fatich
            </h3>
            <div className="w-56 h-56 sm:w-64 sm:h-64 mx-auto p-4 bg-gray-50 rounded-2xl border border-gray-100 flex items-center justify-center">
              <img
                src={getMediaUrl(fotoLambang)}
                alt="Lambang Penuh PP Al-Fatich"
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <p className="text-xs text-gray-500 mt-4 leading-relaxed">
              Hak Cipta Lambang Resmi &copy; Pondok Pesantren Salafi Al-Fatich Surabaya.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
