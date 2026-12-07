'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  Navigation,
  ExternalLink,
  MessageCircle,
  Share2,
  Sparkles,
  Send,
  CheckCircle2,
  Building,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { fetchProfil, getMediaUrl, getSafeExternalUrl, getSafeGoogleMapsEmbedUrl, DynamicRecord } from '@/lib/api';

const DEFAULT_KONTAK = {
  nama_pesantren: 'Pondok Pesantren Salafi Al-Fatich',
  alamat: 'Jl. Tambak Osowilangun No. 98, Kec. Benowo',
  kota: 'Surabaya',
  provinsi: 'Jawa Timur',
  kode_pos: '60191',
  telepon: '081-758-4276',
  email: 'pondokpesantrenalfattichsurabaya@gmail.com',
  website: 'https://alfatich.ponpes.id',
  wa_admin: '62817584276',
  petunjuk_arah:
    'Terletak di jalur utama Pantura Surabaya-Gresik, berjarak ±500 meter di sebelah barat Terminal Tambak Osowilangun (TOW). Mudah dijangkau angkutan umum dan kendaraan pribadi.',
  jam_operasional:
    'Senin - Ahad: 07.30 - 17.00 WIB (Kantor Sekretariat Gedung A)',
  foto_view_pondok: '',
  google_maps_embed:
    'https://www.google.com/maps?q=Pondok+Pesantren+Al-Fatich+Tambak+Osowilangun+Surabaya&output=embed',
  google_maps_url:
    'https://maps.google.com/?q=Pondok+Pesantren+Al-Fatich+Tambak+Osowilangun+Surabaya',
  instagram_url: 'https://instagram.com/alfatich.surabaya',
  youtube_url: 'https://youtube.com/@alfatich',
  facebook_url: 'https://facebook.com/alfatichsurabaya',
  tiktok_url: 'https://tiktok.com/@alfatich.surabaya',
};

