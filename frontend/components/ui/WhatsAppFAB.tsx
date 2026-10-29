'use client';

import { useState } from 'react';

export function WhatsAppFAB() {
  const [isHovered, setIsHovered] = useState(false);
  const phoneNumber = '62817584276';
  const defaultMessage = encodeURIComponent(
    "Assalamu'alaikum Admin Pondok Pesantren Salafi Al-Fatich Surabaya, saya ingin bertanya seputar informasi pesantren..."
  );
  const waUrl = `https://wa.me/${phoneNumber}?text=${defaultMessage}`;

  return (
    <aside aria-label="Kontak WhatsApp Cepat" className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
      {/* Tooltip / Label samping yang muncul di Desktop atau saat di-hover */}
      <span
        className={`hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-xs text-[#0A2E1C] text-xs font-bold shadow-lg border border-emerald-100 transition-all duration-300 pointer-events-none select-none ${
          isHovered ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-2'
        }`}
      >
        Chat WhatsApp Kami
      </span>

      {/* Tombol Utama FAB */}
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-xl hover:shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300"
        aria-label="Hubungi kami via WhatsApp"
      >
        {/* Efek Ping Ring Animasi */}
        <span className="absolute inset-0 rounded-full bg-[#25D366] opacity-40 animate-ping pointer-events-none" />

        {/* WhatsApp Official SVG Icon */}
        <svg
          className="w-7 h-7 fill-current relative z-10 transition-transform group-hover:rotate-6"
          viewBox="0 0 24 24"
        >
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.711 2.598 2.664-.698c.972.582 1.93.889 2.796.889h.001c3.181 0 5.767-2.586 5.768-5.766 0-3.18-2.587-5.766-5.769-5.766zm3.376 8.211c-.14.394-.716.745-1.026.791-.295.044-.668.077-2.18-.549-1.854-.766-3.056-2.651-3.15-2.775-.093-.125-.758-1.008-.758-1.923 0-.915.48-1.365.65-1.552.172-.187.375-.234.5-.234.125 0 .25.002.359.006.115.004.269-.044.421.323.157.38.535 1.306.582 1.4.047.094.078.203.016.328-.063.125-.094.203-.188.312-.094.11-.197.245-.282.329-.093.093-.19.194-.082.38.109.187.483.797 1.036 1.29.712.635 1.312.832 1.499.925.187.094.297.078.406-.047.11-.125.469-.547.594-.734.125-.188.25-.156.422-.094.172.062 1.094.516 1.281.609.187.094.312.14.359.219.047.078.047.453-.093.847zm-3.376-12.383c-5.522 0-10 4.477-10 10 0 1.77.464 3.492 1.345 5.009l-1.428 5.219 5.34-1.401c1.464.798 3.118 1.22 4.743 1.22h.004c5.522 0 10-4.477 10-10 0-5.523-4.478-10-10.004-10z" />
        </svg>
      </a>
    </aside>
  );
}

