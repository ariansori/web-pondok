'use client';

import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  GraduationCap,
  Plus,
  Search,
  Trash2,
  Edit2,
  X,
  Eye,
  EyeOff,
  Save,
  Building2,
  BookOpen,
  ChevronRight,
  LayoutList,
  Tag,
  AlignLeft,
  BookMarked,
  CalendarClock,
  Image as ImageIcon,
  ClipboardList,
} from 'lucide-react';
import {
  fetchLembaga,
  createLembaga,
  updateLembaga,
  deleteLembaga,
  getErrorMessage,
  LembagaItem,
} from '@/lib/api';

type LembagaForm = {
  nama: string;
  singkatan: string;
  kategori: 'dloruriyat' | 'hajiyat';
  deskripsi: string;
  kurikulum: string;
  kegiatan: string;
  galeri: string;
  info_pendaftaran: string;
  icon: string;
  sort_order: number;
  aktif: boolean;
};

const ALL = 'Semua';

const emptyForm = (): LembagaForm => ({
  nama: '',
  singkatan: '',
  kategori: 'dloruriyat',
  deskripsi: '',
  kurikulum: '',
  kegiatan: '',
  galeri: '',
  info_pendaftaran: '',
  icon: '',
  sort_order: 0,
  aktif: true,
});

/* ── Reusable field wrapper ── */
function Field({ label, hint, icon: Icon, children }: {
  label: string;
  hint?: string;
  icon?: React.ElementType;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
        {Icon && <Icon size={13} className="text-gray-400" />}
        {label}
        {hint && <span className="font-normal text-gray-400 ml-1">{hint}</span>}
      </label>
      {children}
    </div>
  );
}

/* ── Section divider inside drawer ── */
function Section({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <span className="text-[10px] font-bold uppercase tracking-widest text-green-700">{title}</span>
      <div className="flex-1 h-px bg-green-100" />
    </div>
  );
}

