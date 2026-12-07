import axios from 'axios';
import { getStoredAuth, clearStoredAuth } from './auth';

// Production wajib mengisi NEXT_PUBLIC_API_URL. Fallback hanya untuk development lokal.
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:5500/api');

if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_API_URL) {
  console.error('NEXT_PUBLIC_API_URL belum diset');
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Lampirkan JWT otomatis untuk request yang butuh autentikasi
api.interceptors.request.use((config) => {
  const auth = getStoredAuth();
  if (auth?.token) {
    config.headers.Authorization = `Bearer ${auth.token}`;
  }
  return config;
});

// Bersihkan sesi lokal bila server menolak token (401) saat berada di halaman /admin
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      typeof window !== 'undefined' &&
      axios.isAxiosError(error) &&
      error.response?.status === 401
    ) {
      const path = window.location.pathname;
      if (path.startsWith('/admin') && path !== '/admin/login') {
        clearStoredAuth();
        window.location.replace('/admin/login');
      }
    }
    return Promise.reject(error);
  },
);

/** Ambil pesan error dari response backend, atau fallback bila tidak ada. */
export const getErrorMessage = (err: unknown, fallback = 'Terjadi kesalahan'): string =>
  axios.isAxiosError(err) ? (err.response?.data?.message as string | undefined) ?? fallback : fallback;

/**
 * Resolusi URL media/gambar secara aman:
 * - Hanya mengizinkan http(s):// dan path relatif lokal (/uploads/, /images/, atau path file root seperti /lambang-alfatich.png).
 * - Menolak javascript:, data:, vbscript:, dan protocol-relative (//evil.com).
 */
export function getMediaUrl(url?: string | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('//')) return '';
  if (trimmed.startsWith('/uploads/')) {
    const backendOrigin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5500/api').replace(/\/api\/?$/, '');
    return `${backendOrigin}${trimmed}`;
  }
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

/** Validasi URL tautan eksternal (hanya http/https; menolak javascript:, data:, //). */
export function getSafeExternalUrl(url?: string | null, fallback = '#'): string {
  if (!url) return fallback;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('//')) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

/** Validasi URL Google Maps Embed agar iframe hanya memuat origin Google Maps resmi. */
export function getSafeGoogleMapsEmbedUrl(url?: string | null, fallback = ''): string {
  const candidate = (url || fallback || '').trim();
  if (!candidate) return '';
  try {
    const parsed = new URL(candidate);
    const allowedHosts = new Set(['www.google.com', 'maps.google.com', 'google.com']);
    if (
      parsed.protocol === 'https:' &&
      allowedHosts.has(parsed.hostname.toLowerCase()) &&
      parsed.pathname.startsWith('/maps')
    ) {
      return parsed.toString();
    }
  } catch {
    // fallback below
  }
  return fallback && fallback !== candidate ? getSafeGoogleMapsEmbedUrl(fallback) : '';
}

// ── Types ──

/** Bentuk response sukses dari backend: { success, message?, data } */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data: T;
}

