'use client';

import { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Pin,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Share2,
  Check,
  MessageCircle,
} from 'lucide-react';
import { MaklumatItem, getMediaUrl } from '@/lib/api';

interface MaklumatModalProps {
  item: MaklumatItem | null;
  onClose: () => void;
}

export function MaklumatModal({ item, onClose }: MaklumatModalProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Keyboard navigation: Escape closes lightbox first, then modal
  useEffect(() => {
    if (!item) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxOpen) {
          setLightboxOpen(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [item, lightboxOpen, onClose]);

  if (!item) return null;

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Warta Terbaru';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const isPdf = item.file_url ? item.file_url.toLowerCase().endsWith('.pdf') : false;
  const isImage = item.file_url && !isPdf;
  const isPenting = Boolean(item.penting);
  const fileFullUrl = item.file_url ? getMediaUrl(item.file_url) : '';

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const shareText = `*${item.judul}*\n\nMaklumat resmi Pondok Pesantren Salafi Al-Fatich Surabaya.\n\n${item.konten.slice(0, 150)}...\n\nBaca selengkapnya di: ${shareUrl}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: item.judul,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Assalamu'alaikum Wr. Wb. Saya ingin bertanya perihal maklumat/pengumuman: "${item.judul}".`
  );

  return (
    <>
      {/* ── Main Modal Backdrop ── */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/65 backdrop-blur-sm transition-all"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="bg-white rounded-3xl max-w-4xl w-full shadow-2xl relative border border-gray-100 max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Decorative Header Bar */}
          <div className="h-2 w-full bg-gradient-to-r from-green-800 via-green-600 to-amber-500" />

          {/* Close button top right */}
          <button
            onClick={onClose}
            aria-label="Tutup Maklumat"
            className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-colors shadow-sm"
          >
            <X size={18} />
          </button>

          {/* Scrollable Container */}
          <div className="overflow-y-auto flex-1 px-5 sm:px-8 py-6 space-y-6">
            {/* ── Kop Surat Resmi Pesantren ── */}
            <div className="border-b-2 border-green-800/80 pb-4 relative">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-green-50 border border-green-200 p-2 shrink-0 flex items-center justify-center shadow-xs">
                  <img
                    src="/lambang-alfatich.png"
                    alt="Lambang Al-Fatich"
                    className="w-full h-full object-contain drop-shadow"
                    onError={(e) => {
                      // Fallback text if logo not found
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
                <div className="flex-1 pr-8 sm:pr-0">
                  <span className="text-[10px] sm:text-xs font-bold tracking-widest text-green-700 uppercase block">
                    Warta Resmi Pesantren
                  </span>
                  <h3 className="font-bold text-gray-900 text-sm sm:text-base md:text-lg leading-tight uppercase font-serif">
                    Pondok Pesantren Salafi Al-Fatich
                  </h3>
                  <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                    Jl. Tambak Osowilangun No. 98, Benowo, Surabaya, Jawa Timur 60191
                  </p>
                </div>
              </div>
              <div className="h-0.5 bg-green-700/30 w-full mt-3" />
            </div>

            {/* ── Badges & Metadata ── */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-wrap">
                {isPenting && (
                  <span className="px-3 py-1 bg-amber-100 text-amber-900 rounded-full text-xs font-extrabold flex items-center gap-1.5 shadow-xs">
                    <Pin size={12} className="rotate-45" /> PENTING / UTAMA
                  </span>
                )}
                <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold uppercase tracking-wider">
                  {item.kategori}
                </span>
                {item.file_url && (
                  <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold flex items-center gap-1.5">
                    {isPdf ? <FileText size={12} /> : <ImageIcon size={12} />}
                    {isPdf ? 'Berkas PDF' : 'Pamflet Foto'}
                  </span>
                )}
              </div>
              <div className="text-xs text-gray-500 font-medium flex items-center gap-1.5 bg-gray-50 px-3 py-1 rounded-full">
                <Calendar size={13} className="text-gray-400" />
                <span>Diterbitkan: {formatDate(item.published_at || item.created_at)}</span>
              </div>
            </div>

            {/* ── Judul Maklumat ── */}
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#0F1713] tracking-tight leading-snug">
              {item.judul}
            </h2>

            {/* ── Content Layout: Text + Attachment ── */}
            <div className="space-y-6">
              {/* Isi Surat Maklumat */}
              <div className="prose max-w-none text-gray-700 text-sm sm:text-base leading-relaxed whitespace-pre-line bg-gray-50/70 p-5 sm:p-6 rounded-2xl border border-gray-100">
                {item.konten}
              </div>

              {/* ── Lampiran Pamflet / Foto / Berkas Resmi ── */}
              {item.file_url && (
                <div className="rounded-2xl border border-gray-200 overflow-hidden bg-white shadow-xs">
                  <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {isPdf ? (
                        <FileText size={16} className="text-red-500" />
                      ) : (
                        <ImageIcon size={16} className="text-green-700" />
                      )}
                      <span className="text-xs font-bold uppercase tracking-wider text-gray-700">
                        {isPdf ? 'Lampiran Dokumen Resmi (PDF)' : 'Pamflet / Surat Resmi Pesantren'}
                      </span>
                    </div>
                    {isImage && (
                      <span className="text-[11px] text-gray-400">Klik gambar untuk perbesar</span>
                    )}
                  </div>

                  {isPdf ? (
                    <div className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-br from-red-50/40 via-white to-gray-50">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                          <FileText size={24} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">
                            Dokumen Resmi Maklumat
                          </p>
                          <p className="text-xs text-gray-500 truncate max-w-xs sm:max-w-md">
                            {item.file_url.split('/').pop() || 'surat-maklumat.pdf'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <a
                          href={fileFullUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 sm:flex-initial px-4 py-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-100 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                        >
                          <ExternalLink size={13} /> Buka PDF
                        </a>
                        <a
                          href={fileFullUrl}
                          download
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 sm:flex-initial px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        >
                          <Download size={13} /> Unduh PDF
                        </a>
                      </div>
                    </div>
                  ) : (
                    /* Image pamphlet display */
                    <div className="p-3 sm:p-5 bg-gray-50/50">
                      <div className="relative group max-w-lg mx-auto rounded-xl overflow-hidden border border-gray-200 bg-white shadow-md">
                        {/* Image element with click to lightbox */}
                        <div
                          className="relative cursor-pointer overflow-hidden flex items-center justify-center bg-gray-100 min-h-[220px]"
                          onClick={() => setLightboxOpen(true)}
                        >
                          <img
                            src={fileFullUrl}
                            alt={`Pamflet ${item.judul}`}
                            className="w-full h-auto max-h-[480px] object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                          {/* Hover Overlay Hint */}
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-medium text-xs">
                            <span className="px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-xs flex items-center gap-1.5">
                              <Maximize2 size={14} /> Klik untuk Perbesar Gambar
                            </span>
                          </div>
                        </div>

                        {/* Image Action Bar */}
                        <div className="p-3 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setLightboxOpen(true)}
                            className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                          >
                            <Maximize2 size={13} /> Perbesar Penuh
                          </button>
                          <a
                            href={fileFullUrl}
                            download
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
                          >
                            <Download size={13} /> Unduh Gambar
                          </a>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Direct Link URL Berkas / Gambar */}
                  <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <ExternalLink size={13} className="text-gray-400 shrink-0" />
                      <span className="font-semibold text-gray-700 shrink-0">Tautan Berkas:</span>
                      <a
                        href={fileFullUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-green-700 hover:text-green-800 hover:underline truncate"
                        title={fileFullUrl}
                      >
                        {fileFullUrl}
                      </a>
                    </div>
                    <a
                      href={fileFullUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-[11px] font-bold text-green-700 hover:text-green-800 flex items-center gap-1 self-end sm:self-auto"
                    >
                      Buka Tautan <ExternalLink size={11} />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Official Signatory Note */}
            <div className="pt-2 text-right">
              <p className="text-xs text-gray-400">Pondok Pesantren Salafi Al-Fatich</p>
              <p className="text-xs font-bold text-gray-700">Pengurus & Sekretariat Pesantren</p>
            </div>
          </div>

          {/* ── Footer Actions ── */}
          <div className="px-5 sm:px-8 py-4 bg-gray-50 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <button
              onClick={handleShare}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-gray-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs"
            >
              {copied ? <Check size={14} className="text-green-600" /> : <Share2 size={14} />}
              {copied ? 'Tautan Disalin!' : 'Bagikan Maklumat'}
            </button>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <a
                href={`https://wa.me/6281758427600?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs hover:shadow"
              >
                <MessageCircle size={14} /> Hubungi Panitia / Admin
              </a>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-gray-700 font-semibold text-xs transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── Lightbox Fullscreen Modal (for high-res pamphlet preview) ── */}
      {lightboxOpen && isImage && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightboxOpen(false)}
        >
          {/* Top Bar */}
          <div className="w-full max-w-5xl flex items-center justify-between py-2 text-white mb-2">
            <div className="flex items-center gap-2">
              <ImageIcon size={18} className="text-green-400" />
              <span className="text-xs sm:text-sm font-semibold truncate max-w-xs sm:max-w-md">
                Pamflet: {item.judul}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <a
                href={fileFullUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow"
              >
                <Download size={13} /> Unduh
              </a>
              <button
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
                aria-label="Tutup preview penuh"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Centered Image */}
          <div
            className="relative max-w-5xl max-h-[85vh] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={fileFullUrl}
              alt={`Pamflet ${item.judul}`}
              className="max-w-full max-h-[82vh] object-contain rounded-xl shadow-2xl border border-white/10"
            />
          </div>

          <p className="text-white/60 text-xs mt-3">Tekan ESC atau klik area luar untuk menutup</p>
        </div>
      )}
    </>
  );
}
