// frontend/app/admin/layout.tsx
'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  Megaphone,
  Image as ImageIcon,
  MessageSquareQuote,
  Scroll,
  GraduationCap,
  Sliders,
  Users,
  LogOut,
  Globe,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { getStoredAuth, clearStoredAuth, isSuperAdmin } from '@/lib/auth';

const NAV_GROUPS: {
  title: string;
  items: { label: string; href: string; icon: typeof LayoutDashboard; superadminOnly?: boolean }[];
}[] = [
  {
    title: 'Ringkasan',
    items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }],
  },
  {
    title: 'Konten Publikasi',
    items: [
      { label: 'Artikel & Berita', href: '/admin/artikel', icon: BookOpen },
      { label: 'Agenda & Acara', href: '/admin/agenda', icon: CalendarDays },
      { label: 'Maklumat Resmi', href: '/admin/maklumat', icon: Megaphone },
      { label: 'Galeri Kegiatan', href: '/admin/galeri', icon: ImageIcon },
    ],
  },
  {
    title: 'Layanan Santri',
    items: [
      { label: 'Tanya Jawab Syariah', href: '/admin/forum-qa', icon: MessageSquareQuote },
      { label: 'Bahtsu Masail', href: '/admin/bahtsu-masail', icon: Scroll },
      { label: 'Pendaftaran PSMB', href: '/admin/psmb', icon: GraduationCap },
    ],
  },
  {
    title: 'Pengaturan',
    items: [
      { label: 'Profil & Statistik', href: '/admin/profil', icon: Sliders },
      { label: 'Manajemen Admin', href: '/admin/users', icon: Users, superadminOnly: true },
    ],
  },
];

// false saat render di server / hydration, true setelah di browser.
// Menggantikan pola useEffect(() => setMounted(true)).
const subscribe = () => () => { };
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const mounted = useMounted();
  const isLoginPage = pathname === '/admin/login';

  // Baca sesi langsung dari storage (hanya di browser), tanpa setState di effect.
  const user = mounted && !isLoginPage ? getStoredAuth() : null;
  const hasSession = !!user?.token;

  // Effect hanya untuk redirect (sistem eksternal: router).
  useEffect(() => {
    if (!mounted || isLoginPage) return;
    if (!hasSession) router.replace('/admin/login');
  }, [mounted, isLoginPage, hasSession, router]);

  // Tutup drawer setiap kali pindah halaman.
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const handleLogout = () => {
    clearStoredAuth();
    router.replace('/admin/login');
  };

  // Halaman login tidak diproteksi dan tanpa sidebar
  if (isLoginPage) {
    return <>{children}</>;
  }

  // Belum mounted, atau belum ada sesi (sedang redirect)
  if (!mounted || !hasSession) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <span className="w-4 h-4 rounded-full border-2 border-green-700 border-t-transparent animate-spin" />
          Memuat sesi admin...
        </div>
      </div>
    );
  }

  const isSuper = isSuperAdmin(user);
  const currentLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === pathname)?.label ?? 'Dashboard';

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-gray-900">
      {/* ── Sidebar ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[264px] bg-white border-r border-gray-200/80 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-xl lg:shadow-none' : '-translate-x-full'
        }`}
        aria-label="Navigasi admin"
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-gray-100 shrink-0">
          <Link href="/admin" className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-green-700 text-white flex items-center justify-center text-sm font-bold shrink-0">
              AF
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-900 leading-tight truncate">
                Al-Fatich
              </span>
              <span className="block text-[11px] text-gray-500 leading-tight">
                Panel Pengelola Website
              </span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden -mr-1 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100"
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigasi */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((i) => !i.superadminOnly || isSuper);
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="mb-5 last:mb-0">
                <p className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {group.title}
                </p>
                <ul className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${
                            active
                              ? 'bg-green-50 text-green-800 font-semibold'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 font-medium'
                          }`}
                        >
                          <Icon size={17} className={active ? 'text-green-700' : 'text-gray-400'} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Bawah: akun + aksi */}
        <div className="shrink-0 border-t border-gray-100 p-3 space-y-1">
          {user && (
            <div className="flex items-center gap-2.5 px-3 py-2 mb-1">
              <span className="w-8 h-8 rounded-full bg-green-50 text-green-800 flex items-center justify-center text-xs font-bold shrink-0">
                {user.nama.charAt(0)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-gray-900 truncate">
                  {user.nama}
                </span>
                <span className="flex items-center gap-1 text-[11px] text-gray-500">
                  {isSuper && <ShieldCheck size={11} className="text-green-700" />}
                  {isSuper ? 'Super Admin' : 'Admin Konten'}
                </span>
              </span>
            </div>
          )}

          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
          >
            <Globe size={17} className="text-gray-400" />
            <span>Lihat Website</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors"
          >
            <LogOut size={17} className="text-gray-400" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Backdrop untuk mobile */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-gray-900/30 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* ── Konten Utama ── */}
      <div className="lg:pl-[264px] flex flex-col min-h-screen min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 backdrop-blur-md border-b border-gray-200/80 flex items-center gap-3 px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden -ml-1 p-2 rounded-lg text-gray-600 hover:bg-gray-100"
            aria-label="Buka menu"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="text-sm sm:text-base font-semibold text-gray-900 truncate">
              {currentLabel}
            </h1>
            <p className="text-[11px] sm:text-xs text-gray-500 truncate">
              Pondok Pesantren Salafi Al-Fatich Surabaya
            </p>
          </div>

          {isSuper && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 text-green-800 text-[11px] font-semibold">
              <ShieldCheck size={12} /> Super Admin
            </span>
          )}
        </header>

        {/* Area konten */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">{children}</main>
      </div>
    </div>
  );
}
