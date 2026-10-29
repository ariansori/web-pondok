'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { 
  Menu, 
  X, 
  ChevronDown, 
  GraduationCap, 
  PhoneCall, 
  FileText, 
  Search 
} from 'lucide-react';
import { NAV_LINKS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { GlobalSearchModal } from '@/components/ui/GlobalSearchModal';

type NavChild = { label: string; href?: string; children?: NavChild[] };
type NavItem = { label: string; href?: string; children?: NavChild[] };

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [activeMobile, setActiveMobile] = useState<string | null>(null);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Shortcut keyboard global Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
    setActiveDropdown(null);
    setActiveMobile(null);
  }

  const isActive = (href?: string) => {
    if (!href) return false;
    return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(href + '/');
  };

  // Induk dianggap aktif kalau salah satu anaknya aktif
  const isItemActive = (item: NavItem) =>
    isActive(item.href) ||
    !!item.children?.some(
      (c) => isActive(c.href) || c.children?.some((s) => isActive(s.href))
    );

  return (
    <header
      ref={navRef}
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-shadow duration-300',
        scrolled ? 'shadow-xl shadow-black/25' : ''
      )}
      style={{ backgroundColor: '#0A2E1C' }}
    >
      {/* ── BARIS NAVIGASI ATAS (TOPBAR) — Disembunyikan di Mobile (layar kecil) ── */}
      <div className="hidden md:block w-full bg-gradient-to-r from-[#169645] via-[#22B056] to-[#14833c] text-white border-b border-emerald-400/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between text-xs">
          
          {/* Sisi Kiri: Ikon Media Sosial (Instagram, YouTube, Facebook, TikTok) */}
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-emerald-100 font-medium mr-1 hidden lg:inline">
              Media Sosial:
            </span>
            <div className="flex items-center gap-1.5">
              {/* Instagram */}
              <a
                href="https://instagram.com/alfatich.surabaya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram PP Al-Fatich"
                className="w-6 h-6 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white transition-all hover:scale-110"
                title="Instagram @alfatich.surabaya"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>

              {/* YouTube */}
              <a
                href="https://youtube.com/@alfatich"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube PP Al-Fatich"
                className="w-6 h-6 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white transition-all hover:scale-110"
                title="YouTube PP Al-Fatich"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>

              {/* Facebook */}
              <a
                href="https://facebook.com/alfatichsurabaya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook PP Al-Fatich"
                className="w-6 h-6 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white transition-all hover:scale-110"
                title="Facebook PP Al-Fatich"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>

              {/* TikTok */}
              <a
                href="https://tiktok.com/@alfatich.surabaya"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok PP Al-Fatich"
                className="w-6 h-6 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/30 text-white transition-all hover:scale-110"
                title="TikTok @alfatich.surabaya"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-1.01-.02 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.24 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Sisi Kanan: Menu Cepat (Hubungi Kami, E-Brosur, Tombol Pencarian Modal) */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* 1. Hubungi Kami (Halaman Kontak Resmi) */}
            <Link
              href="/kontak"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 text-white font-bold text-[11px] sm:text-xs transition-all hover:scale-105 active:scale-95 shadow-2xs"
              title="Halaman Kontak & Informasi Pesantren"
            >
              <PhoneCall size={12} className="text-yellow-300 shrink-0" />
              <span>Hubungi Kami</span>
            </Link>

            {/* 2. E-Brosur */}
            <a
              href="/uploads/pamflet-psmb.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 hover:bg-white/25 active:bg-white/30 text-white font-bold text-[11px] sm:text-xs transition-all hover:scale-105 active:scale-95 shadow-2xs"
              title="Lihat &amp; Unduh E-Brosur Pesantren"
            >
              <FileText size={12} className="text-yellow-300 shrink-0" />
              <span>E-Brosur</span>
            </a>

            {/* 3. Tombol Trigger Pencarian Seluruh Website (Adaptasi Gambar Referensi CRMAI Docs) */}
            <button
              type="button"
              onClick={() => setSearchModalOpen(true)}
              className="flex items-center gap-2 px-3 py-1 text-xs rounded-full bg-black/20 hover:bg-black/35 border border-white/25 text-white/90 hover:text-white transition-all shadow-2xs cursor-pointer group"
              title="Cari seluruh website (Ctrl + K)"
            >
              <Search size={12} className="text-white/80 group-hover:text-white shrink-0" />
              <span className="text-[11px] sm:text-xs font-medium text-white/90">Search...</span>
              <kbd className="hidden lg:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-bold text-white/90 bg-white/20 rounded border border-white/30 ml-1">
                Ctrl K
              </kbd>
            </button>
          </div>

        </div>
      </div>

      {/* ── BARIS NAVIGASI UTAMA (MAIN NAV) ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[68px] flex items-center justify-between border-b border-[#14422B]">
        {/* Logo (Emblem Bersih Saja, Teks Dihapus Sesuai Permintaan) */}
        <Link href="/" className="flex items-center group shrink-0" title="Beranda PP. Al-Fatich">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform overflow-hidden">
            <Image
              src="/lambang-alfatich.png"
              alt="Logo Pondok Pesantren Al-Fatich"
              width={48}
              height={48}
              className="object-contain w-full h-full p-0.5"
              priority
            />
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1" aria-label="Navigasi utama">
          {(NAV_LINKS as NavItem[]).map((item) => {
            const active = isItemActive(item);
            const open = activeDropdown === item.label;
            const itemClass = cn(
              'flex items-center gap-1 px-3 py-2 rounded-xl text-sm font-semibold transition-colors duration-200',
              active ? 'text-white bg-[#169645] shadow-xs' : 'text-white/85 hover:text-white hover:bg-white/10'
            );

            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => item.children && setActiveDropdown(item.label)}
                onMouseLeave={() => setActiveDropdown(null)}
                onKeyDown={(e) => e.key === 'Escape' && setActiveDropdown(null)}
              >
                {item.children ? (
                  <button
                    type="button"
                    className={itemClass}
                    aria-haspopup="menu"
                    aria-expanded={open}
                    onClick={() => setActiveDropdown(open ? null : item.label)}
                  >
                    {item.label}
                    <ChevronDown
                      size={15}
                      className={cn('transition-transform duration-200', open && 'rotate-180')}
                    />
                  </button>
                ) : (
                  <Link href={item.href ?? '/'} className={itemClass}>
                    {item.label}
                  </Link>
                )}

                {/* Dropdown */}
                {item.children && open && (
                  <div className="absolute top-full left-0 pt-2 min-w-[220px] z-50">
                    <div className="bg-white rounded-2xl shadow-xl border border-[#D5E3DA] overflow-hidden py-2">
                      {item.children.map((child) =>
                        child.href ? (
                          <Link
                            key={child.label}
                            href={child.href}
                            className={cn(
                              'block px-4 py-2.5 text-sm transition-colors',
                              isActive(child.href)
                                ? 'text-[#169645] font-semibold bg-[#EBF3EE]'
                                : 'text-[#0F1713] hover:bg-[#EBF3EE] hover:text-[#169645]'
                            )}
                          >
                            {child.label}
                          </Link>
                        ) : (
                          /* Multi-level group */
                          <div key={child.label}>
                            <p className="px-4 pt-3 pb-1 text-xs font-bold text-[#169645] uppercase tracking-wider">
                              {child.label}
                            </p>
                            {child.children?.map((sub) => (
                              <Link
                                key={sub.label}
                                href={sub.href ?? '#'}
                                className="block px-4 py-2 ml-2 text-sm text-[#52665A] hover:bg-[#EBF3EE] hover:text-[#169645] transition-colors"
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* PSMB CTA + Search Trigger Mobile + Burger */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Tombol Search Mobile (Layar kecil dapat membuka modal pencarian) */}
          <button
            type="button"
            onClick={() => setSearchModalOpen(true)}
            className="md:hidden p-2 rounded-xl text-white/90 hover:text-white hover:bg-white/10 active:bg-white/20 transition-colors"
            aria-label="Pencarian seluruh website"
            title="Cari..."
          >
            <Search size={21} />
          </button>

          <Link
            href="/psmb"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold text-[#0A2E1C] bg-[#EBF3EE] hover:bg-white border border-white/20 shadow-sm transition-all hover:scale-105"
          >
            <GraduationCap size={17} className="text-[#169645]" />
            PSMB
          </Link>

          {/* Burger Menu Mobile */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* ── MOBILE DRAWER MENU ── */}
      <div
        className={cn(
          'lg:hidden absolute top-full left-0 right-0 bg-white shadow-2xl border-t border-[#D5E3DA] overflow-hidden transition-all duration-300',
          mobileOpen ? 'max-h-screen opacity-100 visible' : 'max-h-0 opacity-0 invisible'
        )}
      >
        <div className="px-4 py-4 space-y-2 max-h-[82vh] overflow-y-auto">
          
          {/* Quick Search on Mobile Drawer (Buka Command Palette) */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setSearchModalOpen(true);
            }}
            className="w-full flex items-center justify-between pl-3.5 pr-4 py-2.5 rounded-xl border border-gray-200 text-xs text-gray-500 bg-gray-50 hover:bg-gray-100 active:bg-gray-200 transition-all mb-2 text-left shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <Search size={15} className="text-gray-400 shrink-0" />
              <span>Cari seluruh website Al-Fatich...</span>
            </div>
            <kbd className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-200 text-gray-700 font-semibold">
              Cari
            </kbd>
          </button>

          {/* Quick Actions Row */}
          <div className="grid grid-cols-2 gap-2 mb-2">
            <Link
              href="/kontak"
              onClick={() => setMobileOpen(false)}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors border border-emerald-200/60"
            >
              <PhoneCall size={13} className="text-emerald-700" />
              Hubungi Kami
            </Link>
            <a
              href="/uploads/pamflet-psmb.jpg"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors border border-emerald-200/60"
            >
              <FileText size={13} className="text-emerald-700" />
              E-Brosur
            </a>
          </div>

          <Link
            href="/psmb"
            className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl font-bold text-xs sm:text-sm text-[#0A2E1C] bg-[#EBF3EE] hover:bg-[#DDEAE1] border border-[#D5E3DA] mb-3 transition-colors"
          >
            <GraduationCap size={16} className="text-[#169645]" />
            Daftar PSMB Sekarang
          </Link>

          {(NAV_LINKS as NavItem[]).map((item) => {
            const active = isItemActive(item);
            return (
              <div key={item.label}>
                {item.children ? (
                  <>
                    <button
                      onClick={() => setActiveMobile(activeMobile === item.label ? null : item.label)}
                      aria-expanded={activeMobile === item.label}
                      className={cn(
                        'flex items-center justify-between w-full px-3 py-2.5 rounded-lg text-sm font-semibold hover:bg-[#EBF3EE] transition-colors',
                        active ? 'text-[#169645]' : 'text-[#0F1713]'
                      )}
                    >
                      {item.label}
                      <ChevronDown
                        size={16}
                        className={cn('transition-transform', activeMobile === item.label && 'rotate-180')}
                      />
                    </button>
                    {activeMobile === item.label && (
                      <div className="ml-4 mt-1 space-y-1 border-l-2 border-[#D5E3DA] pl-3">
                        {item.children.map((child) =>
                          child.href ? (
                            <Link
                              key={child.label}
                              href={child.href}
                              className={cn(
                                'block px-3 py-2 text-sm rounded-lg transition-colors hover:text-[#169645] hover:bg-[#EBF3EE]',
                                isActive(child.href) ? 'text-[#169645] font-semibold' : 'text-[#52665A]'
                              )}
                            >
                              {child.label}
                            </Link>
                          ) : (
                            <div key={child.label}>
                              <p className="px-3 pt-2 pb-1 text-xs font-bold text-[#169645] uppercase">
                                {child.label}
                              </p>
                              {child.children?.map((sub) => (
                                <Link
                                  key={sub.label}
                                  href={sub.href ?? '#'}
                                  className="block px-3 py-2 ml-2 text-sm text-[#52665A] hover:text-[#169645] hover:bg-[#EBF3EE] rounded-lg transition-colors"
                                >
                                  {sub.label}
                                </Link>
                              ))}
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <Link
                    href={item.href ?? '/'}
                    className={cn(
                      'block px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors',
                      active ? 'text-[#169645] bg-[#EBF3EE]' : 'text-[#0F1713] hover:bg-[#EBF3EE] hover:text-[#169645]'
                    )}
                  >
                    {item.label}
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── MODAL PENCARIAN GLOBAL (COMMAND PALETTE SELURUH WEBSITE) ── */}
      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
      />
    </header>
  );
}
