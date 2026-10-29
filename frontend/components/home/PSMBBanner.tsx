'use client';

import Link from 'next/link';
import { GraduationCap, Phone, Clock, CheckCircle2 } from 'lucide-react';
import { PSMB_DEADLINE, PSMB_DEADLINE_LABEL, PSMB_PERIOD, WHATSAPP_ADMIN } from '@/lib/constants';
import { getWhatsAppUrl } from '@/lib/utils';
import { useCountdown } from '@/lib/useCountdown';


const REQUIREMENTS = [
  'Beragama Islam',
  'Usia sesuai jenjang yang dipilih (RA s/d MA)',
  'Mengisi formulir pendaftaran online',
  'Menyerahkan fotokopi Akta Kelahiran & KK',
  'Pas foto terbaru 3×4 (4 lembar)',
  'Surat keterangan sehat dari dokter',
];

const JENJANG = ['RA', 'MI', 'MTs', 'MA', "Madrasah Al-Qur'an"];

export function PSMBBanner() {
  const { timeLeft, expired } = useCountdown(PSMB_DEADLINE);
  const waUrl = WHATSAPP_ADMIN
    ? getWhatsAppUrl(
      WHATSAPP_ADMIN,
      `Assalamu'alaikum, saya ingin informasi pendaftaran PSMB PP Al-Fatich ${PSMB_PERIOD}`,
    )
    : null;

  return (
    <section id="psmb-cta" className="py-20 relative overflow-hidden">
      {/* Background */}
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #0E3E26 60%, #169645 100%)' }}
      />
      <div className="absolute inset-0 hero-pattern opacity-40" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Info */}
          <div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/20 bg-white/10 mb-6">
              <GraduationCap size={16} className="text-[#22B056]" />
              <span className="text-white text-sm font-bold">
                {expired ? `PSMB ${PSMB_PERIOD} Ditutup` : `PSMB ${PSMB_PERIOD} Dibuka!`}
              </span>
            </div>

            <h2
              className="text-white font-extrabold tracking-tight mb-4"
              style={{ fontFamily: 'var(--font-inter)', fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', lineHeight: 1.15 }}
            >
              Penerimaan Santri
              <br />
              <span className="text-[#22B056]">Murid Baru</span>
            </h2>
            <p className="text-[#C4D9CD] text-lg mb-6 leading-relaxed">
              Daftarkan putra-putri Anda ke Pondok Pesantren Al-Fatich dan wujudkan generasi yang
              Qur&apos;ani, berakhlaqul karimah, dan berwawasan luas.
            </p>

            {/* Requirements */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-8">
              {REQUIREMENTS.map((req) => (
                <div key={req} className="flex items-start gap-2">
                  <CheckCircle2 size={15} className="text-[#22B056] flex-shrink-0 mt-0.5" />
                  <span className="text-[#C4D9CD] text-sm">{req}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-4">
              <Link href="/psmb" id="cta-psmb-banner" className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-base font-bold text-[#0A2E1C] bg-[#EBF3EE] hover:bg-white shadow-lg transition-transform hover:scale-105">
                <GraduationCap size={18} />
                {expired ? 'Lihat Informasi PSMB' : 'Daftar Sekarang'}
              </Link>
              {waUrl && (
                <a href={waUrl} target="_blank" rel="noopener noreferrer" className="btn-outline text-base">
                  <Phone size={16} />
                  Hubungi Admin
                </a>
              )}
            </div>
          </div>

          {/* Right: Countdown */}
          <div className="glass-card p-8 rounded-3xl text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock size={18} className="text-[#22B056]" />
              <p className="text-white/70 text-sm font-medium">Batas Pendaftaran</p>
            </div>
            <p className="text-[#EBF3EE] font-bold text-lg mb-6">{PSMB_DEADLINE_LABEL}</p>

            {/* Countdown boxes */}
            <div className="grid grid-cols-4 gap-3 mb-8">
              {[
                { value: timeLeft.days, label: 'Hari' },
                { value: timeLeft.hours, label: 'Jam' },
                { value: timeLeft.minutes, label: 'Menit' },
                { value: timeLeft.seconds, label: 'Detik' },
              ].map(({ value, label }) => (
                <div key={label} className="bg-white/10 rounded-2xl p-3 border border-white/20">
                  <div className="text-3xl font-extrabold text-white font-mono">
                    {String(value).padStart(2, '0')}
                  </div>
                  <div className="text-white/50 text-xs mt-1">{label}</div>
                </div>
              ))}
            </div>

            {/* Jenjang badges */}
            <p className="text-white/60 text-sm mb-4">Jenjang yang tersedia:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {JENJANG.map((j) => (
                <span
                  key={j}
                  className="px-3 py-1 rounded-full text-sm font-bold text-gray-900"
                  style={{ background: 'linear-gradient(135deg, #F4B41A, #D4970E)' }}
                >
                  {j}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}