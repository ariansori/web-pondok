'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Save,
  Calendar,
  CalendarDays,
  Clock,
  MapPin,
  Tag,
  AlignLeft,
  Upload,
  Image as ImageIcon,
  FileText,
  RefreshCw,
} from 'lucide-react';
import {
  fetchAgenda,
  createAgenda,
  updateAgenda,
  deleteAgenda,
  uploadMedia,
  getMediaUrl,
  getErrorMessage,
  AgendaItem,
} from '@/lib/api';

type AgendaStatus = AgendaItem['status'];

type AgendaForm = {
  judul: string;
  deskripsi: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  lokasi: string;
  kategori: string;
  status: AgendaStatus;
  gambar_url: string;
};

const KATEGORI_OPTIONS = ['Keagamaan', 'PSMB', 'Akademik', 'Umum'];

const STATUS_FILTERS: { label: string; value: 'all' | AgendaStatus }[] = [
  { label: 'Semua', value: 'all' },
  { label: 'Sedang Berjalan', value: 'ongoing' },
  { label: 'Akan Datang', value: 'upcoming' },
  { label: 'Selesai', value: 'done' },
];

const STATUS_STYLE: Record<AgendaStatus, string> = {
  ongoing: 'bg-amber-100 text-amber-900',
  upcoming: 'bg-emerald-100 text-emerald-800',
  done: 'bg-gray-100 text-gray-600',
};

const STATUS_LABEL: Record<AgendaStatus, string> = {
  ongoing: 'Sedang Berjalan',
  upcoming: 'Akan Datang',
  done: 'Selesai',
};

const DEFAULT_LOCATION = process.env.NEXT_PUBLIC_DEFAULT_LOCATION ?? '';
const todayLocal = () => new Date().toLocaleDateString('en-CA');

const emptyForm = (): AgendaForm => ({
  judul: '',
  deskripsi: '',
  tanggal_mulai: todayLocal(),
  tanggal_selesai: '',
  lokasi: DEFAULT_LOCATION,
  kategori: KATEGORI_OPTIONS[0],
  status: 'upcoming',
  gambar_url: '',
});

const dateOnly = (value?: string | null) => (value ? value.slice(0, 10) : '');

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

