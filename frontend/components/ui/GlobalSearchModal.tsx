'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Search, 
  X, 
  ArrowRight, 
  Compass, 
  BookOpen, 
  Calendar, 
  Bell, 
  GraduationCap, 
  MessageSquare, 
  Building2, 
  ExternalLink,
  PhoneCall
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { fetchArtikel, fetchAgenda, fetchMaklumat } from '@/lib/api';

export interface SearchItem {
  id: string;
  title: string;
  url: string;
  category: 'Profil' | 'Lembaga' | 'Informasi' | 'Artikel' | 'Agenda' | 'Maklumat' | 'PSMB' | 'Forum' | 'Kontak' | 'Halaman';
  description: string;
  keywords?: string;
  isExternal?: boolean;
}

// ── INDEX HALAMAN & KONTEN STATIK SELURUH WEBSITE ──
const STATIC_SEARCH_ITEMS: SearchItem[] = [
  // Beranda
  {
    id: 'page-home',
    title: 'Beranda Pondok Pesantren Al-Fatich Surabaya',
    url: '/',
    category: 'Halaman',
    description: 'Portal resmi PP. Al-Fatich Surabaya: pendidikan santri salafi berbasis Al-Qur\'an, kitab kuning, dan akhlaqul karimah.',
    keywords: 'beranda home awal profil pesantren salafi al fatich surabaya tambak osowilangun',
  },
  // Profil
  {
    id: 'profil-sejarah',
    title: 'Sejarah Singkat PP. Al-Fatich',
    url: '/profil/sejarah',
    category: 'Profil',
    description: 'Sejarah berdirinya Pondok Pesantren Al-Fatich pada tahun 1988 oleh Romo KH. Ali Taman Abdul Mu\'in di Tambak Osowilangun Surabaya.',
    keywords: 'sejarah pondok pendirian 1988 kh ali taman abdul muin latar belakang napak tilas',
  },
  {
    id: 'profil-pendiri',
    title: 'Biografi Pendiri - KH. Ali Taman Abdul Mu\'in',
    url: '/profil/pendiri',
    category: 'Profil',
    description: 'Biografi, karamah, dan keteladanan perjuangan KH. Ali Taman Abdul Mu\'in bersama Nyai Hj. Nah\'ah binti Mbah H. Sa\'id.',
    keywords: 'biografi pendiri romo kyai ali taman bu nyai nahah riwayat hidup pengasuh',
  },
  {
    id: 'profil-filosofi',
    title: 'Filosofi Lambang Pesantren',
    url: '/profil/filosofi',
    category: 'Profil',
    description: 'Makna lambang Al-Fatich: kubah masjid hijau, kitab suci Al-Qur\'an, bintang sembilan, menara ilmu, padi dan kapas kemakmuran.',
    keywords: 'filosofi lambang logo simbol makna bintang sembilan tali simpul kubah',
  },
  {
    id: 'profil-visi-misi',
    title: 'Visi & Misi PP. Al-Fatich',
    url: '/profil/visi-misi',
    category: 'Profil',
    description: 'Visi terwujudnya generasi Qur\'ani berwawasan luas dan berakhlak mulia serta misi pembinaan tafaqquh fid-din santri.',
    keywords: 'visi misi tujuan arah cita-cita mutu profil lulusan',
  },
  {
    id: 'profil-struktur',
    title: 'Struktur Organisasi & Masyayikh',
    url: '/profil/struktur',
    category: 'Profil',
    description: 'Bagan kepengurusan pesantren, Majelis Masyayikh, Dewan Pengasuh, Asatidz, dan jajaran pengurus harian santri.',
    keywords: 'struktur organisasi pengurus asatidz masyayikh kyai pembina dewan guru',
  },
  {
    id: 'profil-identitas',
    title: 'Identitas & Legalitas Pesantren',
    url: '/profil/identitas',
    category: 'Profil',
    description: 'Nomor Statistik Pesantren (NSPP), SK Kemenag, piagam izin operasional, kontak kedudukan, dan profil kelembagaan.',
    keywords: 'identitas legalitas izin operasional kemenag nspp npsn sertifikat akreditasi',
  },
  // Lembaga Pendidikan
  {
    id: 'lembaga-maq',
    title: 'Madrasah Al-Qur\'an (MQ) Al-Fatich',
    url: '/lembaga/maq',
    category: 'Lembaga',
    description: 'Unit pendidikan Al-Qur\'an dengan metode talaqqi bersanad, tahfidzul Qur\'an 30 juz, tartil mujawwad, fashohah, dan tajwid.',
    keywords: 'madrasah al-quran mq tahfidz hafalan qur an juz talaqqi sanad tartil',
  },
  {
    id: 'lembaga-md',
    title: 'Madrasah Diniyah (MADIN) Salafiyah',
    url: '/lembaga/md',
    category: 'Lembaga',
    description: 'Kajian kitab kuning berjenjang Ula, Wustho, Ulya mencakup Nahwu Shorof, Fiqih Syafi\'i, Tauhid Asy\'ariyah, dan Hadits.',
    keywords: 'madrasah diniyah madin salaf kitab kuning jurumiyah imrithi alfiyah fathul qorib safinah',
  },
  {
    id: 'lembaga-ra',
    title: 'Raudhatul Athfal (RA) Al-Fatich',
    url: '/lembaga/ra',
    category: 'Lembaga',
    description: 'Pendidikan anak usia dini berciri khas Islam dengan pembiasaan adab, hafalan juz amma, doa harian, dan motorik kreatif.',
    keywords: 'ra raudhatul athfal paud tk pendidikan anak usia dini islam usia dini',
  },
  {
    id: 'lembaga-mi',
    title: 'Madrasah Ibtidaiyah (MI) Al-Fatich',
    url: '/lembaga/mi',
    category: 'Lembaga',
    description: 'Jenjang pendidikan dasar 6 tahun kurikulum Kemenag dan kurikulum pesantren salaf dengan program pembiasaan ibadah.',
    keywords: 'mi madrasah ibtidaiyah sd sekolah dasar islam kemenag',
  },
  {
    id: 'lembaga-mts',
    title: 'Madrasah Tsanawiyah (MTs) Al-Fatich',
    url: '/lembaga/mts',
    category: 'Lembaga',
    description: 'Pendidikan menengah pertama formal terakreditasi dengan integrasi sains, teknologi, dan penguasaan bahasa Arab serta Inggris.',
    keywords: 'mts madrasah tsanawiyah smp smp islam sains bahasa arab bahasa inggris',
  },
  {
    id: 'lembaga-ma',
    title: 'Madrasah Aliyah (MA) Al-Fatich',
    url: '/lembaga/ma',
    category: 'Lembaga',
    description: 'Pendidikan tingkat menengah atas formal peminatan IPA, IPS, dan Keagamaan, siap studi lanjut perguruan tinggi dan khidmah umat.',
    keywords: 'ma madrasah aliyah sma slta aliyah keagamaan ipa ips beasiswa kuliah',
  },
  // Layanan Santri & PSMB
  {
    id: 'psmb-page',
    title: 'Penerimaan Santri Mandiri Baru (PSMB)',
    url: '/psmb',
    category: 'PSMB',
    description: 'Pendaftaran online santri baru tahun ajaran 2026/2027: alur pendaftaran, rincian biaya masuk, formulir pendaftaran, dan jadwal seleksi.',
    keywords: 'psmb pendaftaran santri baru daftar online formulir syarat biaya masuk penerimaan',
  },
  // Informasi & Media
  {
    id: 'informasi-agenda',
    title: 'Agenda & Acara Pesantren',
    url: '/informasi/agenda',
    category: 'Agenda',
    description: 'Kalender kegiatan pesantren: pengajian akbar, peringatan hari besar Islam (PHBI), Haul Masyayikh, imtihan santri, dan khataman.',
    keywords: 'agenda acara jadwal kegiatan haul phbi maulid imtihan khataman kalender',
  },
  {
    id: 'informasi-maklumat',
    title: 'Maklumat & Pengumuman Resmi',
    url: '/informasi/maklumat',
    category: 'Maklumat',
    description: 'Pemberitahuan resmi pengasuh dan sekretariat: edaran libur santri, aturan kunjungan wali, jadwal kepulangan, dan maklumat penting.',
    keywords: 'maklumat pengumuman surat edaran libur santri perpulangan wali santri aturan',
  },
  {
    id: 'informasi-galeri',
    title: 'Galeri Foto & Video Kegiatan',
    url: '/informasi/galeri',
    category: 'Informasi',
    description: 'Dokumentasi visual kegiatan santri, suasana pengajian kitab, peringatan hari santri, ekstrakurikuler, dan fasilitas pondok.',
    keywords: 'galeri foto dokumentasi video kegiatan album suasana pondok',
  },
  {
    id: 'informasi-tour',
    title: 'Virtual Tour 360° Kawasan Pesantren',
    url: '/informasi/tour',
    category: 'Informasi',
    description: 'Jelajahi peta dan kawasan pesantren 360 derajat secara interaktif: Masjid Jami\', Asrama Putra, Asrama Putri, dan Gedung Madrasah.',
    keywords: 'virtual tour 360 peta kawasan kampus asrama masjid kelas laboratorium',
  },
  // Artikel & Khazanah
  {
    id: 'artikel-index',
    title: 'Artikel & Khazanah Keislaman',
    url: '/artikel',
    category: 'Artikel',
    description: 'Kumpulan artikel fiqih, tafsir, tasawuf, sejarah Islam, opini asatidz, dan wawasan santri PP. Al-Fatich.',
    keywords: 'artikel berita wawasan opini kajian fiqih tasawuf keislaman risalah',
  },
  // Forum & Tanya Jawab
  {
    id: 'forum-bahtsu',
    title: 'Bahtsu Masail Fiqhiyyah',
    url: '/bahtsu-masail',
    category: 'Forum',
    description: 'Keputusan dan perumusan hasil Bahtsul Masail santri Al-Fatich membahas persoalan fiqih kontemporer berlandaskan ibarat kutubus salaf.',
    keywords: 'bahtsu masail bahtsul musyawarah fiqih hukum islam ibarat kutubus salaf fatwa',
  },
  {
    id: 'forum-tanya-jawab',
    title: 'Tanya Jawab Syariah Online',
    url: '/tanya-jawab',
    category: 'Forum',
    description: 'Layanan konsultasi syariah dan tanya jawab keagamaan online bersama dewan asatidz PP. Al-Fatich.',
    keywords: 'tanya jawab syariah konsultasi hukum islam tanya ustadz konsultasi fiqih',
  },
  // Kontak & Brosur
  {
    id: 'kontak-page',
    title: 'Hubungi Kami & Sekretariat Pesantren',
    url: '/kontak',
    category: 'Kontak',
    description: 'Halaman resmi kontak, lokasi peta interaktif Google Maps, nomor WhatsApp admin, telepon, email resmi, media sosial, dan rute akses ke PP. Al-Fatich Surabaya.',
    keywords: 'hubungi kami kontak alamat peta maps rute lokasi whatsapp telepon email sekretariat call center denah',
  },
  {
    id: 'ebrosur-psmb',
    title: 'E-Brosur & Pamflet Resmi Pesantren',
    url: '/uploads/pamflet-psmb.jpg',
    category: 'Kontak',
    description: 'Unduh atau lihat pamflet informasi penerimaan santri, rincian jenjang pendidikan, sarana prasarana, dan nomor kontak panitia.',
    keywords: 'ebrosur e-brosur pamflet brosur leaflet download unduh info biaya',
    isExternal: true,
  },
];

