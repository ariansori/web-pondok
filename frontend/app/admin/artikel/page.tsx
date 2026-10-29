'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import {
  BookOpen,
  Plus,
  Search,
  Edit2,
  Trash2,
  Eye,
  X,
  Save,
  Tag,
  User,
  AlignLeft,
  FileText,
  Globe,
  Upload,
  Image as ImageIcon,
  RefreshCw,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Sparkles,
  Calendar,
  Link as LinkIcon,
} from 'lucide-react';
import {
  fetchArtikel,
  createArtikel,
  updateArtikel,
  deleteArtikel,
  fetchPenulis,
  uploadMedia,
  getMediaUrl,
  getErrorMessage,
  ArtikelItem,
  PenulisItem,
} from '@/lib/api';
import { FormattedText } from '@/components/ui/FormattedText';

type ArtikelForm = {
  judul: string;
  konten: string;
  ringkasan: string;
  thumbnail: string;
  penulis: string;
  penulis_id?: number | null;
  kategori: string;
  tags: string;
  published: boolean;
};

const DEFAULT_PENULIS_LIST: PenulisItem[] = [
  { id: 1, nama: 'Ust. Ahmad Fauzan, Lc.', peran: 'Pengajar MAQ & Diniyah' },
  { id: 2, nama: 'KH. Ali Tamam', peran: 'Pendiri & Pengasuh Utama PP Al-Fatich' },
  { id: 3, nama: 'Ny. Hj. Maknah (Pengasuh)', peran: 'Pengasuh Pondok Putri PP Al-Fatich' },
  { id: 4, nama: 'Dewan Asatidz PP Al-Fatich', peran: 'Dewan Guru & Pengajar' },
];

const DEFAULT_FORM: ArtikelForm = {
  judul: '',
  konten: '',
  ringkasan: '',
  thumbnail: '',
  penulis: 'Dewan Asatidz PP Al-Fatich',
  penulis_id: 4,
  kategori: 'Pendidikan',
  tags: 'Al-Fatich, Salafi, Kajian',
  published: true,
};

const KATEGORI_ARTIKEL = ['Semua', 'Pendidikan', 'Keislaman', 'Fiqih', 'Santri', 'Berita'];

