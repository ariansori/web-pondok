'use client';

import { useState, useEffect } from 'react';
import { ChevronRight, Building, MapPin, Phone, Mail, Calendar, Award, Users, BookOpen } from 'lucide-react';
import Link from 'next/link';
import { fetchProfil } from '@/lib/api';

export default function IdentitasPage() {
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

  const items = [
    { label: 'Nama Lengkap', value: profil?.nama_pesantren || 'Pondok Pesantren Salafi Al-Fatich', icon: Building },
    { label: 'Tahun Berdiri', value: profil?.tahun_berdiri || '1988', icon: Calendar },
    { label: 'Pendiri', value: profil?.pendiri || "KH. Ali Tamam bin Mu'abih. Abdul Mu'in", icon: Award },
    { label: 'Pengasuh', value: profil?.pengasuh || "KH. Ali Tamam & Ny. Hj. Nah'ah", icon: Award },
    { label: 'Status Lembaga', value: profil?.status_pesantren || 'Pesantren Salafi Swasta', icon: Building },
    { label: 'NSPP (Nomor Statistik)', value: profil?.nspp || '510035780001', icon: BookOpen },
    {
      label: 'Alamat Lengkap',
      value: profil?.alamat
        ? `${profil.alamat}${profil.kota ? `, ${profil.kota}` : ''}${profil.provinsi ? `, ${profil.provinsi}` : ''}`
        : 'Jl. Tambak Osowilangun No. 98, Kec. Benowo, Kota Surabaya, Jawa Timur 60191',
      icon: MapPin,
    },
    { label: 'Telepon / WhatsApp', value: profil?.telepon || profil?.wa_admin || '081-758-4276', icon: Phone },
    { label: 'Email Resmi', value: profil?.email || 'pondokpesantrenalfattichsurabaya@gmail.com', icon: Mail },
    { label: 'Jumlah Santri', value: profil?.jumlah_santri || '±1.250 Santri (Putra & Putri)', icon: Users },
    { label: 'Jumlah Pengajar', value: profil?.jumlah_pengajar || '87 Asatidz & Ustadzah', icon: Users },
    { label: 'Unit Pendidikan', value: profil?.unit_pendidikan || '6 Unit (RA, MI, MTs, MA, MAQ, MD)', icon: BookOpen },
  ];

  return (
    <div className="min-h-screen" style={{ background: 'var(--color-off-white)' }}>
      {/* ── Header ── */}
      <div style={{ background: 'linear-gradient(135deg, #0A2E1C 0%, #169645 100%)' }} className="pt-24 pb-12 sm:pt-28 sm:pb-14 md:pt-36 md:pb-16 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 text-white/60 text-sm mb-4">
            <Link href="/" className="hover:text-white">Beranda</Link>
            <ChevronRight size={14} />
            <span className="text-white/60">Profil</span>
            <ChevronRight size={14} />
            <span className="text-white font-medium">Identitas Pesantren</span>
          </nav>
          <h1 className="text-white text-3xl sm:text-4xl font-bold tracking-tight">
            Identitas Resmi Pesantren
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2 max-w-2xl">
            Informasi legalitas, data statistik kelembagaan, dan alamat resmi Pondok Pesantren Salafi Al-Fatich Surabaya.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden">
          {/* Top Banner Card */}
          <div className="p-6 sm:p-8" style={{ background: 'linear-gradient(135deg, #169645, #0A2E1C)' }}>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center text-3xl border-2 border-white/20 shadow-inner">
                🕌
              </div>
              <div>
                <h2 className="text-white font-bold text-xl sm:text-2xl tracking-tight">
                  {profil?.nama_pesantren || 'PP Salafi Al-Fatich Surabaya'}
                </h2>
                <p className="text-white/80 text-xs sm:text-sm mt-0.5">
                  {profil?.tagline || 'Pondok Pesantren Salafi • Berdiri sejak 1988'}
                </p>
              </div>
            </div>
          </div>

          {/* Identity Rows */}
          <div className="divide-y divide-gray-100">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex flex-col sm:flex-row sm:items-center px-6 py-4 hover:bg-green-50/50 transition-colors gap-1 sm:gap-4"
                >
                  <dt className="sm:w-56 font-semibold text-gray-500 text-xs sm:text-sm flex items-center gap-2 shrink-0">
                    <Icon size={14} className="text-green-700" />
                    <span>{item.label}</span>
                  </dt>
                  <dd className="font-semibold text-gray-900 text-xs sm:text-sm leading-relaxed">
                    {item.value}
                  </dd>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
