import {
  Award,
  BookOpen,
  Building2,
  Calendar,
  Globe,
  GraduationCap,
  Heart,
  Landmark,
  Library,
  MapPin,
  School,
  Sparkles,
  Star,
  Trophy,
  UserCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';

/**
 * Nama icon yang tersedia untuk kartu statistik.
 *
 * Nilai yang tersimpan di kolom `stats.icon` adalah nama kunci di sini
 * (mis. 'GraduationCap'), sehingga admin hanya memilih dari daftar yang
 * pasti bisa dirender — bukan mengetik nama icon bebas.
 */
export const STAT_ICONS: Record<string, LucideIcon> = {
  Users,
  GraduationCap,
  Building2,
  Calendar,
  School,
  BookOpen,
  Trophy,
  Heart,
  Award,
  Star,
  MapPin,
  Globe,
  Landmark,
  Library,
  UserCheck,
  Sparkles,
};

export const STAT_ICON_NAMES = Object.keys(STAT_ICONS);

export const DEFAULT_STAT_ICON = 'Users';

/**
 * Alias untuk nilai icon lama (kebab-case, mis. 'graduation-cap') dan sebutan
 * umum lain. Data hasil impor/seed versi lama tetap tampil benar tanpa migrasi.
 */
const LEGACY_ICON_ALIASES: Record<string, string> = {
  users: 'Users',
  'graduation-cap': 'GraduationCap',
  graduationcap: 'GraduationCap',
  building: 'Building2',
  building2: 'Building2',
  'building-2': 'Building2',
  calendar: 'Calendar',
  school: 'School',
  book: 'BookOpen',
  'book-open': 'BookOpen',
  bookopen: 'BookOpen',
  trophy: 'Trophy',
  heart: 'Heart',
  award: 'Award',
  star: 'Star',
  'map-pin': 'MapPin',
  mappin: 'MapPin',
  globe: 'Globe',
  landmark: 'Landmark',
  library: 'Library',
  'user-check': 'UserCheck',
  usercheck: 'UserCheck',
  sparkles: 'Sparkles',
};

/** Icon untuk sebuah nama; jatuh ke ikon default bila nama tidak dikenal. */
export function getStatIcon(name?: string | null): LucideIcon {
  return STAT_ICONS[normalizeStatIcon(name)];
}

/**
 * Nama icon kanonik (salah satu kunci STAT_ICONS). Nilai lama/typo dipetakan ke
 * padanan terdekat, sisanya ke icon default — supaya <select> di panel admin
 * selalu punya opsi yang cocok.
 */
export function normalizeStatIcon(name?: string | null): string {
  if (!name) return DEFAULT_STAT_ICON;

  if (STAT_ICONS[name]) return name;

  const alias = LEGACY_ICON_ALIASES[name.toLowerCase()];
  return alias && STAT_ICONS[alias] ? alias : DEFAULT_STAT_ICON;
}
