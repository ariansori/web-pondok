'use client';

import { useState } from 'react';
import { MessageCircle, Copy, Check } from 'lucide-react';

const PSMB_WA_NUMBER = '6285859953099';
const PSMB_WA_DISPLAY = '+62 858-5995-3099';
const PSMB_PIC_NAME = 'Pak Afif';
const PSMB_WA_MESSAGE =
  "Assalamu'alaikum Pak Afif, saya ingin menanyakan informasi PSMB PP Al-Fatich Surabaya.";
const PSMB_WA_URL = `https://wa.me/${PSMB_WA_NUMBER}?text=${encodeURIComponent(PSMB_WA_MESSAGE)}`;

export function ComingSoonView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(PSMB_WA_DISPLAY);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Abaikan bila clipboard tidak tersedia
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0F1713] flex flex-col justify-between px-6 py-10 sm:py-14">
      <main className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md text-center">
          <img
            src="/lambang-alfatich.png"
            alt="Lambang PP Al-Fatich Surabaya"
            className="w-20 h-20 object-contain mx-auto mb-6"
          />

          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#169645] mb-3">
            Segera Hadir
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2E1C] mb-3">
            PP Al-Fatich Surabaya
          </h1>

          <p className="text-sm sm:text-base text-[#52665A] leading-relaxed">
            Website resmi sedang dalam tahap persiapan.
          </p>

          <hr className="my-8 border-[#E2EBE5]" />

          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#52665A] mb-1">
                Informasi PSMB
              </p>
              <p className="text-base sm:text-lg font-semibold text-[#0F1713]">
                {PSMB_WA_DISPLAY}{' '}
                <span className="font-normal text-[#52665A]">({PSMB_PIC_NAME})</span>
              </p>
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-1">
              <a
                href={PSMB_WA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#169645] hover:bg-[#0A2E1C] text-white text-sm font-semibold transition-colors"
              >
                <MessageCircle size={16} />
                Hubungi WhatsApp
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#D5E3DA] hover:bg-[#F4F8F5] text-[#0F1713] text-sm font-medium transition-colors cursor-pointer"
              >
                {copied ? <Check size={15} className="text-[#169645]" /> : <Copy size={15} />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          </div>
        </div>
      </main>

      <footer className="pt-10 text-center text-xs text-[#7E9788]">
        <p>Jl. Tambak Osowilangun No. 98, Surabaya &middot; &copy; {new Date().getFullYear()} PP Al-Fatich Surabaya</p>
      </footer>
    </div>
  );
}