export default function AdminLembagaPage() {
  const [lembagaList, setLembagaList] = useState<LembagaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState(ALL);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<LembagaForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingId(null);
  };

  useEffect(() => {
    let cancelled = false;
    fetchLembaga({ admin: true })
      .then((data) => {
        if (cancelled) return;
        setLembagaList(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat lembaga'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [reloadKey]);

  /* Escape key closes drawer */
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeDrawer(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const handleEdit = (item: LembagaItem) => {
    setEditingId(Number(item.id));
    setFormData({
      nama: item.nama,
      singkatan: item.singkatan || '',
      kategori: item.kategori,
      deskripsi: item.deskripsi || '',
      kurikulum: Array.isArray(item.kurikulum) ? item.kurikulum.join('\n') : item.kurikulum || '',
      kegiatan: Array.isArray(item.kegiatan) ? item.kegiatan.join('\n') : item.kegiatan || '',
      galeri: Array.isArray(item.galeri) ? item.galeri.join('\n') : item.galeri || '',
      info_pendaftaran: Array.isArray(item.info_pendaftaran) ? item.info_pendaftaran.join('\n') : item.info_pendaftaran || '',
      icon: item.icon || '',
      sort_order: item.sort_order || 0,
      aktif: Boolean(item.aktif),
    });
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number | string) => {
    if (!confirm('Hapus lembaga ini? Data akan hilang permanen.')) return;
    try {
      await deleteLembaga(id);
      toast.success('Lembaga dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus lembaga'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim() || !formData.singkatan.trim()) {
      toast.error('Nama dan singkatan wajib diisi');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await updateLembaga(editingId, formData);
        toast.success('Lembaga diperbarui');
      } else {
        await createLembaga(formData);
        toast.success('Lembaga ditambahkan');
      }
      closeDrawer();
      setFormData(emptyForm());
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan lembaga'));
    } finally {
      setSaving(false);
    }
  };

  const set = <K extends keyof LembagaForm>(key: K, val: LembagaForm[K]) =>
    setFormData((prev) => ({ ...prev, [key]: val }));

  const kategoriFilters = useMemo(() => [ALL, 'Dloruriyat', 'Hajiyat'], []);

  const filtered = useMemo(() => {
    const kw = search.toLowerCase();
    return lembagaList.filter((l) => {
      const matchKat = kategoriFilter === ALL || l.kategori === kategoriFilter.toLowerCase();
      const matchSearch = l.nama.toLowerCase().includes(kw) || (l.singkatan || '').toLowerCase().includes(kw);
      return matchKat && matchSearch;
    });
  }, [lembagaList, kategoriFilter, search]);

  const stats = [
    { label: 'Total Lembaga', value: lembagaList.length, icon: Building2, bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-100' },
    { label: 'Dloruriyat', value: lembagaList.filter((l) => l.kategori === 'dloruriyat').length, icon: BookOpen, bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-100' },
    { label: 'Hajiyat', value: lembagaList.filter((l) => l.kategori === 'hajiyat').length, icon: GraduationCap, bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-100' },
    { label: 'Aktif', value: lembagaList.filter((l) => l.aktif).length, icon: Eye, bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
  ];

  const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-colors placeholder:text-gray-300';
  const textareaCls = `${inputCls} resize-none`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kelola Lembaga Pendidikan</h1>
          <p className="text-xs text-gray-500 mt-1">Kelola data lembaga pendidikan di Pondok Pesantren Al-Fatich.</p>
        </div>
        <button
          onClick={() => { setEditingId(null); setFormData(emptyForm()); setDrawerOpen(true); }}
          className="btn-green inline-flex shrink-0"
        >
          <Plus size={16} /> Tambah Lembaga
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <div key={s.label} className={`${s.bg} border ${s.border} rounded-2xl p-4 flex items-center gap-3`}>
            <span className={`w-9 h-9 rounded-xl ${s.bg} border ${s.border} flex items-center justify-center shrink-0`}>
              <s.icon size={18} className={s.text} />
            </span>
            <div>
              <div className={`text-2xl font-black leading-none ${s.text}`}>{s.value}</div>
              <div className="text-xs font-medium text-gray-500 mt-0.5">{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters ── */}
      <div className="bg-white rounded-2xl border border-gray-100 px-4 py-3 flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1 w-full sm:w-auto">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cari nama atau singkatan..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-500"
          />
        </div>
        <div className="flex gap-2">
          {kategoriFilters.map((k) => (
            <button
              key={k}
              onClick={() => setKategoriFilter(k)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${kategoriFilter === k
                ? 'bg-green-600 text-white shadow-sm'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div className="text-center py-20 text-gray-400 text-sm">Memuat data lembaga...</div>
      ) : loadError ? (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
          <p className="text-red-600 text-sm">{loadError}</p>
          <button onClick={reload} className="mt-3 text-xs text-red-700 underline">Coba lagi</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gray-50 rounded-2xl p-10 text-center border border-dashed border-gray-200">
          <Building2 size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-sm text-gray-500">
            {search || kategoriFilter !== ALL ? 'Tidak ada lembaga yang cocok.' : 'Belum ada lembaga ditambahkan.'}
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="group bg-white rounded-2xl border border-gray-100 p-5 hover:border-green-200 hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-bold text-gray-900 text-sm truncate">{item.nama}</h3>
                    {!item.aktif && <EyeOff size={13} className="text-gray-300 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-md">
                      {item.singkatan}
                    </span>
                    <span className="text-[11px] text-gray-400 capitalize">{item.kategori}</span>
                  </div>
                </div>
                {item.aktif
                  ? <span className="shrink-0 w-2 h-2 rounded-full bg-emerald-400 mt-1.5" title="Aktif" />
                  : <span className="shrink-0 w-2 h-2 rounded-full bg-gray-200 mt-1.5" title="Nonaktif" />
                }
              </div>

              <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-4">
                {item.deskripsi || 'Belum ada deskripsi.'}
              </p>

              <div className="flex items-center gap-2 pt-3 border-t border-gray-50">
                <button
                  onClick={() => handleEdit(item)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-gray-50 hover:bg-green-50 hover:text-green-700 text-gray-600 text-xs font-semibold transition-colors"
                >
                  <Edit2 size={12} /> Edit
                  <ChevronRight size={12} className="ml-auto" />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  title="Hapus"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Slide-over Drawer ── */}
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-200 ${drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[480px] bg-white shadow-2xl flex flex-col transition-transform duration-250 ease-out ${drawerOpen ? 'translate-x-0' : 'translate-x-full'}`}
        aria-label="Form lembaga"
      >
        {/* Sticky header */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {editingId ? 'Edit Lembaga' : 'Tambah Lembaga Baru'}
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {editingId ? 'Ubah data lembaga pendidikan' : 'Isi data lembaga pendidikan baru'}
            </p>
          </div>
          <button
            onClick={closeDrawer}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable form body */}
        <form id="lembaga-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

          {/* — Identitas — */}
          <Section title="Identitas Lembaga" />

          <Field label="Nama Lembaga" icon={Building2}>
            <input
              type="text"
              value={formData.nama}
              onChange={(e) => set('nama', e.target.value)}
              className={inputCls}
              placeholder="Madrasah Al-Qur'an"
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Singkatan" icon={Tag}>
              <input
                type="text"
                value={formData.singkatan}
                onChange={(e) => set('singkatan', e.target.value)}
                className={inputCls}
                placeholder="MAQ"
                required
              />
            </Field>
            <Field label="Urutan tampil" icon={LayoutList}>
              <input
                type="number"
                value={formData.sort_order}
                onChange={(e) => set('sort_order', Number(e.target.value))}
                className={inputCls}
                placeholder="0"
                min={0}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori">
              <select
                value={formData.kategori}
                onChange={(e) => set('kategori', e.target.value as 'dloruriyat' | 'hajiyat')}
                className={inputCls}
                required
              >
                <option value="dloruriyat">Dloruriyat</option>
                <option value="hajiyat">Hajiyat</option>
              </select>
            </Field>

            <Field label="Status">
              {/* Pill toggle */}
              <button
                type="button"
                onClick={() => set('aktif', !formData.aktif)}
                className={`mt-0.5 w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${formData.aktif
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-gray-50 border-gray-200 text-gray-500'}`}
              >
                <span>{formData.aktif ? 'Aktif' : 'Nonaktif'}</span>
                <span className={`w-8 h-4 rounded-full relative transition-colors ${formData.aktif ? 'bg-emerald-400' : 'bg-gray-300'}`}>
                  <span className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${formData.aktif ? 'left-4' : 'left-0.5'}`} />
                </span>
              </button>
            </Field>
          </div>

          {/* — Deskripsi — */}
          <Section title="Konten" />

          <Field label="Deskripsi" icon={AlignLeft}>
            <textarea
              value={formData.deskripsi}
              onChange={(e) => set('deskripsi', e.target.value)}
              className={`${textareaCls} min-h-[90px]`}
              placeholder="Deskripsi singkat tentang lembaga ini..."
            />
          </Field>

          <Field label="Kurikulum" hint="satu per baris" icon={BookMarked}>
            <textarea
              value={formData.kurikulum}
              onChange={(e) => set('kurikulum', e.target.value)}
              className={`${textareaCls} min-h-[100px]`}
              placeholder={"Tahfidz Al-Qur'an 30 Juz\nTajwid Dasar & Lanjutan\nTafsir Al-Qur'an"}
            />
          </Field>

          <Field label="Kegiatan Rutin" hint="satu per baris" icon={CalendarClock}>
            <textarea
              value={formData.kegiatan}
              onChange={(e) => set('kegiatan', e.target.value)}
              className={`${textareaCls} min-h-[100px]`}
              placeholder={"Halaqah harian ba'da Shubuh\nSetoran hafalan 1 halaman/hari"}
            />
          </Field>

          {/* — Media & Pendaftaran — */}
          <Section title="Media & Pendaftaran" />

          <Field label="URL Galeri" hint="satu per baris" icon={ImageIcon}>
            <textarea
              value={formData.galeri}
              onChange={(e) => set('galeri', e.target.value)}
              className={`${textareaCls} min-h-[80px]`}
              placeholder={"/images/lembaga/foto-1.jpg\nhttps://example.com/foto.jpg"}
            />
          </Field>

          <Field label="Informasi Pendaftaran" hint="satu per baris" icon={ClipboardList}>
            <textarea
              value={formData.info_pendaftaran}
              onChange={(e) => set('info_pendaftaran', e.target.value)}
              className={`${textareaCls} min-h-[100px]`}
              placeholder={"Usia minimal 7 tahun\nFotokopi KK & Akta Kelahiran"}
            />
          </Field>

        </form>

        {/* Sticky footer */}
        <div className="shrink-0 border-t border-gray-100 px-5 py-4 flex gap-3 bg-white">
          <button
            type="button"
            onClick={closeDrawer}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            type="submit"
            form="lembaga-form"
            disabled={saving}
            className="flex-1 btn-green inline-flex justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Menyimpan...
              </span>
            ) : (
              <><Save size={15} /> {editingId ? 'Simpan Perubahan' : 'Tambah Lembaga'}</>
            )}
          </button>
        </div>
      </aside>

    </div>
  );
}
