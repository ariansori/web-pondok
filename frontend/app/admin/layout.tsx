// frontend/app/admin/layout.tsx
'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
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
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Building2,
  Clock,
  UserCheck,
  ChevronRight,
  ExternalLink,
  Calendar,
  Menu,
  X,
} from 'lucide-react';
import { getStoredAuth, setStoredAuth, clearStoredAuth, isSuperAdmin, canAccessWebProfileAdmin, type AdminUser } from '@/lib/auth';
import { getMe, logoutAdmin } from '@/lib/api';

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
    title: 'Lembaga & Profil',
    items: [
      { label: 'Lembaga Pendidikan', href: '/admin/lembaga', icon: Building2 },
      { label: 'Sejarah Pesantren', href: '/admin/sejarah', icon: Clock },
      { label: 'Biografi Pendiri', href: '/admin/pendiri', icon: UserCheck },
      { label: 'Profil & Statistik', href: '/admin/profil', icon: Sliders },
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
      { label: 'Manajemen Admin', href: '/admin/users', icon: Users, superadminOnly: true },
    ],
  },
];

const subscribe = () => () => {};
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

const SIDEBAR_COLLAPSED_KEY = 'admin_sidebar_collapsed';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  // Lazy initializer reads localStorage once on mount
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [tooltip, setTooltip] = useState<{ label: string; top: number } | null>(null);

  const mounted = useMounted();
  const isLoginPage = pathname === '/admin/login';

  const storedUser = mounted && !isLoginPage ? getStoredAuth() : null;
  const [verifiedUser, setVerifiedUser] = useState<AdminUser | null>(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  const user = verifiedUser ?? storedUser;
  const hasSession = canAccessWebProfileAdmin(user);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
    setTooltip(null);
  };

  // Verifikasi sesi secara live ke /api/auth/me dan sinkronkan logout lintas-tab
  useEffect(() => {
    if (!mounted || isLoginPage) return;

    const current = getStoredAuth();
    if (!canAccessWebProfileAdmin(current)) {
      clearStoredAuth();
      router.replace('/admin/login');
      return;
    }

    let cancelled = false;
    getMe()
      .then((res) => {
        if (cancelled) return;
        const liveUser = res?.user as AdminUser | undefined;
        if (!liveUser || (liveUser.role !== 'superadmin' && liveUser.role !== 'admin')) {
          clearStoredAuth();
          setVerifiedUser(null);
          router.replace('/admin/login');
          return;
        }
        const merged: AdminUser = { ...liveUser, token: current!.token };
        setStoredAuth(merged);
        setVerifiedUser(merged);
        setSessionChecked(true);
      })
      .catch(() => {
        if (cancelled) return;
        clearStoredAuth();
        setVerifiedUser(null);
        router.replace('/admin/login');
      });

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'alfatich_admin_auth' && !e.newValue) {
        setVerifiedUser(null);
        router.replace('/admin/login');
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      cancelled = true;
      window.removeEventListener('storage', onStorage);
    };
  }, [mounted, isLoginPage, router]);

  // Close mobile drawer on route change
  const closeMobileOnNav = () => setMobileOpen(false);

  const handleLogout = async () => {
    try {
      await logoutAdmin();
    } catch {
      // Tetap bersihkan sesi lokal walau server sudah menolak token
    }
    clearStoredAuth();
    setVerifiedUser(null);
    router.replace('/admin/login');
  };

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (!mounted || !hasSession || !sessionChecked) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-sm text-[#52665A]">
          <span className="w-6 h-6 rounded-full border-2 border-[#169645] border-t-transparent animate-spin" />
          <p className="font-medium">Memuat sesi admin Al-Fatich...</p>
        </div>
      </div>
    );
  }

  const isSuper = isSuperAdmin(user);

  // Active breadcrumbs calculation
  const activeGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.href === pathname));
  const activeItem = activeGroup?.items.find((i) => i.href === pathname);
  const currentLabel = activeItem?.label ?? 'Dashboard';
  const currentGroupTitle = activeGroup?.title ?? 'Ringkasan';

  const sidebarW = collapsed ? 'w-[72px]' : 'w-[260px]';
  const contentPl = collapsed ? 'lg:pl-[72px]' : 'lg:pl-[260px]';

  // Format Current Date (Indonesian Locale)
  const currentDateStr = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="admin-shell min-h-screen bg-[#F4F8F5] text-[#0F1713] font-sans antialiased selection:bg-[#EBF3EE] selection:text-[#0A2E1C]">
      {/* ── Sidebar desktop ── */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col transition-all duration-300 ease-in-out hidden lg:flex ${sidebarW} bg-[#0A2E1C] border-r border-[#14422B] shadow-lg`}
        aria-label="Navigasi admin"
      >
        {/* Brand Header & Sidebar-Only Collapse Toggle */}
        <div
          className={`h-16 border-b border-[#14422B] shrink-0 flex items-center transition-all ${
            collapsed ? 'justify-center px-2' : 'px-4 justify-between'
          }`}
        >
          <Link
            href="/admin"
            className="flex items-center gap-3 min-w-0 group"
            title={collapsed ? 'PP Al-Fatich - Panel Pengelola' : undefined}
          >
            <div className="relative shrink-0">
              <Image
                src="/lambang-alfatich.png"
                alt="Lambang Al-Fatich"
                width={32}
                height={32}
                className="shrink-0 object-contain drop-shadow transition-transform group-hover:scale-105"
              />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block text-sm font-bold text-white tracking-tight leading-tight truncate">
                  PP Al-Fatich
                </span>
                <span className="block text-[11px] font-medium text-[#A3C4B2] leading-tight truncate">
                  Panel Pengelola
                </span>
              </div>
            )}
          </Link>

          {!collapsed && (
            <button
              onClick={toggleCollapse}
              title="Perkecil sidebar"
              className="p-1.5 rounded-lg text-[#A3C4B2] hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Perkecil sidebar"
            >
              <PanelLeftClose size={18} />
            </button>
          )}
        </div>

        {/* Collapsed expand toggle button */}
        {collapsed && (
          <div className="pt-2 px-3 shrink-0 flex justify-center">
            <button
              onClick={toggleCollapse}
              title="Perluas sidebar"
              className="w-10 h-10 flex items-center justify-center text-[#A3C4B2] hover:text-white hover:bg-white/10 rounded-xl transition-colors"
              aria-label="Perluas sidebar"
            >
              <PanelLeftOpen size={18} />
            </button>
          </div>
        )}

        {/* Navigasi Links */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-3 px-2 space-y-3.5">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((i) => !i.superadminOnly || isSuper);
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {!collapsed ? (
                  <p className="px-3 pt-1 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#7EAA92]">
                    {group.title}
                  </p>
                ) : (
                  <div className="my-2 mx-2 border-t border-[#14422B]" />
                )}

                <ul className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <li key={item.href} className="relative">
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          onMouseEnter={(e) => {
                            if (collapsed) {
                              const rect = e.currentTarget.getBoundingClientRect();
                              setTooltip({ label: item.label, top: rect.top + rect.height / 2 });
                            }
                          }}
                          onMouseLeave={() => setTooltip(null)}
                          className={`flex items-center rounded-xl text-[13px] transition-all duration-150 group relative
                            ${collapsed ? 'justify-center py-2.5 px-0 h-11 w-full' : 'gap-3 px-3 py-2.5'}
                            ${
                              active
                                ? 'bg-[#169645] text-white font-semibold shadow-xs'
                                : 'text-[#C4D9CD] hover:bg-white/[0.08] hover:text-white font-medium'
                            }`}
                        >
                          <Icon
                            size={18}
                            className={`shrink-0 transition-colors ${
                              active ? 'text-white' : 'text-[#8DB49F] group-hover:text-white'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </nav>

        {/* Floating Tooltip saat Collapsed */}
        {collapsed && tooltip && (
          <div
            className="fixed left-[78px] z-[100] -translate-y-1/2 px-3 py-1.5 rounded-lg bg-[#0F1713] text-white text-xs font-semibold shadow-2xl border border-[#14422B] pointer-events-none whitespace-nowrap animate-fade-in flex items-center gap-1.5"
            style={{ top: tooltip.top }}
          >
            <span>{tooltip.label}</span>
            <div className="absolute right-full top-1/2 -translate-y-1/2 -mr-px border-4 border-transparent border-r-[#0F1713]" />
          </div>
        )}

        {/* Footer: Clean Logout Only (No duplicate user card, no website link) */}
        <div className="shrink-0 border-t border-[#14422B] p-3">
          <button
            onClick={handleLogout}
            onMouseEnter={(e) => {
              if (collapsed) {
                const rect = e.currentTarget.getBoundingClientRect();
                setTooltip({ label: 'Keluar', top: rect.top + rect.height / 2 });
              }
            }}
            onMouseLeave={() => setTooltip(null)}
            className={`w-full flex items-center rounded-xl text-xs font-semibold text-[#C4D9CD] hover:bg-red-500/15 hover:text-red-300 transition-colors
              ${collapsed ? 'justify-center py-2 px-0 h-10' : 'gap-2.5 px-3 py-2.5'}`}
          >
            <LogOut size={16} className="shrink-0 text-red-400" />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* ── Sidebar mobile (drawer) ── */}
      <aside
        key={pathname}
        className={`fixed inset-y-0 left-0 z-50 w-[280px] bg-[#0A2E1C] flex flex-col transition-transform duration-300 ease-out lg:hidden shadow-2xl border-r border-[#14422B] ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Navigasi admin mobile"
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#14422B] shrink-0">
          <Link href="/admin" onClick={closeMobileOnNav} className="flex items-center gap-3 min-w-0">
            <Image
              src="/lambang-alfatich.png"
              alt="Lambang Al-Fatich"
              width={32}
              height={32}
              className="shrink-0 object-contain drop-shadow"
            />
            <div className="min-w-0">
              <span className="block text-sm font-bold text-white leading-tight truncate">PP Al-Fatich</span>
              <span className="block text-[11px] font-medium text-[#A3C4B2] leading-tight">Panel Pengelola</span>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="p-1.5 rounded-lg text-[#A3C4B2] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Tutup menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-3.5">
          {NAV_GROUPS.map((group) => {
            const items = group.items.filter((i) => !i.superadminOnly || isSuper);
            if (items.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                <p className="px-3 pt-1 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#7EAA92]">
                  {group.title}
                </p>
                <ul className="space-y-1">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;

                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          onClick={closeMobileOnNav}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] transition-colors ${
                            active
                              ? 'bg-[#169645] text-white font-semibold shadow-xs'
                              : 'text-[#C4D9CD] hover:bg-white/[0.08] hover:text-white font-medium'
                          }`}
                        >
                          <Icon size={18} className={active ? 'text-white' : 'text-[#8DB49F]'} />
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

        <div className="shrink-0 border-t border-[#14422B] p-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#C4D9CD] hover:bg-red-500/15 hover:text-red-300 transition-colors"
          >
            <LogOut size={16} className="text-red-400" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Backdrop mobile */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-[#0F1713]/60 backdrop-blur-xs lg:hidden transition-opacity"
          aria-hidden="true"
        />
      )}

      {/* ── Main Workspace Content ── */}
      <div className={`flex flex-col min-h-screen min-w-0 transition-all duration-300 ease-in-out ${contentPl}`}>
        {/* Topbar Header (No duplicate collapse icon) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-[#D5E3DA] flex items-center justify-between gap-3 px-4 sm:px-6 shadow-2xs">
          {/* Sisi Kiri: Mobile Toggle & Breadcrumbs Only */}
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#52665A] hover:bg-[#EBF3EE] transition-colors"
              aria-label="Buka menu navigasi"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb Hierarchy */}
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#52665A] font-medium">
                <Link href="/admin" className="hover:text-[#169645] transition-colors">
                  Admin
                </Link>
                {pathname !== '/admin' && (
                  <>
                    <ChevronRight size={13} className="text-[#8DB49F] shrink-0" />
                    <span className="text-[#52665A] truncate hidden sm:inline">{currentGroupTitle}</span>
                    <ChevronRight size={13} className="text-[#8DB49F] shrink-0 hidden sm:inline" />
                    <span className="text-[#0F1713] font-semibold truncate">{currentLabel}</span>
                  </>
                )}
                {pathname === '/admin' && (
                  <>
                    <ChevronRight size={13} className="text-[#8DB49F] shrink-0" />
                    <span className="text-[#0F1713] font-semibold truncate">Dashboard Utama</span>
                  </>
                )}
              </nav>
            </div>
          </div>

          {/* Sisi Kanan: Date, Web Publik Link, Centralized Admin Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Tanggal Aktif */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F8F5] border border-[#D5E3DA] text-[#52665A] text-xs font-medium">
              <Calendar size={13} className="text-[#169645]" />
              <span>{currentDateStr}</span>
            </div>

            {/* Quick Web Publik Link */}
            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#169645] bg-[#EBF3EE] hover:bg-[#DDEAE1] border border-[#D5E3DA] transition-colors"
            >
              <Globe size={13} />
              <span className="hidden sm:inline">Web Publik</span>
              <ExternalLink size={11} className="text-[#169645]" />
            </Link>

            {/* Centralized Admin Profile with Super Admin Badge */}
            <div className="flex items-center gap-2.5 pl-2 sm:pl-3 border-l border-[#D5E3DA]">
              <div className="w-8 h-8 rounded-full bg-[#0A2E1C] text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs ring-2 ring-[#EBF3EE]">
                {user?.nama?.charAt(0) || 'A'}
              </div>
              <div className="hidden sm:flex flex-col text-left min-w-0">
                <span className="text-xs font-bold text-[#0F1713] truncate max-w-[140px] leading-tight">
                  {user?.nama || 'Admin Al-Fatich'}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#169645] leading-tight">
                  <ShieldCheck size={11} />
                  {isSuper ? 'Super Admin' : 'Admin Konten'}
                </span>
              </div>
              {/* Mobile-only Super Admin indicator dot */}
              {isSuper && (
                <span className="sm:hidden w-2 h-2 rounded-full bg-[#169645] ring-2 ring-white" title="Super Admin" />
              )}
            </div>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">{children}</main>
      </div>
    </div>
  );
}
