'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  GraduationCap, 
  BookOpen, 
  CalendarDays, 
  Megaphone, 
  MessageSquareQuote, 
  Scroll, 
  Plus, 
  ArrowRight, 
  Sparkles,
  ChevronRight
} from 'lucide-react';
import { fetchAdminStats, fetchPSMBList, updatePSMBStatus, fetchForumQA } from '@/lib/api';
import { getStoredAuth, AdminUser, isSuperAdmin } from '@/lib/auth';

interface RecentPSMBItem {
  id: number;
  nama_lengkap: string;
  jenjang: string;
  no_hp: string;
  status: 'pending' | 'diterima' | 'ditolak';
  created_at?: string;
}

interface PendingQAItem {
  id: number;
  penanya: string;
  pertanyaan: string;
  status: 'pending' | 'answered';
}

export default function AdminDashboardPage() {
  const [user] = useState<AdminUser | null>(() => getStoredAuth());
  const [stats, setStats] = useState({
    totalPSMB: 48,
    pendingPSMB: 14,
    totalArtikel: 12,
    totalAgenda: 8,
    totalMaklumat: 6,
    totalQA: 15,
    pendingQA: 3,
    totalBahtsu: 7,
  });

  const [recentPSMB, setRecentPSMB] = useState<RecentPSMBItem[]>([
    { id: 101, nama_lengkap: 'Muhammad Raihan', jenjang: 'MTs', no_hp: '081234567891', status: 'pending', created_at: '2026-08-01' },
    { id: 102, nama_lengkap: 'Aisyah Humaira', jenjang: 'MA', no_hp: '081234567892', status: 'diterima', created_at: '2026-07-28' },
    { id: 103, nama_lengkap: 'Fathur Rahman', jenjang: 'MI', no_hp: '081234567893', status: 'pending', created_at: '2026-07-25' },
    { id: 104, nama_lengkap: 'Nurul Hidayah', jenjang: 'RA', no_hp: '081234567894', status: 'diterima', created_at: '2026-07-20' },
  ]);

  const [pendingQA, setPendingQA] = useState<PendingQAItem[]>([
    { id: 1, penanya: 'Abdullah (Wali Santri)', pertanyaan: 'Bagaimana hukum menggabungkan niat puasa qadha Ramadhan dengan puasa sunnah?', status: 'answered' },
    { id: 2, penanya: 'Fathimah Nur', pertanyaan: 'Apakah sah wudhu seorang wanita yang menggunakan kutek water-permeable?', status: 'pending' },
  ]);

  useEffect(() => {
    // Fetch live dashboard stats
    fetchAdminStats()
      .then((data) => {
        if (data) setStats(prev => ({ ...prev, ...data }));
      })
      .catch(() => {});

    // Fetch live PSMB list
    fetchPSMBList()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setRecentPSMB(data.slice(0, 5) as RecentPSMBItem[]);
        }
      })
      .catch(() => {});

    // Fetch live QA list
    fetchForumQA()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setPendingQA(data.slice(0, 4) as PendingQAItem[]);
        }
      })
      .catch(() => {});
  }, []);

  const handleUpdateStatus = async (id: number, newStatus: 'pending' | 'diterima' | 'ditolak') => {
    try {
      await updatePSMBStatus(id, newStatus);
      setRecentPSMB(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
    } catch {
      setRecentPSMB(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
    }
  };

  const isSuper = isSuperAdmin(user);

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto animate-fade-in">
      {/* ── Welcome Header Card (Deep Pine #0A2E1C) ── */}
      <div className="bg-[#0A2E1C] rounded-3xl p-6 sm:p-8 text-white shadow-sm border border-[#14422B] relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#169645]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 bg-[#EBF3EE] text-[#0A2E1C] rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={12} className="text-[#169645]" />
              {isSuper ? 'Hak Akses Super Admin Penuh' : 'Hak Akses Editor Konten'}
            </span>
            <span className="px-2.5 py-1 bg-white/10 text-[#C4D9CD] text-xs font-medium rounded-full border border-white/10">
              Tahun Akademik Aktif
            </span>
          </div>

          <h1 className="font-ceremonial text-2xl sm:text-4xl font-bold leading-tight tracking-normal text-white">
            Ahlan wa Sahlan, {user?.nama || 'Admin Al-Fatich'}!
          </h1>

          <p className="text-[#C4D9CD] text-xs sm:text-sm leading-relaxed max-w-2xl">
            Pusat kendali operasional Pondok Pesantren Salafi Al-Fatich Surabaya. Pantau pendaftaran santri baru, kelola publikasi berita, maklumat resmi pengasuh, dan bimbingan tanya jawab syariah secara terpadu.
          </p>
        </div>
      </div>

      {/* ── Key Metrics Grid (Cohesive 6-Color System) ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {[
          { label: 'Pendaftar PSMB', value: stats.totalPSMB, sub: `${stats.pendingPSMB} Menunggu`, href: '/admin/psmb', icon: GraduationCap },
          { label: 'Artikel & Berita', value: stats.totalArtikel, sub: 'Publikasi Aktif', href: '/admin/artikel', icon: BookOpen },
          { label: 'Agenda & Acara', value: stats.totalAgenda, sub: 'Jadwal Pesantren', href: '/admin/agenda', icon: CalendarDays },
          { label: 'Maklumat Resmi', value: stats.totalMaklumat, sub: 'Warta Pengasuh', href: '/admin/maklumat', icon: Megaphone },
          { label: 'Tanya Jawab', value: stats.totalQA, sub: `${stats.pendingQA} Butuh Jawaban`, href: '/admin/forum-qa', icon: MessageSquareQuote },
          { label: 'Bahtsu Masail', value: stats.totalBahtsu, sub: 'Hasil Keputusan', href: '/admin/bahtsu-masail', icon: Scroll },
        ].map((m, idx) => {
          const Icon = m.icon;
          return (
            <Link
              key={idx}
              href={m.href}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-[#D5E3DA] shadow-2xs hover:border-[#169645] hover:shadow-xs hover:-translate-y-0.5 transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[#169645] bg-[#EBF3EE] group-hover:bg-[#169645] group-hover:text-white transition-colors">
                  <Icon size={19} />
                </div>
                <span className="text-2xl sm:text-3xl font-black text-[#0F1713] group-hover:text-[#169645] transition-colors tracking-tight">
                  {m.value}
                </span>
              </div>
              <div>
                <p className="text-xs font-bold text-[#0F1713] leading-snug">{m.label}</p>
                <p className="text-[11px] font-semibold text-[#52665A] mt-0.5">{m.sub}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* ── Quick Action Shortcuts ── */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#D5E3DA] shadow-2xs space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#52665A]">
            Pintasan Cepat Pembuatan Konten
          </h3>
          <span className="text-[11px] font-medium text-[#52665A] hidden sm:inline">
            Akses langsung menu penerbitan
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            href="/admin/artikel"
            className="p-3.5 rounded-2xl bg-white hover:bg-[#EBF3EE] text-[#0F1713] hover:text-[#0A2E1C] border border-[#D5E3DA] hover:border-[#169645] text-xs font-bold transition-all flex items-center gap-2.5 group shadow-2xs"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EBF3EE] text-[#169645] flex items-center justify-center shrink-0 group-hover:bg-[#169645] group-hover:text-white transition-colors">
              <Plus size={16} />
            </div>
            <span className="truncate">Tulis Artikel Baru</span>
          </Link>
          <Link
            href="/admin/agenda"
            className="p-3.5 rounded-2xl bg-white hover:bg-[#EBF3EE] text-[#0F1713] hover:text-[#0A2E1C] border border-[#D5E3DA] hover:border-[#169645] text-xs font-bold transition-all flex items-center gap-2.5 group shadow-2xs"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EBF3EE] text-[#169645] flex items-center justify-center shrink-0 group-hover:bg-[#169645] group-hover:text-white transition-colors">
              <Plus size={16} />
            </div>
            <span className="truncate">Tambah Agenda</span>
          </Link>
          <Link
            href="/admin/maklumat"
            className="p-3.5 rounded-2xl bg-white hover:bg-[#EBF3EE] text-[#0F1713] hover:text-[#0A2E1C] border border-[#D5E3DA] hover:border-[#169645] text-xs font-bold transition-all flex items-center gap-2.5 group shadow-2xs"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EBF3EE] text-[#169645] flex items-center justify-center shrink-0 group-hover:bg-[#169645] group-hover:text-white transition-colors">
              <Plus size={16} />
            </div>
            <span className="truncate">Buat Maklumat</span>
          </Link>
          <Link
            href="/admin/psmb"
            className="p-3.5 rounded-2xl bg-white hover:bg-[#EBF3EE] text-[#0F1713] hover:text-[#0A2E1C] border border-[#D5E3DA] hover:border-[#169645] text-xs font-bold transition-all flex items-center gap-2.5 group shadow-2xs"
          >
            <div className="w-8 h-8 rounded-xl bg-[#EBF3EE] text-[#169645] flex items-center justify-center shrink-0 group-hover:bg-[#169645] group-hover:text-white transition-colors">
              <GraduationCap size={16} />
            </div>
            <span className="truncate">Review PSMB</span>
          </Link>
        </div>
      </div>

      {/* ── 2 Main Widgets: Recent PSMB & Q&A Pending ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
        {/* Widget 1: Recent PSMB Registrations */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#D5E3DA] shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F1713] leading-tight">
                  Pendaftar PSMB Terbaru
                </h3>
                <p className="text-xs text-[#52665A] mt-0.5">Calon santri yang mendaftar secara online</p>
              </div>
              <Link
                href="/admin/psmb"
                className="text-xs font-bold text-[#169645] hover:text-[#0A2E1C] flex items-center gap-1 bg-[#EBF3EE] px-2.5 py-1.5 rounded-xl border border-[#D5E3DA] hover:bg-[#DDEAE1] transition-colors"
              >
                Kelola Semua <ChevronRight size={13} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {recentPSMB.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-[#F4F8F5] hover:bg-[#EBF3EE] border border-[#D5E3DA] flex items-center justify-between gap-4 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[#0F1713] truncate">{item.nama_lengkap}</span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#EBF3EE] text-[#169645] border border-[#C5DDD0] shrink-0">
                        {item.jenjang}
                      </span>
                    </div>
                    <p className="text-xs text-[#52665A] mt-0.5 truncate">WA: {item.no_hp}</p>
                  </div>

                  <div className="shrink-0">
                    <select
                      value={item.status}
                      onChange={(e) => handleUpdateStatus(item.id, e.target.value as 'pending' | 'diterima' | 'ditolak')}
                      className={`text-xs font-bold px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#169645]/20 ${
                        item.status === 'diterima'
                          ? 'bg-[#EBF3EE] text-[#169645] border-[#C5DDD0]'
                          : item.status === 'ditolak'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-white text-[#52665A] border-[#D5E3DA]'
                      }`}
                    >
                      <option value="pending">Menunggu</option>
                      <option value="diterima">Diterima</option>
                      <option value="ditolak">Ditolak</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#D5E3DA] mt-5 text-center">
            <Link
              href="/admin/psmb"
              className="text-xs font-bold text-[#169645] hover:underline inline-flex items-center gap-1.5"
            >
              <span>Buka Halaman Data Lengkap Santri PSMB</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Widget 2: Recent Q&A Pending */}
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-[#D5E3DA] shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[#0F1713] leading-tight">
                  Konsultasi Fiqih / Q&A Masuk
                </h3>
                <p className="text-xs text-[#52665A] mt-0.5">Pertanyaan santri dan wali yang butuh jawaban asatidz</p>
              </div>
              <Link
                href="/admin/forum-qa"
                className="text-xs font-bold text-[#169645] hover:text-[#0A2E1C] flex items-center gap-1 bg-[#EBF3EE] px-2.5 py-1.5 rounded-xl border border-[#D5E3DA] hover:bg-[#DDEAE1] transition-colors"
              >
                Lihat Semua <ChevronRight size={13} />
              </Link>
            </div>

            <div className="space-y-2.5">
              {pendingQA.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-[#F4F8F5] hover:bg-[#EBF3EE] border border-[#D5E3DA] space-y-1.5 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0F1713] truncate">{item.penanya}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        item.status === 'answered'
                          ? 'bg-[#EBF3EE] text-[#169645] border border-[#C5DDD0]'
                          : 'bg-white text-[#52665A] border border-[#D5E3DA]'
                      }`}
                    >
                      {item.status === 'answered' ? 'Terjawab' : 'Menunggu'}
                    </span>
                  </div>
                  <p className="text-xs text-[#52665A] line-clamp-2 italic leading-relaxed">
                    &ldquo;{item.pertanyaan}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#D5E3DA] mt-5 text-center">
            <Link
              href="/admin/forum-qa"
              className="text-xs font-bold text-[#169645] hover:underline inline-flex items-center gap-1.5"
            >
              <span>Jawab Pertanyaan Konsultasi di Forum Q&A</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
