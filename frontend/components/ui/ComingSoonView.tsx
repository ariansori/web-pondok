'use client';

import { useState } from 'react';
import { MessageCircle, MapPin, Phone, Copy, Check, Sparkles, Clock } from 'lucide-react';

const PSMB_WA_NUMBER = '6285859953099';
const PSMB_WA_DISPLAY = '+62 858-5995-3099';
const PSMB_PIC_NAME = 'Pak Afif';
const PSMB_WA_MESSAGE =
  "Assalamu'alaikum Pak Afif, saya ingin bertanya mengenai informasi PSMB Pondok Pesantren Salafi Al-Fatich Surabaya.";
const PSMB_WA_URL = `https://wa.me/${PSMB_WA_NUMBER}?text=${encodeURIComponent(PSMB_WA_MESSAGE)}`;

export function ComingSoonView() {
  const [copied, setCopied] = useState(false);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(PSMB_WA_DISPLAY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: ignore if clipboard unavailable
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden flex flex-col justify-between text-white"
      style={{
        background:
          'radial-gradient(circle at 20% 15%, rgba(34, 176, 86, 0.24) 0%, transparent 48%), radial-gradient(circle at 85% 85%, rgba(22, 150, 69, 0.22) 0%, transparent 50%), linear-gradient(155deg, #071E12 0%, #0A2E1C 52%, #0D3D25 100%)',
      }}
    >
      {/* Subtle geometric pattern overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.8) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Accent Bar */}
      <div className="relative z-10 w-full border-b border-white/10 bg-black/15 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/95 p-1 flex items-center justify-center shadow-sm shrink-0">
              <img
                src="/lambang-alfatich.png"
                alt="Lambang Pondok Pesantren Al-Fatich"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="leading-tight">
              <p className="text-xs sm:text-sm font-bold tracking-tight text-white">
                PP Salafi Al-Fatich
              </p>
              <p className="text-[11px] text-emerald-200/80">
                Tambak Osowilangun, Surabaya
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Segera Hadir
          </span>
        </div>
      </div>

      {/* Main Content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-12 sm:py-16">
        <div className="w-full max-w-2xl mx-auto text-center animate-fade-in">
          {/* Emblem */}
          <div className="mx-auto mb-6 w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white/95 p-3 shadow-2xl shadow-black/30 ring-4 ring-emerald-400/20 flex items-center justify-center">
            <img
              src="/lambang-alfatich.png"
              alt="Lambang Resmi Pondok Pesantren Salafi Al-Fatich Surabaya"
              className="w-full h-full object-contain"
            />
          </div>

          {/* Salam */}
          <p
            className="text-lg sm:text-2xl text-emerald-200/95 mb-3"
            style={{ fontFamily: 'var(--font-amiri), serif' }}
            dir="rtl"
          >
            السَّلاَمُ عَلَيْكُمْ وَرَحْمَةُ اللهِ وَبَرَكَاتُهُ
          </p>

          {/* Pill badge */}
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-emerald-100 text-xs font-semibold uppercase tracking-wider mb-5">
            <Clock size={13} className="text-emerald-300" />
            Website Resmi Dalam Tahap Penyempurnaan
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-white leading-tight mb-4">
            Pondok Pesantren Salafi{' '}
            <span className="text-emerald-300">Al-Fatich</span> Surabaya
          </h1>

          <p className="text-sm sm:text-base text-emerald-100/80 max-w-xl mx-auto leading-relaxed mb-8">
            Website profil resmi Pondok Pesantren Salafi Al-Fatich sedang kami persiapkan agar
            dapat menyajikan informasi kelembagaan, pendidikan, dan kegiatan pesantren secara lebih
            lengkap dan nyaman diakses.
          </p>

          {/* PSMB Info Card */}
          <section
            aria-label="Informasi PSMB dan Kontak Panitia"
            className="text-left rounded-3xl bg-white/[0.08] backdrop-blur-md border border-white/15 p-6 sm:p-7 shadow-2xl shadow-black/25"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-emerald-200 text-xs font-bold uppercase tracking-wide">
                <Sparkles size={13} />
                Informasi PSMB
              </span>
              <span className="text-xs text-emerald-200/75 font-medium">
                Penerimaan Santri &amp; Murid Baru
              </span>
            </div>

            <p className="text-sm sm:text-base text-white/90 leading-relaxed mb-5">
              Untuk pertanyaan seputar pendaftaran santri &amp; murid baru (PSMB), jadwal, maupun
              persyaratan administrasi, silakan hubungi panitia resmi kami melalui WhatsApp:
            </p>

            {/* Contact Box */}
            <div className="rounded-2xl bg-black/25 border border-white/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center shrink-0">
                  <Phone size={20} className="text-emerald-300" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-emerald-200/75 font-semibold">
                    WA Panitia PSMB — {PSMB_PIC_NAME}
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold tracking-tight text-white mt-0.5">
                    {PSMB_WA_DISPLAY}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={PSMB_WA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-bold text-sm transition-all shadow-lg shadow-emerald-900/40"
                >
                  <MessageCircle size={17} />
                  Chat WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyNumber}
                  title="Salin nomor WhatsApp"
                  aria-label="Salin nomor WhatsApp Panitia PSMB"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check size={15} className="text-emerald-300" />
                      <span className="hidden sm:inline">Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy size={15} />
                      <span className="hidden sm:inline">Salin</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-white/10 bg-black/20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-emerald-100/70">
          <div className="flex items-center gap-1.5 text-center sm:text-left">
            <MapPin size={13} className="text-emerald-300 shrink-0" />
            <span>Jl. Tambak Osowilangun No. 98, Benowo, Surabaya</span>
          </div>
          <p className="text-emerald-100/60">
            &copy; {new Date().getFullYear()} Pondok Pesantren Salafi Al-Fatich Surabaya
          </p>
        </div>
      </footer>
    </div>
  );
}