export default function KontakPage() {
  const [data, setData] = useState<DynamicRecord>(DEFAULT_KONTAK);
  const [loading, setLoading] = useState(true);

  // Form kirim pesan cepat
  const [nama, setNama] = useState('');
  const [phone, setPhone] = useState('');
  const [keperluan, setKeperluan] = useState('Pendaftaran Santri Baru (PSMB)');
  const [pesan, setPesan] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetchProfil()
      .then((res) => {
        if (mounted && res && Object.keys(res).length > 0) {
          setData((prev) => ({ ...prev, ...res }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleKirimPesan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nama.trim() || !pesan.trim()) return;

    const waNumber = (data.wa_admin || DEFAULT_KONTAK.wa_admin).replace(/[^0-9]/g, '');
    const cleanNumber = waNumber.startsWith('0') ? '62' + waNumber.slice(1) : waNumber.startsWith('62') ? waNumber : '62' + waNumber;

    const textMessage = 
      `*Pesan dari Website PP Al-Fatich*\n\n` +
      `*Nama:* ${nama.trim()}\n` +
      `*No. WhatsApp / Kontak:* ${phone.trim() || '-'}\n` +
      `*Keperluan:* ${keperluan}\n\n` +
      `*Pesan / Pertanyaan:*\n${pesan.trim()}\n\n` +
      `_Terkirim otomatis via Halaman Hubungi Kami_`;

    const waUrl = `https://wa.me/${cleanNumber}?text=${encodeURIComponent(textMessage)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setSubmitted(true);
  };

  const cleanWaNumber = (data.wa_admin || DEFAULT_KONTAK.wa_admin).replace(/[^0-9]/g, '');
  const waLink = `https://wa.me/${cleanWaNumber.startsWith('0') ? '62' + cleanWaNumber.slice(1) : cleanWaNumber.startsWith('62') ? cleanWaNumber : '62' + cleanWaNumber}`;

  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--color-off-white)' }}>
      {/* ── BANNER JUDUL HALAMAN (SEAMLESS TANPA CELAH PUTIH) ── */}
      <div
        style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }}
        className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <nav className="flex items-center gap-2 text-white/60 text-xs sm:text-sm mb-4">
            <Link href="/" className="hover:text-white transition-colors">
              Beranda
            </Link>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Hubungi Kami</span>
          </nav>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-emerald-100 text-xs font-semibold mb-3">
            <Sparkles size={13} className="text-yellow-300" />
            <span>Pusat Layanan Informasi &amp; Sekretariat</span>
          </div>
          <h1 className="text-white text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight">
            Hubungi &amp; Kunjungi PP. Al-Fatich
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-3 max-w-2xl leading-relaxed">
            Silaturahim, konsultasi pendaftaran santri baru, konfirmasi kunjungan wali santri, dan koordinasi kelembagaan Pondok Pesantren Salafi Al-Fatich Surabaya.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-10">

        {/* ── VIEW UTAMA PONDOK (HERO CARD) ── */}
        <div className="relative w-full rounded-3xl overflow-hidden border border-emerald-900/10 shadow-lg bg-gradient-to-br from-[#0A2E1C] via-[#14422B] to-[#0A2E1C] text-white">
          {data.foto_view_pondok ? (
            <div className="relative aspect-[21/9] min-h-[220px] sm:min-h-[340px] w-full">
              <img
                src={getMediaUrl(data.foto_view_pondok)}
                alt="View Utama Pondok Pesantren Al-Fatich Surabaya"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20" />
              <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-8 right-4 sm:right-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/90 text-white text-[11px] font-bold tracking-wide uppercase inline-block mb-2 shadow-xs">
                    Kampus Pesantren
                  </span>
                  <h2 className="text-lg sm:text-2xl font-bold text-white drop-shadow-sm">
                    Pondok Pesantren Salafi Al-Fatich Surabaya
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-100/90 flex items-center gap-1.5 mt-1">
                    <MapPin size={14} className="text-emerald-300 shrink-0" />
                    <span>Tambak Osowilangun, Benowo, Kota Surabaya, Jawa Timur</span>
                  </p>
                </div>
                <a
                  href={data.google_maps_url || DEFAULT_KONTAK.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-900 font-bold text-xs sm:text-sm transition-all shadow-md shrink-0 hover:scale-105 active:scale-95"
                >
                  <Navigation size={14} className="text-emerald-700" />
                  <span>Petunjuk Arah Navigasi</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 flex items-center justify-center p-2 shrink-0">
                  <Image
                    src="/lambang-alfatich.png"
                    alt="Logo Al-Fatich"
                    width={80}
                    height={80}
                    className="object-contain"
                  />
                </div>
                <div>
                  <span className="px-2.5 py-1 rounded-md bg-emerald-500/30 border border-emerald-400/30 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                    Sekretariat Pesantren
                  </span>
                  <h2 className="text-lg sm:text-2xl font-bold text-white mt-1">
                    Pondok Pesantren Salafi Al-Fatich Surabaya
                  </h2>
                  <p className="text-xs sm:text-sm text-emerald-200/80 mt-1 max-w-xl">
                    Pusat pendidikan Al-Qur&apos;an, pendalaman kitab kuning salaf, dan pembinaan akhlaqul karimah sejak tahun 1988 di Kota Surabaya.
                  </p>
                </div>
              </div>
              <a
                href={data.google_maps_url || DEFAULT_KONTAK.google_maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs sm:text-sm transition-all shadow-lg shrink-0 hover:scale-105 active:scale-95"
              >
                <Navigation size={15} />
                <span>Buka Petunjuk Arah</span>
              </a>
            </div>
          )}
        </div>

        {/* ── KONTEN UTAMA: 2 KOLOM ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ═══ KOLOM KIRI (7 SPAN): INFORMASI KONTAK & AKSES ═══ */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 1. KARTU ALAMAT & AKSES RUTE */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                  <MapPin size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Alamat Lengkap &amp; Kedudukan</h3>
                  <p className="text-xs text-gray-500">Lokasi kampus utama dan kantor pengurus</p>
                </div>
              </div>

              <div className="space-y-3 text-sm text-gray-700">
                <p className="font-semibold text-gray-900 leading-relaxed">
                  {data.alamat || DEFAULT_KONTAK.alamat}, {data.kota || DEFAULT_KONTAK.kota}, {data.provinsi || DEFAULT_KONTAK.provinsi} {data.kode_pos || DEFAULT_KONTAK.kode_pos}
                </p>

                {data.petunjuk_arah && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100 text-xs text-emerald-900 space-y-1">
                    <span className="font-bold flex items-center gap-1.5 text-emerald-800">
                      <Navigation size={12} className="text-emerald-700" />
                      Petunjuk Arah / Akses Jalan:
                    </span>
                    <p className="leading-relaxed text-emerald-950/80">
                      {data.petunjuk_arah}
                    </p>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-2.5">
                  <a
                    href={data.google_maps_url || DEFAULT_KONTAK.google_maps_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors shadow-2xs"
                  >
                    <ExternalLink size={13} />
                    Buka Google Maps
                  </a>
                  <a
                    href={waLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs transition-colors"
                  >
                    <MessageCircle size={13} className="text-emerald-600" />
                    Minta Sharelock via WA
                  </a>
                </div>
              </div>
            </div>

            {/* 2. KARTU NOMOR KONTAK & KOMUNIKASI */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                  <Phone size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Saluran Komunikasi Resmi</h3>
                  <p className="text-xs text-gray-500">Layanan pesan cepat, telepon, dan korespondensi</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {/* WhatsApp Admin */}
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/40 hover:bg-emerald-100/60 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <MessageCircle size={18} />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider block">
                        WhatsApp Admin / CS
                      </span>
                      <span className="text-sm font-semibold text-gray-900 group-hover:text-emerald-700">
                        {data.wa_admin || DEFAULT_KONTAK.wa_admin}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
                </a>

                {/* Telepon Kantor */}
                <a
                  href={`tel:${data.telepon || DEFAULT_KONTAK.telepon}`}
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-gray-100/70 transition-all group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-gray-700 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Phone size={18} />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                        Telepon Kantor
                      </span>
                      <span className="text-sm font-semibold text-gray-900 group-hover:text-emerald-700">
                        {data.telepon || DEFAULT_KONTAK.telepon}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-gray-400 group-hover:translate-x-0.5 transition-transform" />
                </a>

                {/* Email Resmi */}
                <a
                  href={`mailto:${data.email || DEFAULT_KONTAK.email}`}
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-gray-200 bg-gray-50/50 hover:bg-gray-100/70 transition-all group sm:col-span-2"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0 shadow-2xs">
                      <Mail size={18} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider block">
                        Email Resmi Lembaga
                      </span>
                      <span className="text-xs sm:text-sm font-semibold text-gray-900 group-hover:text-emerald-700 truncate block">
                        {data.email || DEFAULT_KONTAK.email}
                      </span>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-gray-400 group-hover:translate-x-0.5 transition-transform shrink-0 ml-2" />
                </a>
              </div>

              {/* Jam Operasional */}
              <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/80 flex items-start gap-3 text-xs text-gray-700">
                <Clock size={16} className="text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-gray-900 block">Jam Pelayanan Tamu &amp; Sekretariat:</span>
                  <span className="text-gray-600">
                    {data.jam_operasional || DEFAULT_KONTAK.jam_operasional}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. MEDIA SOSIAL RESMI */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-sm space-y-4">
              <div className="flex items-center gap-3 border-b border-gray-100 pb-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-100">
                  <Share2 size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">Media Sosial Resmi</h3>
                  <p className="text-xs text-gray-500">Ikuti perkembangan, kajian, dan kegiatan harian pesantren</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {/* Instagram */}
                <a
                  href={data.instagram_url || DEFAULT_KONTAK.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 hover:bg-pink-50 border border-gray-200/70 hover:border-pink-200 transition-all text-center group"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white flex items-center justify-center shadow-2xs mb-1.5 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                  </div>
                  <span className="text-xs font-bold text-gray-800">Instagram</span>
                  <span className="text-[10px] text-gray-500">@alfatich.surabaya</span>
                </a>

                {/* YouTube */}
                <a
                  href={data.youtube_url || DEFAULT_KONTAK.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 hover:bg-red-50 border border-gray-200/70 hover:border-red-200 transition-all text-center group"
                >
                  <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-2xs mb-1.5 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                  </div>
                  <span className="text-xs font-bold text-gray-800">YouTube</span>
                  <span className="text-[10px] text-gray-500">PP Al-Fatich</span>
                </a>

                {/* Facebook */}
                <a
                  href={data.facebook_url || DEFAULT_KONTAK.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 hover:bg-blue-50 border border-gray-200/70 hover:border-blue-200 transition-all text-center group"
                >
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-2xs mb-1.5 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  </div>
                  <span className="text-xs font-bold text-gray-800">Facebook</span>
                  <span className="text-[10px] text-gray-500">PP Al-Fatich</span>
                </a>

                {/* TikTok */}
                <a
                  href={data.tiktok_url || DEFAULT_KONTAK.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex flex-col items-center justify-center p-3 rounded-2xl bg-gray-50 hover:bg-zinc-100 border border-gray-200/70 hover:border-zinc-300 transition-all text-center group"
                >
                  <div className="w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center shadow-2xs mb-1.5 group-hover:scale-110 transition-transform">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.02 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>
                  </div>
                  <span className="text-xs font-bold text-gray-800">TikTok</span>
                  <span className="text-[10px] text-gray-500">@alfatich</span>
                </a>
              </div>
            </div>

            {/* 4. ADAB & TATA TERTIB BERTAMU */}
            <div className="bg-emerald-900 text-white rounded-3xl p-6 sm:p-7 shadow-sm space-y-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck size={20} className="text-emerald-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold text-white">
                  Adab &amp; Tata Krama Berkunjung ke Pesantren
                </h3>
              </div>
              <ul className="text-xs text-emerald-100/90 space-y-2 list-disc pl-5 leading-relaxed">
                <li>Berbusana rapi, sopan, dan menutup aurat secara syar&apos;i (putra memakai baju koko/kameja &amp; celana/sarung panjang; putri memakai busana muslimah dan jilbab syar&apos;i).</li>
                <li>Tamu dan wali santri dipersilakan melapor ke Pos Keamanan / Meja Piket Sekretariat sebelum memasuki area asrama santri.</li>
                <li>Untuk keperluan khusus atau temu pengasuh / pimpinan pesantren, disarankan melakukan konfirmasi terlebih dahulu melalui WhatsApp Admin.</li>
              </ul>
            </div>

          </div>

          {/* ═══ KOLOM KANAN (5 SPAN): PETA INTERAKTIF & FORMULIR PESAN ═══ */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* 1. PETA INTERAKTIF GOOGLE MAPS */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-sm space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                  <Navigation size={16} className="text-emerald-700" />
                  Peta Lokasi Interaktif
                </h3>
                <a
                  href={getSafeExternalUrl(data.google_maps_url, DEFAULT_KONTAK.google_maps_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1"
                >
                  Buka Peta Penuh <ExternalLink size={11} />
                </a>
              </div>

              <div className="w-full h-64 sm:h-72 rounded-2xl overflow-hidden border border-gray-200 bg-gray-100 relative shadow-inner">
                <iframe
                  src={getSafeGoogleMapsEmbedUrl(data.google_maps_embed, DEFAULT_KONTAK.google_maps_embed)}
                  title="Peta Lokasi Pondok Pesantren Al-Fatich Surabaya"
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  sandbox="allow-scripts allow-same-origin allow-popups"
                />
              </div>

              <p className="text-[11px] text-gray-500 text-center">
                Jl. Tambak Osowilangun No. 98, Benowo, Surabaya (Jalur Pantura Surabaya - Gresik)
              </p>
            </div>

            {/* 2. FORMULIR PESAN CEPAT */}
            <div className="bg-white rounded-3xl p-6 sm:p-7 border border-gray-100 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Send size={18} className="text-emerald-700" />
                  Kirim Pesan ke Admin
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Tuliskan pertanyaan atau kebutuhan Anda, pesan akan langsung diteruskan ke WhatsApp Sekretariat.
                </p>
              </div>

              {submitted ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
                  <CheckCircle2 size={32} className="text-emerald-600 mx-auto" />
                  <h4 className="text-sm font-bold text-emerald-900">Pesan Diteruskan ke WhatsApp!</h4>
                  <p className="text-xs text-emerald-700">
                    Aplikasi WhatsApp Anda telah dibuka dengan draf pesan otomatis. Silakan tekan tombol kirim pada aplikasi WhatsApp.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setPesan('');
                    }}
                    className="mt-2 text-xs font-semibold text-emerald-800 underline cursor-pointer"
                  >
                    Kirim pesan lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleKirimPesan} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Nama Lengkap Anda <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder="Contoh: H. Ahmad Subhan"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      No. WhatsApp / HP Anda
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all placeholder:text-gray-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Kategori Keperluan
                    </label>
                    <select
                      value={keperluan}
                      onChange={(e) => setKeperluan(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all text-gray-800"
                    >
                      <option value="Pendaftaran Santri Baru (PSMB)">Pendaftaran Santri Baru (PSMB)</option>
                      <option value="Silaturahim / Kunjungan Pesantren">Silaturahim / Kunjungan Pesantren</option>
                      <option value="Informasi Jenjang Madrasah (RA/MI/MTs/MA/MD/MQ)">Informasi Jenjang Madrasah</option>
                      <option value="Konsultasi Syariah & Agama">Konsultasi Syariah &amp; Agama</option>
                      <option value="Administrasi & Lain-lain">Administrasi &amp; Lain-lain</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Isi Pesan / Pertanyaan <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={pesan}
                      onChange={(e) => setPesan(e.target.value)}
                      placeholder="Tuliskan pertanyaan atau informasi yang ingin Anda sampaikan..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/25 focus:border-emerald-500 transition-all placeholder:text-gray-400 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  >
                    <Send size={15} />
                    <span>Kirim Pesan via WhatsApp Resmi</span>
                  </button>

                  <p className="text-[10px] text-gray-400 text-center">
                    🔒 Data Anda aman dan digunakan semata-mata untuk pelayanan informasi resmi pesantren.
                  </p>
                </form>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}

