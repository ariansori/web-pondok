'use client';

import { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Pin,
  X,
  Save,
  Megaphone,
  Tag,
  AlignLeft,
  Upload,
  Image as ImageIcon,
  FileText,
  RefreshCw,
} from 'lucide-react';
import {
  fetchMaklumat,
  createMaklumat,
  updateMaklumat,
  deleteMaklumat,
  uploadMedia,
  getMediaUrl,
  getErrorMessage,
  MaklumatItem,
} from '@/lib/api';

type MaklumatForm = {
  judul: string;
  konten: string;
  kategori: 'pengumuman' | 'maklumat' | 'berita';
  penting: boolean;
  file_url: string;
};

const DEFAULT_FORM_DATA: MaklumatForm = {
  judul: '',
  konten: '',
  kategori: 'pengumuman',
  penting: false,
  file_url: '',
};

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

export default function AdminMaklumatPage() {
  const [maklumatList, setMaklumatList] = useState<MaklumatItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<MaklumatForm>(DEFAULT_FORM_DATA);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchMaklumat()
      .then((data) => {
        if (cancelled) return;
        setMaklumatList(data || []);
      })
      .catch((err) => {
        if (!cancelled) toast.error(getErrorMessage(err, 'Gagal memuat data maklumat'));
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
    setEditingId(null);
    setFormData(DEFAULT_FORM_DATA);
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
    setEditingId(null);
    setFormData(DEFAULT_FORM_DATA);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (item: MaklumatItem) => {
    setEditingId(item.id);
    setFormData({
      judul: item.judul,
      konten: item.konten,
      kategori: item.kategori,
      penting: Boolean(item.penting),
      file_url: item.file_url || '',
    });
    setDrawerOpen(true);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, file_url: res.url }));
        toast.success('Berkas berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah berkas'));
    } finally {
      setUploadingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus surat maklumat/pengumuman ini? Data akan hilang permanen.')) return;
    try {
      await deleteMaklumat(id);
      toast.success('Maklumat berhasil dihapus');
      setMaklumatList(prev => prev.filter(m => m.id !== id));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus maklumat'));
    }
  };

  const set = <K extends keyof MaklumatForm>(key: K, val: MaklumatForm[K]) =>
    setFormData(prev => ({ ...prev, [key]: val }));

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.konten.trim()) {
      toast.error('Judul dan isi maklumat wajib diisi');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        judul: formData.judul.trim(),
        konten: formData.konten.trim(),
        kategori: formData.kategori,
        penting: formData.penting,
        file_url: formData.file_url ? formData.file_url.trim() : null,
      };
      if (editingId) {
        await updateMaklumat(editingId, payload);
        toast.success('Maklumat berhasil diperbarui');
      } else {
        await createMaklumat(payload);
        toast.success('Maklumat berhasil diterbitkan');
      }
      closeDrawer();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Terjadi kesalahan saat menyimpan data'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const filtered = maklumatList.filter(m =>
    m.judul.toLowerCase().includes(search.toLowerCase()) || m.konten.toLowerCase().includes(search.toLowerCase())
  );

  const inputCls = 'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-colors placeholder:text-gray-300';
  const textareaCls = `${inputCls} resize-none`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manajemen Maklumat & Pengumuman
          </h1>
          <p className="text-xs text-gray-500 mt-1">Terbitkan warta resmi pengasuh dan edaran santri.</p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="btn-green inline-flex shrink-0"
        >
          <Plus size={16} /> Buat Maklumat Baru
        </button>
      </div>

      {/* ── Search Filter ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari judul maklumat atau pengumuman..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-green-600"
          />
        </div>
      </div>

      {/* ── Table Data ── */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 uppercase tracking-wider font-extrabold border-b border-gray-100">
              <tr>
                <th className="px-6 py-4">Judul Maklumat</th>
                <th className="px-6 py-4">Kategori</th>
                <th className="px-6 py-4">Berkas</th>
                <th className="px-6 py-4">Prioritas</th>
                <th className="px-6 py-4">Tanggal Diterbitkan</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">Memuat data maklumat...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-gray-500">Tidak ada maklumat ditemukan.</td></tr>
              ) : (
                filtered.map(item => (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900 max-w-sm">
                      <p className="line-clamp-1">{item.judul}</p>
                      <p className="text-[11px] font-normal text-gray-400 mt-0.5 line-clamp-1">{item.konten}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-green-50 text-green-800 rounded-full text-[11px] font-bold uppercase">
                        {item.kategori}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {item.file_url ? (
                        <span
                          className="w-8 h-8 rounded-lg bg-green-50 border border-green-200 flex items-center justify-center text-green-700"
                          title="Memiliki berkas/pamflet resmi"
                        >
                          {item.file_url.endsWith('.pdf') ? <FileText size={14} /> : <ImageIcon size={14} />}
                        </span>
                      ) : (
                        <span className="text-gray-300 text-xs">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {Boolean(item.penting) ? (
                        <span className="px-2.5 py-1 bg-amber-100 text-amber-900 rounded-full text-[11px] font-bold flex items-center gap-1 w-max">
                          <Pin size={11} className="rotate-45 text-amber-700" /> PENTING
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Biasa</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-medium text-gray-600">
                      {item.published_at ? new Date(item.published_at).toLocaleDateString('id-ID') : 'Hari ini'}
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-green-50 hover:text-green-700 transition-colors"
                        title="Edit Maklumat"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-700 transition-colors"
                        title="Hapus Maklumat"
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

      {/* ── Slide-over Drawer (Konsisten dengan Modal Lembaga Pendidikan) ── */}
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-200 ${
          drawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[480px] bg-white shadow-2xl flex flex-col transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Form maklumat"
      >
        {/* Sticky header */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {editingId ? 'Edit Maklumat' : 'Tambah Maklumat Baru'}
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {editingId ? 'Perbarui surat maklumat atau pengumuman' : 'Terbitkan maklumat resmi atau pengumuman santri'}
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
        <form id="maklumat-form" onSubmit={handleFormSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* — Identitas Dokumen — */}
          <Section title="Identitas Dokumen" />

          <Field label="Judul Maklumat / Pengumuman" icon={Megaphone}>
            <input
              type="text"
              required
              value={formData.judul}
              onChange={(e) => set('judul', e.target.value)}
              className={inputCls}
              placeholder="Contoh: Maklumat Libur Hari Raya Idul Fitri 1447 H"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Kategori Dokumen" icon={Tag}>
              <select
                value={formData.kategori}
                onChange={(e) => set('kategori', e.target.value as 'pengumuman' | 'maklumat' | 'berita')}
                className={inputCls}
                required
              >
                <option value="pengumuman">Pengumuman Terbuka</option>
                <option value="maklumat">Maklumat Pengasuh</option>
                <option value="berita">Berita Santri / Pondok</option>
              </select>
            </Field>

            <Field label="Prioritas Dokumen" icon={Pin}>
              <button
                type="button"
                onClick={() => set('penting', !formData.penting)}
                className={`mt-0.5 w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  formData.penting
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}
              >
                <span className="text-xs font-semibold">
                  {formData.penting ? 'Penting (Pinned)' : 'Biasa (Standar)'}
                </span>
                <span
                  className={`w-8 h-4 rounded-full relative transition-colors ${
                    formData.penting ? 'bg-amber-500' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${
                      formData.penting ? 'left-4' : 'left-0.5'
                    }`}
                  />
                </span>
              </button>
            </Field>
          </div>

          {/* — Berkas / Pamflet Lampiran (Opsional) — */}
          <Section title="Berkas / Pamflet Lampiran (Opsional)" />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf"
            className="hidden"
            onChange={handleUploadFile}
          />

          <Field label="Unggah Foto / Dokumen" hint="opsional" icon={ImageIcon}>
            {formData.file_url ? (
              <div className="border border-gray-200 rounded-2xl p-3 bg-gray-50 space-y-3">
                {formData.file_url.toLowerCase().endsWith('.pdf') ? (
                  <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200">
                    <FileText size={24} className="text-red-500 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-800 truncate">{formData.file_url.split('/').pop()}</p>
                      <span className="text-[10px] text-gray-400">Dokumen PDF</span>
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-36 rounded-xl overflow-hidden bg-white border border-gray-100 flex items-center justify-center">
                    <img
                      src={getMediaUrl(formData.file_url)}
                      alt="Preview Lampiran"
                      className="w-full h-full object-contain"
                    />
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingFile}
                    className="flex-1 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-100 text-gray-700 flex items-center justify-center gap-1.5"
                  >
                    <Upload size={13} /> Ganti Berkas
                  </button>
                  <button
                    type="button"
                    onClick={() => set('file_url', '')}
                    className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-100 flex items-center gap-1.5"
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-200 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/40 rounded-2xl p-4 text-center cursor-pointer transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-white shadow-xs border border-gray-100 flex items-center justify-center mx-auto mb-1.5 text-green-700">
                  {uploadingFile ? <RefreshCw size={16} className="animate-spin" /> : <Upload size={16} />}
                </div>
                <p className="text-xs font-semibold text-gray-700">
                  {uploadingFile ? 'Mengunggah berkas...' : 'Klik untuk Unggah Berkas / Foto Pamflet'}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">Gambar (PNG, JPG, WEBP) atau PDF</p>
              </div>
            )}
          </Field>

          <Field label="Atau Tuliskan URL Berkas / Gambar">
            <input
              type="text"
              value={formData.file_url}
              onChange={(e) => set('file_url', e.target.value)}
              placeholder="Contoh: /images/maklumat/pamflet-psmb.jpg atau https://..."
              className={inputCls}
            />
          </Field>

          {/* — Konten Dokumen — */}
          <Section title="Isi Maklumat" />

          <Field label="Isi Surat Maklumat / Pengumuman" hint="teks lengkap" icon={AlignLeft}>
            <textarea
              rows={10}
              required
              value={formData.konten}
              onChange={(e) => set('konten', e.target.value)}
              className={`${textareaCls} min-h-[180px] leading-relaxed`}
              placeholder={"Assalamu'alaikum Wr. Wb.\n\nDiberitahukan kepada seluruh santri dan wali santri Pondok Pesantren Al-Fatich bahwa..."}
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
            form="maklumat-form"
            disabled={isSubmitting || uploadingFile}
            className="flex-1 btn-green inline-flex justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Menyimpan...
              </span>
            ) : (
              <>
                <Save size={15} /> {editingId ? 'Simpan Perubahan' : 'Terbitkan Maklumat'}
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}