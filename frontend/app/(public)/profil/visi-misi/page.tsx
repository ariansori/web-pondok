'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Target, Eye, Compass, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { fetchProfil } from '@/lib/api';

const DEFAULT_MISI = [
  "Menyelenggarakan pendidikan keislaman yang berpedoman pada Al-Qur'an dan Sunnah.",
  'Membina santri untuk memiliki akhlaq mulia dan kepribadian Islam yang kuat.',
  'Mengembangkan ilmu pengetahuan agama dan umum secara terpadu dan berkesinambungan.',
  'Mencetak kader ulama dan pemimpin umat yang siap berkhidmah kepada masyarakat.',
  'Membangun lingkungan pesantren yang kondusif, bersih, nyaman, dan Islami.',
];

const DEFAULT_TUJUAN = [
  "Menghasilkan lulusan santri yang mutafaqqih fid-din (ahli dalam ilmu agama) dan hafidz/hafidzah Al-Qur'an.",
  'Membentuk pribadi santri yang berintegritas tinggi, berakhlak mulia, dan berjiwa kepemimpinan.',
  "Memberikan kontribusi nyata dalam pemberdayaan dakwah Islam rahmatan lil 'alamin bagi masyarakat dan bangsa.",
  'Mempersiapkan generasi santri yang siap melanjutkan ke jenjang perguruan tinggi dan berkiprah di kancah global.',
];

export default function VisiMisiPage() {
  const [profil, setProfil] = useState<any>(null);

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

  // Memecah baris teks misi & tujuan menjadi array rapi
  const parseLines = (text?: string, fallback: string[] = []): string[] => {
    if (!text || !text.trim()) return fallback;
    return text
      .split('\n')
      .map((line) => line.replace(/^[\d+.-•\s]+/, '').trim())
      .filter(Boolean);
  };

  const misiList = parseLines(profil?.misi, DEFAULT_MISI);
  const tujuanList = parseLines(profil?.tujuan, DEFAULT_TUJUAN);

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Hero Header ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Visi, Misi & Tujuan</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Visi, Misi & Tujuan
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl leading-relaxed">
            Arah, haluan, dan capaian strategis yang menjadi landasan seluruh kegiatan pendidikan Pondok Pesantren Salafi Al-Fatich.
          </p>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-8">
        {/* ── 1. Visi Pesantren ── */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-md border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5" style={{ background: 'linear-gradient(90deg, #169645, #0A2E1C)' }} />
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: '#EBF3EE' }}
            >
              <Eye size={26} className="text-[#169645]" />
            </div>
            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-[#EBF3EE] text-[#0A2E1C] text-xs font-bold uppercase tracking-wider mb-2">
                Arah Pandang
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4 tracking-tight">
                VISI PESANTREN
              </h2>
              <p className="text-gray-700 text-base sm:text-lg leading-relaxed font-medium">
                {profil?.visi ||
                  'Terwujudnya generasi Islam yang beriman, bertaqwa, berakhlaqul karimah, berwawasan luas, terampil, dan mandiri demi terlaksananya ajaran Islam secara kaffah.'}
              </p>
            </div>
          </div>
        </div>

        {/* ── 2. Misi Pesantren ── */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-md border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5" style={{ background: 'linear-gradient(90deg, #0A2E1C, #169645)' }} />
          <div className="flex items-center gap-4 mb-6">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: '#EBF3EE' }}
            >
              <Compass size={26} className="text-[#169645]" />
            </div>
            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-[#EBF3EE] text-[#0A2E1C] text-xs font-bold uppercase tracking-wider mb-1">
                Langkah Strategis
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                MISI PESANTREN
              </h2>
            </div>
          </div>

          <div className="space-y-3.5">
            {misiList.map((m, i) => (
              <div key={i} className="flex items-start gap-4 p-4 rounded-2xl bg-gray-50/70 hover:bg-[#EBF3EE]/50 transition-colors border border-gray-100/80">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5 shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #169645, #0A2E1C)' }}
                >
                  {i + 1}
                </div>
                <p className="text-gray-700 text-sm sm:text-base leading-relaxed">{m}</p>
              </div>
            ))}
          </div>
        </div>

        {/* ── 3. Tujuan Pesantren (Menggantikan Motto) ── */}
        <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-md border border-gray-100 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5" style={{ background: 'linear-gradient(90deg, #169645, #0A2E1C)' }} />
          <div className="flex items-center gap-4 mb-6">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: '#EBF3EE' }}
            >
              <Target size={26} className="text-[#169645]" />
            </div>
            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-[#EBF3EE] text-[#0A2E1C] text-xs font-bold uppercase tracking-wider mb-1">
                Sasaran Capaian
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                TUJUAN PESANTREN
              </h2>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {tujuanList.map((t, i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-[#F4F8F5] border border-[#D5E3DA] hover:border-[#169645] transition-all flex items-start gap-3.5"
              >
                <CheckCircle2 size={18} className="text-[#169645] shrink-0 mt-0.5" />
                <p className="text-gray-700 text-sm leading-relaxed">{t}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