/** Objek JSON bebas, untuk endpoint yang strukturnya belum dipetakan. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DynamicRecord = Record<string, any>;

export interface PaginationMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface AgendaItem {
  id: number;
  judul: string;
  deskripsi?: string;
  tanggal_mulai: string;
  tanggal_selesai?: string | null;
  lokasi?: string | null;
  kategori?: string | null;
  status: 'upcoming' | 'ongoing' | 'done';
  gambar_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface MaklumatItem {
  id: number;
  judul: string;
  konten: string;
  kategori: 'pengumuman' | 'maklumat' | 'berita';
  penting: boolean | number;
  file_url?: string | null;
  published_at?: string;
  created_at?: string;
  updated_at?: string;
}

/** Format jam publish WIB, misal '14:30 WIB' */
export function formatTimeWIB(dateStr?: string | null): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '';
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes} WIB`;
  } catch {
    return '';
  }
}

export interface PenulisItem {
  id: number;
  nama: string;
  peran?: string;
  bio?: string;
  foto_url?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ArtikelItem {
  id: number;
  judul: string;
  slug: string;
  konten: string;
  ringkasan: string;
  penulis: string;
  penulis_id?: number | null;
  penulis_nama?: string;
  penulis_peran?: string;
  penulis_bio?: string;
  penulis_foto?: string;
  kategori: string;
  tags?: string;
  thumbnail?: string;
  published: boolean | number;
  published_at?: string;
  view_count?: number;
  created_at?: string;
  updated_at?: string;
}

export interface GaleriItem {
  id: number;
  judul: string;
  deskripsi?: string;
  tipe: 'foto' | 'video';
  url: string;
  thumbnail?: string;
  kategori: string;
  tanggal?: string;
  created_at?: string;
}

export type ForumQAStatus = 'pending' | 'answered' | 'closed';

/** Bentuk lengkap (admin). */
export interface ForumQAItem {
  id: number;
  penanya: string;
  email?: string | null;
  pertanyaan: string;
  jawaban?: string | null;
  dijawab_oleh?: string | null;
  dijawab_at?: string | null;
  status: ForumQAStatus;
  verified: boolean | number;
  created_at?: string;
  updated_at?: string;
}

/** Bentuk publik: tanpa email. */
export type ForumQAPublicItem = Omit<ForumQAItem, 'email' | 'updated_at'>;

export interface BahtsuItem {
  id: number;
  judul: string;
  kategori: string;
  tahun: number;
  deskripsi: string;
  file_url?: string | null;
  download_count?: number;
  created_at?: string;
}

/** Input form: boleh mengirim deskripsi langsung atau field terstruktur. */
export interface BahtsuInput
  extends Partial<Pick<BahtsuItem, 'judul' | 'kategori' | 'tahun' | 'deskripsi' | 'file_url'>> {
  tashawwur?: string;
  hukum?: string;
  dalil?: string;
  referensi?: string;
}

export interface PSMBItem {
  id: number;
  nama_lengkap: string;
  nama_santri?: string;
  tempat_lahir?: string;
  tanggal_lahir?: string;
  jenis_kelamin: 'L' | 'P';
  asal_sekolah?: string;
  jenjang: 'RA' | 'MI' | 'MTs' | 'MA';
  nama_ayah?: string;
  nama_ibu?: string;
  nama_wali?: string;
  no_hp: string;
  no_hp_wali?: string;
  alamat?: string;
  catatan?: string;
  program_tambahan?: string;
  status: 'pending' | 'diterima' | 'ditolak';
  created_at?: string;
  updated_at?: string;
}

/** Data pendaftaran dari form publik (status diatur server). */
export type PSMBInput = Partial<Omit<PSMBItem, 'id' | 'status' | 'created_at' | 'updated_at'>>;

export interface LembagaItem {
  id: number | string;
  nama: string;
  singkatan?: string;
  kategori: 'dloruriyat' | 'hajiyat';
  deskripsi?: string;
  kurikulum?: string | string[];
  /** Daftar kegiatan, satu per baris (dipisah newline) di database. */
  kegiatan?: string | string[] | null;
  /** URL gambar galeri, satu per baris (dipisah newline) di database. */
  galeri?: string | string[] | null;
  /** Poin informasi pendaftaran, satu per baris (dipisah newline) di database. */
  info_pendaftaran?: string | string[] | null;
  icon?: string;
  sort_order?: number;
  aktif?: boolean | number;
}

export interface PendiriItem {
  id: number;
  nama: string;
  gelar?: string | null;
  jabatan?: string | null;
  periode?: string | null;
  tempat_tanggal_lahir?: string | null;
  foto_url?: string | null;
  bio_singkat?: string | null;
  riwayat_pendidikan?: string | null;
  perjuangan?: string | null;
  visi_misi?: string | null;
  kutipan?: string | null;
  sort_order?: number;
  aktif?: boolean | number;
  created_at?: string;
  updated_at?: string;
}

/**
 * Memecah field teks multi-baris dari database menjadi array.
 * Menerima juga array (bila backend mengembalikan JSON) dan string dipisah koma.
 */
export function toLines(value?: string | string[] | null): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value : String(value).split('\n');
  return raw
    .flatMap((s) => String(s).split(','))
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface UserItem {
  id: number;
  email: string;
  nama: string;
  role: 'superadmin' | 'admin' | 'admin_psmb';
  email_verified?: boolean | number;
  two_factor_enabled?: boolean | number;
  aktif?: boolean | number;
  created_at?: string;
  updated_at?: string;
}

export interface UserInput {
  email?: string;
  nama?: string;
  role?: 'superadmin' | 'admin' | 'admin_psmb';
  password?: string;
  aktif?: boolean | number;
}

export interface AdminStats {
  totalPSMB: number;
  pendingPSMB: number;
  totalArtikel: number;
  totalAgenda: number;
  totalMaklumat: number;
  totalQA: number;
  pendingQA: number;
  totalBahtsu: number;
  totalGaleri: number;
}

export interface StatItem {
  id: number;
  label: string;
  label_en?: string | null;
  value: number;
  /** Akhiran yang ditampilkan setelah angka, mis. '+' atau ''. */
  suffix?: string | null;
  /** Nama icon lucide-react; lihat lib/statIcons.ts. */
  icon?: string | null;
  sort_order?: number;
  updated_at?: string;
}

/** Input form statistik: dipakai untuk tambah (POST) maupun ubah (PUT). */
export interface StatInput {
  id?: number;
  label: string;
  value: number;
  suffix?: string;
  icon?: string;
  sort_order?: number;
}

// ── Auth APIs ──

export async function loginAdmin(data: { email: string; password: string }) {
  const res = await api.post('/auth/login', data);
  return res.data;
}

export async function verifyOtpAdmin(data: { email: string; otp: string; otpChallengeToken?: string }) {
  const res = await api.post('/auth/verify-otp', data);
  return res.data;
}

export async function resendOtpAdmin(data: { email: string; otpChallengeToken?: string }) {
  const res = await api.post('/auth/resend-otp', data);
  return res.data;
}

export async function logoutAdmin() {
  const res = await api.post('/auth/logout');
  return res.data;
}

export async function getMe() {
  const res = await api.get('/auth/me');
  return res.data;
}

// ── Agenda APIs ──

export async function fetchAgenda(params?: { status?: string; limit?: number; kategori?: string }): Promise<AgendaItem[]> {
  const res = await api.get('/agenda', { params });
  return res.data?.data || [];
}

export async function fetchAgendaById(id: number | string): Promise<AgendaItem> {
  const res = await api.get(`/agenda/${id}`);
  return res.data?.data;
}

export async function createAgenda(data: Partial<AgendaItem>) {
  const res = await api.post('/agenda', data);
  return res.data;
}

export async function updateAgenda(id: number | string, data: Partial<AgendaItem>) {
  const res = await api.put(`/agenda/${id}`, data);
  return res.data;
}

export async function deleteAgenda(id: number | string) {
  const res = await api.delete(`/agenda/${id}`);
  return res.data;
}

// ── Maklumat APIs ──

export async function fetchMaklumat(params?: { kategori?: string; limit?: number }): Promise<MaklumatItem[]> {
  const res = await api.get('/maklumat', { params });
  return res.data?.data || [];
}

export async function fetchMaklumatById(id: number | string): Promise<MaklumatItem> {
  const res = await api.get(`/maklumat/${id}`);
  return res.data?.data;
}

export async function createMaklumat(data: Partial<MaklumatItem>) {
  const res = await api.post('/maklumat', data);
  return res.data;
}

export async function updateMaklumat(id: number | string, data: Partial<MaklumatItem>) {
  const res = await api.put(`/maklumat/${id}`, data);
  return res.data;
}

export async function deleteMaklumat(id: number | string) {
  const res = await api.delete(`/maklumat/${id}`);
  return res.data;
}

// ── Artikel APIs ──

export async function fetchArtikel(params?: {
  kategori?: string;
  limit?: number;
  page?: number;
  published?: string | boolean;
  admin?: boolean;
}): Promise<{ data: ArtikelItem[]; meta?: PaginationMeta }> {
  const res = await api.get('/artikel', { params });
  return { data: res.data?.data ?? [], meta: res.data?.meta };
}

export async function fetchArtikelBySlug(slug: string): Promise<ArtikelItem> {
  const res = await api.get(`/artikel/${slug}`);
  return res.data?.data;
}

export async function createArtikel(data: Partial<ArtikelItem>) {
  const res = await api.post('/artikel', data);
  return res.data;
}

export async function updateArtikel(id: number | string, data: Partial<ArtikelItem>) {
  const res = await api.put(`/artikel/${id}`, data);
  return res.data;
}

export async function deleteArtikel(id: number | string) {
  const res = await api.delete(`/artikel/${id}`);
  return res.data;
}

// ── Penulis APIs ──

export async function fetchPenulis(): Promise<PenulisItem[]> {
  const res = await api.get('/penulis');
  return res.data?.data || [];
}

export async function createPenulis(data: Partial<PenulisItem>): Promise<PenulisItem> {
  const res = await api.post('/penulis', data);
  return res.data?.data;
}

// ── Galeri APIs ──

export async function fetchGaleri(params?: { tipe?: string; kategori?: string; limit?: number }): Promise<GaleriItem[]> {
  const res = await api.get('/galeri', { params });
  return res.data?.data || [];
}

export async function fetchGaleriById(id: number | string): Promise<GaleriItem> {
  const res = await api.get(`/galeri/${id}`);
  return res.data?.data;
}

export async function createGaleri(data: Partial<GaleriItem>) {
  const res = await api.post('/galeri', data);
  return res.data;
}

export async function updateGaleri(id: number | string, data: Partial<GaleriItem>) {
  const res = await api.put(`/galeri/${id}`, data);
  return res.data;
}

export async function deleteGaleri(id: number | string) {
  const res = await api.delete(`/galeri/${id}`);
  return res.data;
}

// ── Forum QA ──

/** Publik: hanya pertanyaan yang sudah dijawab, tanpa email. */
export async function fetchForumQA(params?: { limit?: number; page?: number }): Promise<ForumQAPublicItem[]> {
  const res = await api.get('/forum/qa', { params });
  return res.data?.data || [];
}

/** Admin: semua pertanyaan, termasuk email. */
export async function fetchForumQAAdmin(params?: {
  status?: ForumQAStatus;
  limit?: number;
  page?: number;
}): Promise<ForumQAItem[]> {
  const res = await api.get('/forum/qa/admin', { params });
  return res.data?.data || [];
}

export async function submitQA(data: { penanya: string; email?: string; pertanyaan: string }) {
  const res = await api.post('/forum/qa', data);
  return res.data;
}

export async function answerQA(
  id: number | string,
  data: { jawaban: string; dijawab_oleh?: string; status?: 'answered' | 'closed'; verified?: boolean },
) {
  const res = await api.put(`/forum/qa/${id}`, data);
  return res.data;
}

export async function deleteQA(id: number | string) {
  const res = await api.delete(`/forum/qa/${id}`);
  return res.data;
}

// ── Bahtsu Masail ──

export async function fetchBahtsu(params?: {
  kategori?: string;
  tahun?: number | string;
  search?: string;
  limit?: number;
}): Promise<BahtsuItem[]> {
  const res = await api.get('/forum/bahtsu', { params });
  return res.data?.data || [];
}

export async function createBahtsu(data: BahtsuInput) {
  const res = await api.post('/forum/bahtsu', data);
  return res.data;
}

export async function updateBahtsu(id: number | string, data: BahtsuInput) {
  const res = await api.put(`/forum/bahtsu/${id}`, data);
  return res.data;
}

export async function deleteBahtsu(id: number | string) {
  const res = await api.delete(`/forum/bahtsu/${id}`);
  return res.data;
}

export async function downloadBahtsu(id: number | string) {
  const res = await api.post(`/forum/bahtsu/${id}/download`);
  return res.data;
}

// ── PSMB APIs ──

export async function submitPSMB(data: PSMBInput) {
  const res = await api.post('/psmb', data);
  return res.data;
}

export async function fetchPSMBList(): Promise<PSMBItem[]> {
  const res = await api.get('/psmb');
  return res.data?.data || [];
}

export async function updatePSMBStatus(id: number | string, status: PSMBItem['status']) {
  const res = await api.put(`/psmb/${id}/status`, { status });
  return res.data;
}

export async function deletePSMB(id: number | string) {
  const res = await api.delete(`/psmb/${id}`);
  return res.data;
}

// ── Profil & Stats APIs ──
// Struktur data profil/sejarah/filosofi/stats belum dipetakan, jadi memakai DynamicRecord.
// Ganti dengan interface spesifik begitu field-nya dipastikan.

export async function fetchProfil(): Promise<DynamicRecord> {
  const res = await api.get('/profil');
  return res.data?.data || {};
}

export async function updateProfil(data: DynamicRecord) {
  const res = await api.put('/profil', data);
  return res.data;
}

export interface FilosofiItem {
  id: number;
  simbol: string;
  makna: string;
  icon?: string | null;
  gambar?: string | null;
  sort_order?: number;
}

export async function fetchFilosofi(): Promise<FilosofiItem[]> {
  const res = await api.get('/profil/filosofi');
  return res.data?.data || [];
}

export async function createFilosofi(data: Partial<FilosofiItem>) {
  const res = await api.post('/profil/filosofi', data);
  return res.data;
}

export async function updateFilosofi(id: number | string, data: Partial<FilosofiItem>) {
  const res = await api.put(`/profil/filosofi/${id}`, data);
  return res.data;
}

export async function deleteFilosofi(id: number | string) {
  const res = await api.delete(`/profil/filosofi/${id}`);
  return res.data;
}

export async function fetchStats(): Promise<StatItem[]> {
  const res = await api.get('/stats');
  return res.data?.data || [];
}

/** Tambah satu kartu statistik (admin). */
export async function createStat(data: StatInput) {
  const res = await api.post('/stats', data);
  return res.data;
}

/** Ubah satu kartu statistik (admin). */
export async function updateStat(id: number | string, data: Partial<StatInput>) {
  const res = await api.put(`/stats/${id}`, data);
  return res.data;
}

/** Hapus satu kartu statistik (admin). */
export async function deleteStat(id: number | string) {
  const res = await api.delete(`/stats/${id}`);
  return res.data;
}

/** Simpan banyak kartu sekaligus; item tanpa id akan dibuat baru (admin). */
export async function updateStats(data: StatInput[]) {
  const res = await api.put('/stats', data);
  return res.data;
}

export async function fetchAdminStats(): Promise<AdminStats> {
  const res = await api.get('/admin/stats');
  return res.data?.data;
}

// ── Lembaga APIs ──

export async function fetchLembaga(params?: { kategori?: string; admin?: boolean }): Promise<LembagaItem[]> {
  const res = await api.get('/lembaga', { params: { ...params, admin: params?.admin ? 'true' : undefined } });
  return res.data?.data || [];
}

export async function fetchLembagaById(id: number | string): Promise<LembagaItem> {
  const res = await api.get(`/lembaga/${id}`);
  return res.data?.data;
}

/** Detail satu lembaga lewat singkatan (mis. 'maq') — dipakai halaman /lembaga/<singkatan>. */
export async function fetchLembagaBySlug(slug: string): Promise<LembagaItem> {
  const res = await api.get(`/lembaga/${encodeURIComponent(slug)}`);
  return res.data?.data;
}

export async function createLembaga(data: Partial<LembagaItem>) {
  const res = await api.post('/lembaga', data);
  return res.data;
}

export async function updateLembaga(id: number | string, data: Partial<LembagaItem>) {
  const res = await api.put(`/lembaga/${id}`, data);
  return res.data;
}

export async function deleteLembaga(id: number | string) {
  const res = await api.delete(`/lembaga/${id}`);
  return res.data;
}

// ── Upload API ──
export async function uploadMedia(file: File): Promise<{ url: string; filename: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await api.post('/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return res.data?.data;
}

// ── Sejarah APIs ──

export interface SejarahItem {
  id: number;
  tahun: number;
  judul: string;
  deskripsi?: string;
  sort_order?: number;
  foto_url?: string;
}

export async function fetchSejarah(): Promise<SejarahItem[]> {
  const res = await api.get('/profil/sejarah');
  return res.data?.data || [];
}

export async function createSejarah(data: Partial<SejarahItem>) {
  const res = await api.post('/profil/sejarah', data);
  return res.data;
}

export async function updateSejarah(id: number | string, data: Partial<SejarahItem>) {
  const res = await api.put(`/profil/sejarah/${id}`, data);
  return res.data;
}

export async function deleteSejarah(id: number | string) {
  const res = await api.delete(`/profil/sejarah/${id}`);
  return res.data;
}

// ── Users Management APIs ──

export async function fetchUsers(): Promise<UserItem[]> {
  const res = await api.get('/users');
  return res.data?.data || [];
}

export async function createUser(data: UserInput) {
  const res = await api.post('/users', data);
  return res.data;
}

export async function updateUser(id: number | string, data: UserInput) {
  const res = await api.put(`/users/${id}`, data);
  return res.data;
}

export async function deleteUser(id: number | string) {
  const res = await api.delete(`/users/${id}`);
  return res.data;
}

// ── Pendiri APIs ──

export async function fetchPendiri(params?: { admin?: boolean }): Promise<PendiriItem[]> {
  const res = await api.get('/pendiri', { params });
  return res.data?.data || [];
}

export async function fetchPendiriById(id: number | string): Promise<PendiriItem> {
  const res = await api.get(`/pendiri/${id}`);
  return res.data?.data;
}

export async function createPendiri(data: Partial<PendiriItem>) {
  const res = await api.post('/pendiri', data);
  return res.data;
}

export async function updatePendiri(id: number | string, data: Partial<PendiriItem>) {
  const res = await api.put(`/pendiri/${id}`, data);
  return res.data;
}

export async function deletePendiri(id: number | string) {
  const res = await api.delete(`/pendiri/${id}`);
  return res.data;
}