/* ── Reusable field wrapper ── */
function Field({
  label,
  hint,
  required,
  icon: Icon,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
          {Icon && <Icon size={14} className="text-emerald-600" />}
          <span>{label}</span>
          {required && <span className="text-red-500 font-bold">*</span>}
        </label>
        {hint && <span className="text-[11px] text-gray-400 font-normal">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

/* ── Section divider inside modal ── */
function Section({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">{title}</span>
      <div className="flex-1 h-px bg-emerald-100" />
    </div>
  );
}

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all';
const textareaCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder-gray-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 transition-all leading-relaxed resize-y';

export default function AdminArtikelPage() {
  const [artikelList, setArtikelList] = useState<ArtikelItem[]>([]);
  const [penulisList, setPenulisList] = useState<PenulisItem[]>(DEFAULT_PENULIS_LIST);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Semua');

  // Modal Create/Edit State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ArtikelItem | null>(null);
  const [formData, setFormData] = useState<ArtikelForm>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  // Editor Teks vs Pratinjau
  const [kontenView, setKontenView] = useState<'edit' | 'preview'>('edit');
  const kontenTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Thumbnail State
  const [thumbnailMode, setThumbnailMode] = useState<'upload' | 'url'>('upload');
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  // Ambil daftar artikel & daftar master penulis
  useEffect(() => {
    let cancelled = false;

    // 1. Fetch Artikel
    fetchArtikel({ published: 'all', limit: 100 })
      .then((res) => {
        if (cancelled) return;
        if (res?.data && Array.isArray(res.data)) {
          setArtikelList(res.data);
        }
      })
      .catch((err) => {
        if (!cancelled) toast.error(getErrorMessage(err, 'Gagal memuat artikel'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    // 2. Fetch Master Penulis
    fetchPenulis()
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setPenulisList(data);
        }
      })
      .catch(() => {
        // Fallback default penulis list sudah diset
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const closeModal = () => {
    setModalOpen(false);
    setEditingItem(null);
    setFormData(DEFAULT_FORM);
    setKontenView('edit');
  };

  /* Escape key closes modal */
  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    const initialPenulis = penulisList[0]?.nama || 'Dewan Asatidz PP Al-Fatich';
    const initialPenulisId = penulisList[0]?.id || 4;
    setFormData({
      ...DEFAULT_FORM,
      penulis: initialPenulis,
      penulis_id: initialPenulisId,
    });
    setThumbnailMode('upload');
    setKontenView('edit');
    setModalOpen(true);
  };

  const handleOpenEdit = (item: ArtikelItem) => {
    setEditingItem(item);
    const matchedPenulis = penulisList.find((p) => p.nama === item.penulis || p.id === item.penulis_id);
    setFormData({
      judul: item.judul,
      konten: item.konten,
      ringkasan: item.ringkasan || '',
      thumbnail: item.thumbnail || '',
      penulis: item.penulis || matchedPenulis?.nama || 'Dewan Asatidz PP Al-Fatich',
      penulis_id: item.penulis_id || matchedPenulis?.id || null,
      kategori: item.kategori || 'Pendidikan',
      tags: item.tags || '',
      published: Boolean(item.published),
    });
    setThumbnailMode(item.thumbnail && !item.thumbnail.startsWith('/uploads/') ? 'url' : 'upload');
    setKontenView('edit');
    setModalOpen(true);
  };

  // Helper untuk menyisipkan formatting ke textarea konten
  const insertFormat = (prefix: string, suffix = '', defaultPlaceholder = 'teks') => {
    const el = kontenTextareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = formData.konten.substring(start, end);
    const content = selected || defaultPlaceholder;
    const toInsert = `${prefix}${content}${suffix}`;
    const updated = formData.konten.substring(0, start) + toInsert + formData.konten.substring(end);
    set('konten', updated);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + content.length);
    }, 0);
  };

  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingThumb(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, thumbnail: res.url }));
        toast.success('Gambar sampul berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah gambar sampul'));
    } finally {
      setUploadingThumb(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Apakah Anda yakin ingin menghapus artikel ini? Data akan hilang permanen.')) return;
    try {
      await deleteArtikel(id);
      toast.success('Artikel berhasil dihapus');
      setArtikelList((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus artikel'));
    }
  };

  const set = <K extends keyof ArtikelForm>(key: K, val: ArtikelForm[K]) =>
    setFormData((prev) => ({ ...prev, [key]: val }));

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.konten.trim() || !formData.penulis.trim()) {
      toast.error('Judul, isi artikel, dan nama penulis wajib diisi');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await updateArtikel(editingItem.id, formData);
        toast.success('Artikel berhasil diperbarui');
      } else {
        await createArtikel(formData);
        toast.success('Artikel berhasil diterbitkan');
      }
      closeModal();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan artikel'));
    } finally {
      setSaving(false);
    }
  };

  const filtered = artikelList.filter((a) => {
    const matchCat = categoryFilter === 'Semua' || a.kategori === categoryFilter;
    const matchSearch =
      a.judul.toLowerCase().includes(search.toLowerCase()) ||
      a.penulis.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <BookOpen size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Manajemen Artikel &amp; Wawasan
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Kelola publikasi tulisan kajian fiqih, tadabbur Al-Qur&apos;an, dan kabar kegiatan pesantren.
            </p>
          </div>
        </div>

        <button onClick={handleOpenCreate} className="btn-green inline-flex items-center gap-2 text-xs shadow-sm shrink-0">
          <Plus size={16} /> Tulis Artikel Baru
        </button>
      </div>

      {/* ── Filter & Search Bar ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul artikel atau nama penulis..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
        </div>
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          {KATEGORI_ARTIKEL.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                categoryFilter === cat
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table of Articles ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 uppercase tracking-wider font-extrabold border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Artikel</th>
                <th className="px-6 py-4">Kategori</th>
                <th className="px-6 py-4">Penulis</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">
                    <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Memuat data artikel...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-sm">
                    Belum ada artikel. Klik &ldquo;Tulis Artikel Baru&rdquo; untuk memulai.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900 max-w-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0 border border-gray-200 flex items-center justify-center">
                          {item.thumbnail ? (
                            <img
                              src={getMediaUrl(item.thumbnail)}
                              alt={item.judul}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <BookOpen size={16} className="text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1">{item.judul}</p>
                          <p className="text-[11px] font-normal text-gray-400 mt-0.5 line-clamp-1">
                            {item.ringkasan || 'Tidak ada ringkasan.'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[11px] font-bold">
                        {item.kategori}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-700">{item.penulis}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          item.published ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {item.published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <Link
                        href={`/artikel/${item.slug}`}
                        target="_blank"
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-emerald-700 transition-colors inline-block"
                        title="Lihat Pratinjau Publik"
                      >
                        <Eye size={15} />
                      </Link>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-emerald-50 hover:text-emerald-700 transition-colors"
                        title="Edit Artikel"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                        title="Hapus Artikel"
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* MODAL TAMBAH & EDIT ARTIKEL (FLEKSIBEL + LIVE PREVIEW)       */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          {/* Backdrop */}
          <div
            onClick={closeModal}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-6xl w-full max-h-[92vh] flex flex-col border border-gray-100 overflow-hidden z-10 my-auto">
            {/* Modal Header */}
            <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <FileText size={20} />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">
                    {editingItem ? 'Edit Konten Artikel' : 'Tulis Artikel & Kajian Baru'}
                  </h2>
                  <p className="text-xs text-gray-400">
                    Lengkapi narasi artikel, sampul, dan pantau hasil tampilannya secara langsung di preview.
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body (2 Columns: Left Form Editor, Right Live Preview) */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* ── KOLOM KIRI: FORM EDITOR (7 COLS) ── */}
                <div className="lg:col-span-7 space-y-6">
                  <form id="artikel-modal-form" onSubmit={handleFormSubmit} className="space-y-5">
                    
                    {/* Section: Identitas Artikel */}
                    <Section title="Informasi & Penulis Artikel" />

                    <Field label="Judul Artikel" required icon={BookOpen}>
                      <input
                        type="text"
                        required
                        value={formData.judul}
                        onChange={(e) => set('judul', e.target.value)}
                        placeholder="Contoh: Akhlaq sebagai Pondasi Utama Pendidikan di PP Al-Fatich"
                        className={inputCls}
                      />
                    </Field>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Field label="Kategori Artikel" icon={Tag}>
                        <select
                          value={formData.kategori}
                          onChange={(e) => set('kategori', e.target.value)}
                          className={inputCls}
                        >
                          <option value="Pendidikan">Pendidikan</option>
                          <option value="Keislaman">Keislaman</option>
                          <option value="Fiqih">Fiqih</option>
                          <option value="Santri">Santri</option>
                          <option value="Berita">Berita</option>
                        </select>
                      </Field>

                      {/* Penulis Terintegrasi dengan Master Data Penulis */}
                      <Field
                        label="Penulis Artikel"
                        required
                        icon={User}
                        hint="Terintegrasi master data"
                      >
                        <div className="space-y-1.5">
                          <select
                            value={
                              penulisList.some((p) => p.nama === formData.penulis)
                                ? formData.penulis
                                : formData.penulis === ''
                                ? ''
                                : '__custom__'
                            }
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setFormData((prev) => ({ ...prev, penulis: '', penulis_id: null }));
                              } else {
                                const matched = penulisList.find((p) => p.nama === val);
                                setFormData((prev) => ({
                                  ...prev,
                                  penulis: val,
                                  penulis_id: matched ? matched.id : null,
                                }));
                              }
                            }}
                            className={inputCls}
                          >
                            <option value="" disabled>-- Pilih Penulis Terdaftar --</option>
                            {penulisList.map((p) => (
                              <option key={p.id || p.nama} value={p.nama}>
                                {p.nama} {p.peran ? `(${p.peran})` : ''}
                              </option>
                            ))}
                            <option value="__custom__">+ Tulis Nama Penulis Lain (Kustom)</option>
                          </select>

                          {/* Jika pilih custom atau belum ada di list master */}
                          {(!penulisList.some((p) => p.nama === formData.penulis) || formData.penulis === '') && (
                            <input
                              type="text"
                              required
                              value={formData.penulis}
                              onChange={(e) => set('penulis', e.target.value)}
                              placeholder="Ketik nama penulis kustom..."
                              className={inputCls}
                            />
                          )}
                        </div>
                      </Field>
                    </div>

                    <Field label="Status Publikasi" icon={Globe}>
                      <button
                        type="button"
                        onClick={() => set('published', !formData.published)}
                        className={`mt-0.5 w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                          formData.published
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-gray-50 border-gray-200 text-gray-500'
                        }`}
                      >
                        <span className="text-xs font-semibold">
                          {formData.published ? 'Publikasikan ke Website (Live)' : 'Simpan sebagai Konsep (Draft)'}
                        </span>
                        <span
                          className={`w-9 h-5 rounded-full relative transition-colors ${
                            formData.published ? 'bg-emerald-600' : 'bg-gray-300'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${
                              formData.published ? 'left-4.5' : 'left-0.5'
                            }`}
                          />
                        </span>
                      </button>
                    </Field>

                    {/* Section: Gambar Sampul / Thumbnail */}
                    <Section title="Foto Sampul Utama Artikel" />

                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                          <ImageIcon size={14} className="text-emerald-600" />
                          <span>Pilihan Media Sampul</span>
                        </label>

                        {/* Mode Upload vs URL Toggle */}
                        <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setThumbnailMode('upload')}
                            className={`px-2.5 py-1 rounded-md font-medium transition ${
                              thumbnailMode === 'upload' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                            }`}
                          >
                            Upload File
                          </button>
                          <button
                            type="button"
                            onClick={() => setThumbnailMode('url')}
                            className={`px-2.5 py-1 rounded-md font-medium transition ${
                              thumbnailMode === 'url' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                            }`}
                          >
                            URL Gambar
                          </button>
                        </div>
                      </div>

                      {thumbnailMode === 'upload' ? (
                        <div className="space-y-2">
                          <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleUploadThumbnail}
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                          />
                          <div
                            onClick={() => fileInputRef.current?.click()}
                            className="border-2 border-dashed border-gray-200 hover:border-emerald-500/60 rounded-2xl p-5 text-center cursor-pointer bg-gray-50/50 hover:bg-emerald-50/20 transition-all group"
                          >
                            <Upload
                              size={24}
                              className="mx-auto mb-2 text-gray-400 group-hover:text-emerald-600 transition"
                            />
                            <span className="text-xs font-bold text-gray-700 block">
                              {uploadingThumb ? 'Mengunggah file...' : 'Klik untuk memilih file foto'}
                            </span>
                            <span className="text-[11px] text-gray-400 block mt-0.5">
                              PNG, JPG, WEBP atau GIF (Maks. 10MB)
                            </span>
                          </div>
                        </div>
                      ) : (
                        <Field label="URL Foto Sampul" icon={LinkIcon}>
                          <input
                            type="text"
                            value={formData.thumbnail}
                            onChange={(e) => set('thumbnail', e.target.value)}
                            className={inputCls}
                            placeholder="https://... atau /images/kajian-santri.jpg"
                          />
                        </Field>
                      )}

                      {/* Thumbnail Preview & Delete Button */}
                      {formData.thumbnail && (
                        <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100 max-w-sm">
                          <img
                            src={getMediaUrl(formData.thumbnail)}
                            alt="Sampul Artikel"
                            className="w-full h-36 object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button
                              type="button"
                              onClick={() => set('thumbnail', '')}
                              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold flex items-center gap-1 shadow"
                            >
                              <Trash2 size={13} /> Hapus Foto
                            </button>
                          </div>
                          <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md truncate max-w-[200px]">
                            {formData.thumbnail}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Section: Ringkasan & Tag */}
                    <Section title="Ringkasan &amp; Kata Kunci" />

                    <Field label="Ringkasan Singkat" hint="1-2 kalimat sinopsis pembuka" icon={AlignLeft}>
                      <textarea
                        rows={2}
                        value={formData.ringkasan}
                        onChange={(e) => set('ringkasan', e.target.value)}
                        placeholder="Sinopsis singkat yang menarik minat pembaca..."
                        className={`${textareaCls} min-h-[70px] text-sm`}
                      />
                    </Field>

                    <Field label="Kata Kunci / Tags" hint="Pisahkan dengan koma" icon={Tag}>
                      <input
                        type="text"
                        value={formData.tags}
                        onChange={(e) => set('tags', e.target.value)}
                        placeholder="Contoh: Talaqqi, MAQ, Fiqih, Santri"
                        className={inputCls}
                      />
                    </Field>

                    {/* Section: Konten Tulisan (Editor Fleksibel seperti Narasi Sejarah) */}
                    <Section title="Konten Tulisan Artikel" />

                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                          <FileText size={14} className="text-emerald-600" />
                          <span>Isi Konten Artikel</span>
                          <span className="text-red-500 font-bold">*</span>
                        </label>

                        {/* Editor / Preview Switcher */}
                        <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setKontenView('edit')}
                            className={`px-2.5 py-1 rounded-md font-medium transition ${
                              kontenView === 'edit'
                                ? 'bg-white shadow-xs text-gray-900 font-bold'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            Editor Teks
                          </button>
                          <button
                            type="button"
                            onClick={() => setKontenView('preview')}
                            className={`px-2.5 py-1 rounded-md font-medium transition ${
                              kontenView === 'preview'
                                ? 'bg-white shadow-xs text-gray-900 font-bold'
                                : 'text-gray-500 hover:text-gray-900'
                            }`}
                          >
                            Pratinjau Format
                          </button>
                        </div>
                      </div>

                      {kontenView === 'edit' ? (
                        <div className="space-y-2">
                          {/* Formatting Toolbar */}
                          <div className="flex flex-wrap items-center gap-1 p-1.5 bg-gray-50 rounded-xl border border-gray-200 text-xs">
                            <button
                              type="button"
                              onClick={() => insertFormat('**', '**', 'teks tebal')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1 font-bold"
                              title="Tebal (Bold: **teks**)"
                            >
                              <Bold size={13} />
                              <span className="hidden sm:inline text-[11px]">Bold</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => insertFormat('*', '*', 'teks miring')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1 italic"
                              title="Miring (Italic: *teks*)"
                            >
                              <Italic size={13} />
                              <span className="hidden sm:inline text-[11px]">Italic</span>
                            </button>
                            <div className="w-px h-4 bg-gray-200 mx-1" />
                            <button
                              type="button"
                              onClick={() => insertFormat('\n## ', '', 'Judul Bagian')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1 font-semibold"
                              title="Judul Bab (## Judul)"
                            >
                              <Heading2 size={13} />
                              <span className="hidden sm:inline text-[11px]">Judul (H2)</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => insertFormat('\n### ', '', 'Sub Bagian')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1 font-semibold"
                              title="Sub-bagian (### Subkategori)"
                            >
                              <Heading3 size={13} />
                              <span className="hidden sm:inline text-[11px]">Subjudul (H3)</span>
                            </button>
                            <div className="w-px h-4 bg-gray-200 mx-1" />
                            <button
                              type="button"
                              onClick={() => insertFormat('\n1. ', '', 'Poin nomor')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1"
                              title="Daftar Nomor (1. Poin)"
                            >
                              <ListOrdered size={13} />
                              <span className="hidden sm:inline text-[11px]">Nomor</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => insertFormat('\n- ', '', 'Poin daftar')}
                              className="p-1.5 rounded-lg hover:bg-white hover:text-emerald-700 transition text-gray-700 flex items-center gap-1"
                              title="Daftar Poin (- Poin)"
                            >
                              <List size={13} />
                              <span className="hidden sm:inline text-[11px]">Poin</span>
                            </button>
                            <span className="ml-auto text-[11px] text-gray-400 pr-1">
                              {formData.konten.length} karakter
                            </span>
                          </div>

                          <textarea
                            ref={kontenTextareaRef}
                            value={formData.konten}
                            onChange={(e) => set('konten', e.target.value)}
                            className={`${textareaCls} min-h-[260px] text-justify leading-relaxed text-sm`}
                            placeholder="Tuliskan isi kajian atau narasi artikel lengkap di sini..."
                            required
                          />
                          <div className="flex items-center justify-between text-[11px] text-gray-400">
                            <span>Mendukung teks rata kiri-kanan (justify), penomoran, poin, tebal, &amp; miring.</span>
                            <span>Enter 2x = Paragraf baru</span>
                          </div>
                        </div>
                      ) : (
                        <div className="p-5 rounded-2xl border border-gray-200 bg-gray-50/50 min-h-[260px] max-h-[420px] overflow-y-auto">
                          {formData.konten ? (
                            <FormattedText content={formData.konten} justify={true} />
                          ) : (
                            <p className="text-gray-400 text-xs italic text-center py-10">
                              Belum ada teks konten untuk dipratinjau.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </form>
                </div>

                {/* ── KOLOM KANAN: LIVE PREVIEW DI WEB PUBLIK (5 COLS) ── */}
                <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-0">
                  <div className="bg-emerald-900 text-white p-5 rounded-3xl shadow-md">
                    <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold mb-2">
                      <Sparkles size={14} />
                      <span>Live Preview di Web Publik</span>
                    </div>
                    <p className="text-xs text-emerald-100/80 leading-relaxed">
                      Berikut adalah simulasi bagaimana pengunjung melihat narasi, sampul 16:9, dan tata letak artikel pada halaman publik.
                    </p>
                  </div>

                  {/* Public Card Preview */}
                  <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm space-y-4">
                    {/* Thumbnail Preview 16:9 Aspect Video */}
                    <div className="rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 aspect-video flex items-center justify-center">
                      {formData.thumbnail ? (
                        <img
                          src={getMediaUrl(formData.thumbnail)}
                          alt="Preview Sampul"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-300">
                          <ImageIcon size={32} />
                          <span className="text-[11px] mt-1 text-gray-400">Belum ada gambar sampul</span>
                        </div>
                      )}
                    </div>

                    {/* Metadata Header */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 bg-emerald-50 text-emerald-800 rounded-full text-[11px] font-bold">
                        {formData.kategori || 'Pendidikan'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          formData.published ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {formData.published ? 'Status: Live' : 'Status: Draft'}
                      </span>
                    </div>

                    {/* Judul Artikel */}
                    <h3 className="text-base sm:text-lg font-bold text-gray-900 leading-snug">
                      {formData.judul || 'Judul artikel belum ditulis...'}
                    </h3>

                    {/* Penulis & Tanggal */}
                    <div className="flex items-center gap-3 text-xs text-gray-500 border-b border-gray-100 pb-3">
                      <div className="flex items-center gap-1.5 font-medium text-gray-700">
                        <User size={13} className="text-emerald-600" />
                        <span>{formData.penulis || 'Penulis'}</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Calendar size={13} />
                        <span>Hari ini</span>
                      </div>
                    </div>

                    {/* Ringkasan Quote */}
                    {formData.ringkasan && (
                      <div className="bg-emerald-50/70 border-l-4 border-emerald-600 p-3.5 rounded-r-xl text-gray-700 italic text-xs leading-relaxed">
                        &ldquo;{formData.ringkasan}&rdquo;
                      </div>
                    )}

                    {/* Konten Scrollable */}
                    <div className="pt-1 max-h-[260px] overflow-y-auto pr-1">
                      {formData.konten ? (
                        <FormattedText content={formData.konten} justify={true} className="text-xs" />
                      ) : (
                        <p className="text-gray-400 text-xs italic text-center py-6">
                          Tulis konten di form kiri untuk melihat pratinjau format langsung.
                        </p>
                      )}
                    </div>

                    {/* Tags */}
                    {formData.tags && (
                      <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-1.5">
                        {formData.tags.split(',').map((t, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded-md bg-gray-100 text-[10px] text-gray-600 font-medium">
                            #{t.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>

            {/* Modal Footer */}
            <div className="shrink-0 border-t border-gray-100 px-6 py-4 flex items-center justify-end gap-3 bg-white">
              <button
                type="button"
                onClick={closeModal}
                className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-xs font-semibold transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                form="artikel-modal-form"
                disabled={saving || uploadingThumb}
                className="btn-green inline-flex items-center gap-2 text-xs shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Save size={15} /> {editingItem ? 'Simpan Perubahan' : 'Terbitkan Artikel'}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