export default function AdminAgendaPage() {
  const [agendaList, setAgendaList] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AgendaStatus>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AgendaItem | null>(null);
  const [formData, setFormData] = useState<AgendaForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingPoster, setUploadingPoster] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchAgenda({ limit: 100 })
      .then((data) => {
        if (cancelled) return;
        setAgendaList([...data].sort((a, b) => b.tanggal_mulai.localeCompare(a.tanggal_mulai)));
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat agenda'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingItem(null);
    setFormData(emptyForm());
  };

  /* Escape key closes drawer */
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData(emptyForm());
    setDrawerOpen(true);
  };

  const handleOpenEdit = (item: AgendaItem) => {
    setEditingItem(item);
    setFormData({
      judul: item.judul,
      deskripsi: item.deskripsi ?? '',
      tanggal_mulai: dateOnly(item.tanggal_mulai),
      tanggal_selesai: dateOnly(item.tanggal_selesai),
      lokasi: item.lokasi ?? '',
      kategori: item.kategori ?? KATEGORI_OPTIONS[0],
      status: item.status,
      gambar_url: item.gambar_url ?? '',
    });
    setDrawerOpen(true);
  };

  const handleUploadPoster = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPoster(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, gambar_url: res.url }));
        toast.success('Pamflet/dokumen agenda berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah berkas agenda'));
    } finally {
      setUploadingPoster(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus kegiatan/agenda ini? Data akan hilang permanen.')) return;
    try {
      await deleteAgenda(id);
      toast.success('Agenda dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus agenda'));
    }
  };

  const set = <K extends keyof AgendaForm>(key: K, val: AgendaForm[K]) =>
    setFormData((prev) => ({ ...prev, [key]: val }));

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.tanggal_mulai) {
      toast.error('Judul dan tanggal mulai wajib diisi');
      return;
    }
    if (formData.tanggal_selesai && formData.tanggal_selesai < formData.tanggal_mulai) {
      toast.error('Tanggal selesai tidak boleh sebelum tanggal mulai');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        tanggal_selesai: formData.tanggal_selesai || null,
        gambar_url: formData.gambar_url || null,
      };
      if (editingItem) {
        await updateAgenda(editingItem.id, payload);
      } else {
        await createAgenda(payload);
      }
      toast.success(editingItem ? 'Agenda berhasil diperbarui' : 'Agenda berhasil ditambahkan');
      closeDrawer();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan agenda'));
    } finally {
      setSaving(false);
    }
  };

  const keyword = search.toLowerCase();
  const filtered = agendaList.filter((a) => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchSearch =
      a.judul.toLowerCase().includes(keyword) || (a.lokasi?.toLowerCase().includes(keyword) ?? false);
    return matchStatus && matchSearch;
  });

  const inputCls =
    'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-colors placeholder:text-gray-300';
  const textareaCls = `${inputCls} resize-none`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manajemen Agenda & Acara
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Atur jadwal kalender pesantren, wisuda, pengajian akbar, dan pamflet edaran resmi.
          </p>
        </div>
        <button onClick={handleOpenCreate} className="btn-green inline-flex shrink-0">
          <Plus size={16} /> Tambah Agenda
        </button>
      </div>

      {/* ── Filter Bar ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul kegiatan atau lokasi..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-green-600"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st.value}
              onClick={() => setStatusFilter(st.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                statusFilter === st.value
                  ? 'bg-green-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {loadError && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-3 flex items-center justify-between gap-4">
          <span>{loadError}</span>
          <button onClick={reload} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {/* ── Table ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 uppercase tracking-wider font-extrabold border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Nama Kegiatan</th>
                <th className="px-6 py-4">Waktu Pelaksanaan</th>
                <th className="px-6 py-4">Lokasi</th>
                <th className="px-6 py-4">Kategori</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-sm">
                    Memuat data agenda...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-sm">
                    {loadError ? 'Data tidak dapat ditampilkan.' : 'Belum ada agenda ditambahkan.'}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900 max-w-xs">
                      <div className="flex items-center gap-2.5">
                        {item.gambar_url && (
                          <span
                            className="w-8 h-8 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center shrink-0 text-green-700"
                            title="Memiliki pamflet/berkas resmi"
                          >
                            <ImageIcon size={14} />
                          </span>
                        )}
                        <div>
                          <p className="line-clamp-1">{item.judul}</p>
                          {item.deskripsi && (
                            <p className="text-[11px] font-normal text-gray-400 line-clamp-1 mt-0.5">
                              {item.deskripsi}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-700">
                      {dateOnly(item.tanggal_mulai)}
                      {item.tanggal_selesai && ` s/d ${dateOnly(item.tanggal_selesai)}`}
                    </td>
                    <td className="px-6 py-4 text-gray-600">{item.lokasi || '-'}</td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-green-50 text-green-800 rounded-full text-[11px] font-bold">
                        {item.kategori || 'Umum'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${STATUS_STYLE[item.status]}`}>
                        {STATUS_LABEL[item.status]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(item)}
                        aria-label={`Edit ${item.judul}`}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-green-50 hover:text-green-700 transition-colors"
                        title="Edit Agenda"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Hapus ${item.judul}`}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                        title="Hapus Agenda"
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

      {/* ── Slide-over Drawer ── */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-200 ${
          drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[480px] bg-white shadow-2xl flex flex-col transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Form agenda"
      >
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {editingItem ? 'Edit Agenda' : 'Tambah Agenda Baru'}
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {editingItem ? 'Perbarui jadwal kegiatan atau agenda' : 'Jadwalkan kegiatan atau agenda pesantren baru'}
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
        <form id="agenda-form" onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          <Section title="Informasi Kegiatan" />

          <Field label="Judul Agenda / Nama Kegiatan" icon={CalendarDays}>
            <input
              type="text"
              required
              maxLength={200}
              value={formData.judul}
              onChange={(e) => set('judul', e.target.value)}
              placeholder="Contoh: Haflah Akhirussanah & Wisuda Santri"
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Tanggal Mulai" icon={Calendar}>
              <input
                type="date"
                required
                value={formData.tanggal_mulai}
                onChange={(e) => set('tanggal_mulai', e.target.value)}
                className={inputCls}
              />
            </Field>

            <Field label="Tanggal Selesai" hint="opsional" icon={Calendar}>
              <input
                type="date"
                min={formData.tanggal_mulai}
                value={formData.tanggal_selesai}
                onChange={(e) => set('tanggal_selesai', e.target.value)}
                className={inputCls}
              />
            </Field>
          </div>

          <Section title="Klasifikasi & Status" />

          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori" icon={Tag}>
              <select
                value={formData.kategori}
                onChange={(e) => set('kategori', e.target.value)}
                className={inputCls}
              >
                {KATEGORI_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Status Kegiatan" icon={Clock}>
              <select
                value={formData.status}
                onChange={(e) => set('status', e.target.value as AgendaStatus)}
                className={inputCls}
              >
                <option value="upcoming">Akan Datang</option>
                <option value="ongoing">Sedang Berjalan</option>
                <option value="done">Selesai</option>
              </select>
            </Field>
          </div>

          <Field label="Lokasi Acara" icon={MapPin}>
            <input
              type="text"
              maxLength={200}
              value={formData.lokasi}
              onChange={(e) => set('lokasi', e.target.value)}
              placeholder="Contoh: Masjid Jami' Al-Fatich / Aula Utama"
              className={inputCls}
            />
          </Field>

          {/* — Pamflet / Poster / Dokumen Resmi — */}
          <Section title="Pamflet / Berkas Acara" />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={handleUploadPoster}
          />

          <Field label="Pamflet / Brosur Acara" hint="gambar atau PDF" icon={ImageIcon}>
            {formData.gambar_url ? (
              <div className="border border-gray-200 rounded-2xl p-3 bg-gray-50 space-y-3">
                {formData.gambar_url.endsWith('.pdf') ? (
                  <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200">
                    <FileText size={24} className="text-red-500 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-800 truncate">{formData.gambar_url}</p>
                      <span className="text-[10px] text-gray-400">Dokumen PDF Pamflet</span>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-44 rounded-xl overflow-hidden bg-white border border-gray-100 flex items-center justify-center">
                    <img
                      src={getMediaUrl(formData.gambar_url)}
                      alt="Pamflet Preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingPoster}
                    className="flex-1 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-100 text-gray-700 flex items-center justify-center gap-1.5"
                  >
                    <Upload size={13} /> Ganti Berkas
                  </button>
                  <button
                    type="button"
                    onClick={() => set('gambar_url', '')}
                    className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-100 flex items-center gap-1.5"
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/40 rounded-2xl p-5 text-center cursor-pointer transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-gray-100 flex items-center justify-center mx-auto mb-2 text-green-700">
                  {uploadingPoster ? <RefreshCw size={18} className="animate-spin" /> : <Upload size={18} />}
                </div>
                <p className="text-xs font-semibold text-gray-700">
                  {uploadingPoster ? 'Mengunggah pamflet...' : 'Klik untuk Unggah Pamflet / Poster Acara'}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">PNG, JPG, WEBP, atau Dokumen PDF</p>
              </div>
            )}
          </Field>

          <Field label="Atau Masukkan URL Pamflet">
            <input
              type="text"
              value={formData.gambar_url}
              onChange={(e) => set('gambar_url', e.target.value)}
              placeholder="Contoh: /images/agenda/wisuda.jpg atau https://..."
              className={inputCls}
            />
          </Field>

          {/* — Detail Acara — */}
          <Section title="Detail Tambahan" />

          <Field label="Keterangan / Deskripsi Acara" hint="opsional" icon={AlignLeft}>
            <textarea
              rows={4}
              value={formData.deskripsi}
              onChange={(e) => set('deskripsi', e.target.value)}
              placeholder="Catatan detail susunan acara, pemateri, atau pakaian santri..."
              className={`${textareaCls} min-h-[90px] leading-relaxed`}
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
            form="agenda-form"
            disabled={saving || uploadingPoster}
            className="flex-1 btn-green inline-flex justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Menyimpan...
              </span>
            ) : (
              <>
                <Save size={15} /> {editingItem ? 'Simpan Perubahan' : 'Tambah Agenda'}
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}