// ── KOMPONEN HIGHLIGHT KATA KUNCI KUNING (SEPERTI REFERENSI CRMAI) ──
function HighlightMatch({ text, query }: { text: string; query: string }) {
  if (!query || !query.trim()) return <span>{text}</span>;

  const cleanQuery = query.trim().toLowerCase();
  const escaped = cleanQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);

  return (
    <span>
      {parts.map((part, i) => {
        if (part.toLowerCase() === cleanQuery) {
          return (
            <mark
              key={i}
              className="bg-yellow-400 text-zinc-950 font-bold px-0.5 rounded-xs"
            >
              {part}
            </mark>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </span>
  );
}

// ── POTONG CUPLIKAN SNIPPET DI SEKITAR KATA KUNCI ──
function getExcerptSnippet(text: string, query: string, maxLen = 130): string {
  if (!text) return '';
  if (!query.trim()) {
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
  }

  const cleanQuery = query.trim().toLowerCase();
  const matchIdx = text.toLowerCase().indexOf(cleanQuery);
  if (matchIdx === -1) {
    return text.length > maxLen ? text.slice(0, maxLen) + '...' : text;
  }

  const start = Math.max(0, matchIdx - 32);
  const end = Math.min(text.length, matchIdx + cleanQuery.length + 80);
  let snippet = text.slice(start, end);
  if (start > 0) snippet = '...' + snippet;
  if (end < text.length) snippet = snippet + '...';
  return snippet;
}

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ isOpen, onClose }: GlobalSearchModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dynamicItems, setDynamicItems] = useState<SearchItem[]>([]);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Ambil data dinamis (artikel, agenda, maklumat) secara async di latar belakang
  useEffect(() => {
    let mounted = true;

    async function loadDynamicContent() {
      try {
        const [artikelRes, agendaRes, maklumatRes] = await Promise.allSettled([
          fetchArtikel({ limit: 40, published: true }),
          fetchAgenda(),
          fetchMaklumat(),
        ]);

        const fetched: SearchItem[] = [];

        if (artikelRes.status === 'fulfilled' && Array.isArray(artikelRes.value?.data)) {
          artikelRes.value.data.forEach((a) => {
            if (a.slug && a.judul) {
              fetched.push({
                id: `art-${a.id || a.slug}`,
                title: a.judul,
                url: `/artikel/${a.slug}`,
                category: 'Artikel',
                description: a.ringkasan || (a.konten ? a.konten.replace(/<[^>]*>?/gm, '').slice(0, 160) : 'Kajian & artikel PP. Al-Fatich'),
                keywords: `${a.kategori || ''} ${a.penulis || ''} ${a.tags || ''}`,
              });
            }
          });
        }

        if (agendaRes.status === 'fulfilled' && Array.isArray(agendaRes.value)) {
          agendaRes.value.forEach((ag) => {
            if (ag.judul) {
              fetched.push({
                id: `agd-${ag.id}`,
                title: ag.judul,
                url: '/informasi/agenda',
                category: 'Agenda',
                description: ag.deskripsi || (ag.lokasi ? `Lokasi: ${ag.lokasi}` : 'Jadwal agenda kegiatan pesantren'),
                keywords: `${ag.kategori || ''} ${ag.lokasi || ''} agenda jadwal acara`,
              });
            }
          });
        }

        if (maklumatRes.status === 'fulfilled' && Array.isArray(maklumatRes.value)) {
          maklumatRes.value.forEach((m) => {
            if (m.judul) {
              fetched.push({
                id: `mak-${m.id}`,
                title: m.judul,
                url: '/informasi/maklumat',
                category: 'Maklumat',
                description: m.konten ? m.konten.replace(/<[^>]*>?/gm, '').slice(0, 160) : 'Maklumat pengumuman resmi',
                keywords: `${m.kategori || ''} maklumat pengumuman edaran`,
              });
            }
          });
        }

        if (mounted && fetched.length > 0) {
          setDynamicItems(fetched);
        }
      } catch {
        // Fallback tetap mengandalkan STATIC_SEARCH_ITEMS
      }
    }

    loadDynamicContent();
    return () => {
      mounted = false;
    };
  }, []);

  // Gabungkan seluruh item statik dan dinamis
  const allItems = useMemo(() => {
    return [...STATIC_SEARCH_ITEMS, ...dynamicItems];
  }, [dynamicItems]);

  // Filter & scoring hasil pencarian
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const tokens = q.split(/\s+/).filter(Boolean);

    const scored = allItems
      .map((item) => {
        const titleLower = item.title.toLowerCase();
        const descLower = item.description.toLowerCase();
        const keyLower = (item.keywords || '').toLowerCase();
        const catLower = item.category.toLowerCase();

        let score = 0;
        let matched = true;

        for (const token of tokens) {
          const inTitle = titleLower.indexOf(token);
          const inDesc = descLower.indexOf(token);
          const inKey = keyLower.indexOf(token);
          const inCat = catLower.indexOf(token);

          if (inTitle === -1 && inDesc === -1 && inKey === -1 && inCat === -1) {
            matched = false;
            break;
          }

          if (inTitle === 0) score += 100;
          else if (inTitle > 0) score += 60;

          if (inCat !== -1) score += 40;
          if (inKey !== -1) score += 30;
          if (inDesc !== -1) score += 20;
        }

        return { item, score, matched };
      })
      .filter((res) => res.matched)
      .sort((a, b) => b.score - a.score)
      .map((res) => res.item);

    return scored;
  }, [allItems, query]);

  // Reset selected index saat query berubah
  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Auto focus input saat modal terbuka
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
    } else {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Global shortcut Ctrl+K / Cmd+K & Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (searchResults.length > 0) {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev + 1) % searchResults.length);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setSelectedIndex((prev) => (prev - 1 + searchResults.length) % searchResults.length);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const target = searchResults[selectedIndex];
          if (target) {
            handleSelect(target);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, searchResults, selectedIndex, onClose]);

  // Scroll item aktif ke viewport
  useEffect(() => {
    if (resultsRef.current) {
      const activeEl = resultsRef.current.querySelector<HTMLElement>(`[data-search-idx="${selectedIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  const handleSelect = (item: SearchItem) => {
    onClose();
    if (item.isExternal || item.url.startsWith('http')) {
      window.open(item.url, '_blank', 'noopener,noreferrer');
    } else {
      router.push(item.url);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-16 sm:pt-24 px-3 sm:px-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={onClose}
    >
      {/* ── MODAL BOX (ADAPTASI PERSIS DARI REFERENSI CRMAI) ── */}
      <div
        className="w-full max-w-2xl bg-[#18181b] border border-zinc-700/80 rounded-2xl shadow-2xl shadow-black/90 overflow-hidden flex flex-col max-h-[82vh] transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── HEADER INPUT ── */}
        <div className="flex items-center px-4 py-3.5 border-b border-zinc-800 bg-[#18181b] shrink-0">
          <Search size={18} className="text-zinc-400 shrink-0 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari seluruh website Al-Fatich (Profil, Lembaga, Agenda, Artikel, PSMB...)"
            className="w-full bg-transparent text-zinc-100 placeholder-zinc-500 text-sm sm:text-base outline-none tracking-normal"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-zinc-500 hover:text-zinc-300 mr-2 transition-colors"
              aria-label="Bersihkan pencarian"
            >
              <X size={15} />
            </button>
          )}
          <kbd
            onClick={onClose}
            className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 border border-zinc-700 cursor-pointer select-none transition-colors"
            title="Tutup (Esc)"
          >
            ESC
          </kbd>
        </div>

        {/* ── CONTENT AREA (HASIL PENCARIAN & CUPLIKAN HIGHLIGHT) ── */}
        <div
          ref={resultsRef}
          className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-1.5 scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-transparent"
        >
          {/* Keadaan 1: Ada Kata Kunci & Ada Hasil */}
          {query.trim() && searchResults.length > 0 && (
            <>
              <div className="px-3 py-1.5 text-[11px] font-semibold text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                <span>Hasil Pencarian</span>
                <span className="text-emerald-400 font-normal lowercase">{searchResults.length} ditemukan</span>
              </div>

              {searchResults.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const snippet = getExcerptSnippet(item.description, query);

                return (
                  <div
                    key={item.id}
                    data-search-idx={idx}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={cn(
                      'w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer group flex flex-col gap-1 border',
                      isSelected
                        ? 'bg-zinc-800/95 border-emerald-500/40 shadow-sm'
                        : 'bg-transparent hover:bg-zinc-850 border-transparent text-zinc-300'
                    )}
                  >
                    {/* Baris Judul & Badge Kategori */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm sm:text-[15px] text-zinc-100 group-hover:text-white leading-snug">
                        <HighlightMatch text={item.title} query={query} />
                      </span>
                      <span
                        className={cn(
                          'text-[10px] font-bold px-2 py-0.5 rounded-md shrink-0 uppercase tracking-wide border',
                          item.category === 'Lembaga'
                            ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                            : item.category === 'Artikel'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : item.category === 'Agenda'
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                            : item.category === 'PSMB'
                            ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                            : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                        )}
                      >
                        {item.category}
                      </span>
                    </div>

                    {/* Cuplikan Deskripsi dengan Kata Kunci Disorot Kuning */}
                    <p className="text-xs text-zinc-400 group-hover:text-zinc-300 leading-relaxed">
                      <HighlightMatch text={snippet} query={query} />
                    </p>

                    {/* Petunjuk URL / Breadcrumb */}
                    <div className="flex items-center gap-1.5 text-[10px] text-zinc-500 mt-0.5 font-mono">
                      <span>{item.url}</span>
                      {item.isExternal && <ExternalLink size={10} className="text-zinc-500" />}
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {/* Keadaan 2: Ada Kata Kunci tetapi Tidak Ada Hasil */}
          {query.trim() && searchResults.length === 0 && (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-zinc-800/80 text-zinc-500 flex items-center justify-center mx-auto mb-3">
                <Search size={22} />
              </div>
              <p className="text-zinc-200 font-semibold text-sm mb-1">
                Tidak ada hasil untuk &ldquo;<span className="text-yellow-400">{query}</span>&rdquo;
              </p>
              <p className="text-zinc-400 text-xs max-w-md mx-auto">
                Coba gunakan kata kunci umum lainnya seperti: <span className="text-emerald-400">sejarah</span>,{' '}
                <span className="text-emerald-400">tahfidz</span>, <span className="text-emerald-400">psmb</span>,{' '}
                <span className="text-emerald-400">madin</span>, atau <span className="text-emerald-400">agenda</span>.
              </p>
            </div>
          )}

          {/* Keadaan 3: Belum Mengetik Query (Tampilkan Panduan Cepat & Navigasi Populer) */}
          {!query.trim() && (
            <div className="p-2 space-y-4">
              <div>
                <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider px-2 mb-2">
                  Navigasi &amp; Halaman Populer
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {[
                    { label: 'Pendaftaran Santri (PSMB)', href: '/psmb', icon: GraduationCap, cat: 'PSMB' },
                    { label: 'Sejarah Singkat Pesantren', href: '/profil/sejarah', icon: Compass, cat: 'Profil' },
                    { label: 'Madrasah Al-Qur\'an (MQ)', href: '/lembaga/maq', icon: BookOpen, cat: 'Lembaga' },
                    { label: 'Madrasah Diniyah (MADIN)', href: '/lembaga/md', icon: Building2, cat: 'Lembaga' },
                    { label: 'Agenda & Acara Pesantren', href: '/informasi/agenda', icon: Calendar, cat: 'Agenda' },
                    { label: 'Maklumat & Pengumuman', href: '/informasi/maklumat', icon: Bell, cat: 'Maklumat' },
                    { label: 'Bahtsu Masail Fiqhiyyah', href: '/bahtsu-masail', icon: MessageSquare, cat: 'Forum' },
                    { label: 'Hubungi Kami & Lokasi', href: '/kontak', icon: PhoneCall, cat: 'Kontak' },
                  ].map((quick) => {
                    const Icon = quick.icon;
                    return (
                      <button
                        key={quick.href}
                        onClick={() => {
                          onClose();
                          router.push(quick.href);
                        }}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-zinc-800/40 hover:bg-zinc-800 border border-zinc-700/50 hover:border-emerald-500/40 text-left transition-all group"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-zinc-800 group-hover:bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 transition-colors">
                            <Icon size={14} />
                          </div>
                          <div>
                            <span className="text-xs font-medium text-zinc-200 group-hover:text-white block">
                              {quick.label}
                            </span>
                            <span className="text-[10px] text-zinc-500">{quick.cat}</span>
                          </div>
                        </div>
                        <ArrowRight size={13} className="text-zinc-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-zinc-850/60 border border-zinc-800 text-[11px] text-zinc-400 leading-relaxed">
                💡 <span className="font-semibold text-zinc-300">Pencarian Universal:</span> Anda dapat mencari judul halaman profil, kurikulum lembaga, pengumuman maklumat, jadwal agenda kegiatan, hingga artikel khazanah santri di seluruh website Al-Fatich.
              </div>
            </div>
          )}
        </div>

        {/* ── FOOTER DENGAN PETUNJUK KEYBOARD ── */}
        <div className="px-4 py-2.5 border-t border-zinc-800/80 bg-zinc-900/80 text-[11px] text-zinc-400 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 font-mono text-[10px] text-zinc-300">↑↓</kbd>
              <span>navigasi</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 font-mono text-[10px] text-zinc-300">↵</kbd>
              <span>buka</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-zinc-800 rounded border border-zinc-700 font-mono text-[10px] text-zinc-300">esc</kbd>
              <span>tutup</span>
            </span>
          </div>
          <span className="text-[10px] text-zinc-400 font-mono hidden sm:inline">
            PP. Al-Fatich Search
          </span>
        </div>
      </div>
    </div>
  );
}

