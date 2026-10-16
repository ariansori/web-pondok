import { Award, BookOpen, Layers, School, Star, type LucideIcon } from 'lucide-react';

/**
 * Tampilan kartu per lembaga, dikunci berdasarkan singkatan.
 *
 * Singkatan adalah kunci stabil di database (dipakai juga di URL
 * /lembaga/<singkatan>), jadi urutan data dari API tidak memengaruhi warna/icon.
 */
export type LembagaTheme = {
  icon: LucideIcon;
  color: string;
  bg: string;
  /** Kata singkat untuk badge kategori. */
  kategoriLabel: string;
};

const THEMES: Record<string, LembagaTheme> = {
  maq: { icon: BookOpen, color: '#169645', bg: '#F0FFF4', kategoriLabel: 'Dloruriyat' },
  md: { icon: BookOpen, color: '#0D5C2B', bg: '#E8F5E9', kategoriLabel: 'Dloruriyat' },
  ra: { icon: Star, color: '#D4970E', bg: '#FFFBEB', kategoriLabel: 'Hajiyat' },
  mi: { icon: School, color: '#169645', bg: '#F0FFF4', kategoriLabel: 'Hajiyat' },
  mts: { icon: Layers, color: '#0D5C2B', bg: '#E8F5E9', kategoriLabel: 'Hajiyat' },
  ma: { icon: Award, color: '#D4970E', bg: '#FFFBEB', kategoriLabel: 'Hajiyat' },
};

const FALLBACK: LembagaTheme = {
  icon: BookOpen,
  color: '#169645',
  bg: '#F0FFF4',
  kategoriLabel: 'Hajiyat',
};

/** Ambil tema berdasarkan singkatan; fallback ke hijau default bila tidak dikenal. */
export function getLembagaTheme(singkatan?: string | null): LembagaTheme {
  const key = (singkatan ?? '').trim().toLowerCase();
  return THEMES[key] ?? FALLBACK;
}

/**
 * Singkatan dipakai sebagai segmen URL. Data lama bisa kosong, jadi
 * diturunkan dari nama (mis. "Madrasah Aliyah" -> "MA").
 */
export function toSlug(nama: string, singkatan?: string | null): string {
  const s = (singkatan ?? '').trim();
  if (s) return s.toLowerCase();
  return nama
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .join('')
    .toLowerCase();
}
