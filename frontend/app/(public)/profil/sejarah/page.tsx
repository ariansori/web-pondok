'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Download } from 'lucide-react';
import Link from 'next/link';
import { fetchSejarah, fetchProfil, getMediaUrl, SejarahItem } from '@/lib/api';
import { FormattedText } from '@/components/ui/FormattedText';

export default function SejarahPage() {
  const [timeline, setTimeline] = useState<SejarahItem[]>([]);
  const [deskripsi, setDeskripsi] = useState<string>('');
  const [fotoSampul, setFotoSampul] = useState<string>('');
  const [ebookUrl, setEbookUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;

    Promise.all([fetchSejarah(), fetchProfil()])
      .then(([sejarahData, profilData]) => {
        if (cancelled) return;

        if (Array.isArray(sejarahData)) {
          setTimeline(sejarahData);
        }

        if (profilData) {
          if (profilData.sejarah_deskripsi) {
            setDeskripsi(profilData.sejarah_deskripsi);
          }
          if (profilData.sejarah_foto) {
            setFotoSampul(profilData.sejarah_foto);
          }
          if (profilData.sejarah_ebook_url) {
            setEbookUrl(profilData.sejarah_ebook_url);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Breadcrumb / Hero ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Sejarah Singkat</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Sejarah Singkat PP Al-Fatich
          </h1>
          <p className="text-white/70 mt-2 max-w-2xl">Perjalanan panjang sebuah pesantren dalam mendidik generasi Islam sejak 1988.</p>
        </div>
      </div>

      {/* Konten: kiri gambar + narasi lengkap dari database, kanan milestone */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        {loading ? (
          <div className="grid lg:grid-cols-2 gap-12 items-start animate-pulse">
            <div className="space-y-6">
              <div className="w-full h-80 bg-gray-200 rounded-3xl" />
              <div className="bg-white rounded-2xl p-6 space-y-4">
                <div className="h-4 bg-gray-200 rounded w-full" />
                <div className="h-4 bg-gray-200 rounded w-5/6" />
                <div className="h-4 bg-gray-200 rounded w-4/6" />
              </div>
            </div>
            <div className="space-y-4">
              <div className="h-8 bg-gray-200 rounded w-48 mb-6" />
              <div className="h-28 bg-white rounded-2xl" />
              <div className="h-28 bg-white rounded-2xl" />
              <div className="h-28 bg-white rounded-2xl" />
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-12 items-start">
            {/* ── Kiri: Gambar + Narasi Lengkap dari Database ── */}
            <div className="space-y-8">
              {fotoSampul && (
                <div className="rounded-3xl overflow-hidden shadow-lg border border-gray-100 bg-[#0A2E1C]/10">
                  <img
                    src={getMediaUrl(fotoSampul)}
                    alt="Pondok Pesantren Al-Fatich"
                    className="w-full h-[320px] sm:h-[380px] object-cover"
                  />
                </div>
              )}

              <article className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100">
                {deskripsi ? (
                  <FormattedText content={deskripsi} justify={true} />
                ) : (
                  <p className="text-gray-400 text-sm text-center py-6">
                    Belum ada narasi sejarah yang diisi di admin.
                  </p>
                )}

                {ebookUrl && (
                  <div className="pt-6 mt-6 border-t border-gray-100">
                    <a
                      href={ebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-green inline-flex items-center gap-2"
                    >
                      <Download size={16} />
                      Download E-Book Sejarah
                    </a>
                  </div>
                )}
              </article>
            </div>

            {/* ── Kanan: Milestone Timeline ── */}
            <div className="lg:sticky lg:top-24">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Milestone Perjalanan</h2>

              {timeline.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 text-center border border-dashed border-gray-200 text-gray-400 text-sm">
                  Belum ada data milestone linimasa.
                </div>
              ) : (
                <div className="relative pl-8">
                  {/* Garis vertikal */}
                  <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-[#169645] via-[#22B056] to-[#0A2E1C]" />

                  <div className="space-y-6">
                    {timeline.map((item, i) => (
                      <div key={item.id || item.tahun + '-' + i} className="relative">
                        {/* Bubble */}
                        <div
                          className="absolute -left-8 top-1 w-6 h-6 rounded-full flex items-center justify-center shadow-md z-10"
                          style={{ background: i % 2 === 0 ? '#169645' : '#0A2E1C' }}
                        >
                          <span className="w-2 h-2 rounded-full bg-white" />
                        </div>

                        {/* Card */}
                        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                          <div
                            className="text-2xl font-extrabold mb-1"
                            style={{ color: i % 2 === 0 ? '#169645' : '#0A2E1C' }}
                          >
                            {item.tahun}
                          </div>

                          {item.foto_url && (
                            <div className="mb-3 rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
                              <img
                                src={getMediaUrl(item.foto_url)}
                                alt={item.judul}
                                className="w-full h-36 object-cover"
                              />
                            </div>
                          )}

                          <h3 className="font-bold text-gray-900 text-sm mb-1.5">{item.judul}</h3>
                          {item.deskripsi && (
                            <p className="text-gray-600 text-xs leading-relaxed whitespace-pre-line text-justify">
                              {item.deskripsi}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}