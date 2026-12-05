'use client';

import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  UserCheck,
  Plus,
  Search,
  Trash2,
  Edit2,
  X,
  Eye,
  EyeOff,
  Save,
  User,
  Award,
  Briefcase,
  Calendar,
  MapPin,
  LayoutList,
  Image as ImageIcon,
  AlignLeft,
  BookOpen,
  Quote,
  HeartHandshake,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  fetchPendiri,
  createPendiri,
  updatePendiri,
  deletePendiri,
  getErrorMessage,
  PendiriItem,
} from '@/lib/api';

type PendiriForm = {
  nama: string;
  gelar: string;
  jabatan: string;
  periode: string;
  tempat_tanggal_lahir: string;
  foto_url: string;
  bio_singkat: string;
  riwayat_pendidikan: string;
  perjuangan: string;
  visi_misi: string;
  kutipan: string;
  sort_order: number;
  aktif: boolean;
};

const emptyForm = (): PendiriForm => ({
  nama: '',
  gelar: 'Pendiri & Pengasuh',
  jabatan: 'Pengasuh PP Al-Fatich',
  periode: 'Pendiri sejak 1988',
  tempat_tanggal_lahir: '',
  foto_url: '',
  bio_singkat: '',
  riwayat_pendidikan: '',
  perjuangan: '',
  visi_misi: '',
  kutipan: '',
  sort_order: 1,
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

export default function AdminPendiriPage() {
  const [pendiriList, setPendiriList] = useState<PendiriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<PendiriForm>(emptyForm());
  const [saving, setSaving] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingId(null);
    setFormData(emptyForm());
  };

  useEffect(() => {
    let cancelled = false;
    fetchPendiri({ admin: true })
      .then((data) => {
        if (cancelled) return;
        setPendiriList(data || []);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat data pendiri'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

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
    setFormData(emptyForm());
    setDrawerOpen(true);
  };

  const handleOpenEdit = (item: PendiriItem) => {
    setEditingId(item.id);
    setFormData({
      nama: item.nama,
      gelar: item.gelar || '',
      jabatan: item.jabatan || '',
      periode: item.periode || '',
      tempat_tanggal_lahir: item.tempat_tanggal_lahir || '',
      foto_url: item.foto_url || '',
      bio_singkat: item.bio_singkat || '',
      riwayat_pendidikan: item.riwayat_pendidikan || '',
      perjuangan: item.perjuangan || '',
      visi_misi: item.visi_misi || '',
      kutipan: item.kutipan || '',
      sort_order: item.sort_order ?? 1,
      aktif: Boolean(item.aktif),
    });
    setDrawerOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus data pendiri ini? Data akan hilang permanen.')) return;
    try {
      await deletePendiri(id);
      toast.success('Data pendiri berhasil dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus data pendiri'));
    }
  };

  const set = <K extends keyof PendiriForm>(key: K, val: PendiriForm[K]) =>
    setFormData((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      toast.error('Nama pendiri wajib diisi');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        await updatePendiri(editingId, formData);
        toast.success('Data pendiri berhasil diperbarui');
      } else {
        await createPendiri(formData);
        toast.success('Data pendiri berhasil ditambahkan');
      }
      closeDrawer();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan data pendiri'));
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const kw = search.toLowerCase();
    return pendiriList.filter(
      (p) =>
        p.nama.toLowerCase().includes(kw) ||
        (p.gelar || '').toLowerCase().includes(kw) ||
        (p.jabatan || '').toLowerCase().includes(kw)
    );
  }, [pendiriList, search]);

  const stats = [
    {
      label: 'Total Tokoh Pendiri',
      value: pendiriList.length,
      icon: UserCheck,
      bg: 'bg-green-50',
      text: 'text-green-700',
      border: 'border-green-100',
    },
    {
      label: 'Aktif di Publik',
      value: pendiriList.filter((p) => p.aktif).length,
      icon: Eye,
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-100',
    },
    {
      label: 'Kutipan Filosofi',
      value: pendiriList.filter((p) => p.kutipan && p.kutipan.trim().length > 0).length,
      icon: Quote,
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-100',
    },
  ];

  const inputCls =
    'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-colors placeholder:text-gray-300';
  const textareaCls = `${inputCls} resize-none`;

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Kelola Biografi Pendiri
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Kelola data biografi, profil perjuangan, dan visi pendiri Pondok Pesantren Al-Fatich.
          </p>
        </div>
        <button onClick={handleOpenCreate} className="btn-green inline-flex shrink-0">
          <Plus size={16} /> Tambah Pendiri
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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

      {/* ── Search Filter ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama pendiri, gelar, atau jabatan..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-green-600"
          />
        </div>
      </div>

      {/* ── Content Grid ── */}
      {loading ? (
        <div className="text-center py-20 text-gray-400 text-sm">Memuat data biografi pendiri...</div>
      ) : loadError ? (
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 text-center">
          <p className="text-red-600 text-sm">{loadError}</p>
          <button onClick={reload} className="mt-3 text-xs text-red-700 underline font-semibold">
            Coba lagi
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-gray-50 rounded-2xl p-10 text-center border border-dashed border-gray-200">
          <UserCheck size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-sm text-gray-500">
            {search ? 'Tidak ada data pendiri yang cocok dengan pencarian.' : 'Belum ada data pendiri ditambahkan.'}
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-gray-100 p-6 hover:border-green-200 hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl font-bold shrink-0 overflow-hidden border border-green-100"
                      style={{ background: 'linear-gradient(135deg, #169645, #0D5C2B)' }}
                    >
                      {item.foto_url ? (
                        <img src={item.foto_url} alt={item.nama} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white text-lg">
                          {item.nama.includes('Nyai') ? '🧕' : '👳'}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 text-base leading-snug">{item.nama}</h3>
                        {!item.aktif && (
                          <span title="Nonaktif" className="inline-flex shrink-0">
                            <EyeOff size={14} className="text-gray-300" />
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[11px] font-bold text-green-700 bg-green-50 border border-green-100 px-2 py-0.5 rounded-md">
                          {item.gelar || 'Pendiri'}
                        </span>
                        <span className="text-[11px] text-gray-500">{item.jabatan}</span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 w-2.5 h-2.5 rounded-full mt-1.5 ${
                      item.aktif ? 'bg-emerald-500 shadow-sm' : 'bg-gray-300'
                    }`}
                    title={item.aktif ? 'Aktif di Halaman Publik' : 'Nonaktif'}
                  />
                </div>

                {item.periode && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-3 bg-gray-50 px-3 py-1.5 rounded-xl border border-gray-100 w-max">
                    <Clock size={12} className="text-gray-400" />
                    <span>{item.periode}</span>
                    {item.tempat_tanggal_lahir && (
                      <>
                        <span className="text-gray-300">•</span>
                        <span>{item.tempat_tanggal_lahir}</span>
                      </>
                    )}
                  </div>
                )}

                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 mb-4">
                  {item.bio_singkat || 'Belum ada ringkasan biografi.'}
                </p>

                {item.kutipan && (
                  <div className="border-l-2 border-amber-400 pl-3 py-1 bg-amber-50/50 rounded-r-xl mb-4 text-xs italic text-gray-600">
                    &ldquo;{item.kutipan}&rdquo;
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-gray-100 mt-2">
                <span className="text-[11px] text-gray-400 mr-auto">
                  Urutan: <strong className="text-gray-700">{item.sort_order ?? 0}</strong>
                </span>
                <button
                  onClick={() => handleOpenEdit(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-green-50 hover:text-green-700 text-gray-600 text-xs font-semibold transition-colors"
                >
                  <Edit2 size={13} /> Edit Biografi
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                  title="Hapus Pendiri"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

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
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[500px] bg-white shadow-2xl flex flex-col transition-transform duration-250 ease-out ${
          drawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Form biografi pendiri"
      >
        {/* Sticky header */}
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {editingId ? 'Edit Biografi Pendiri' : 'Tambah Pendiri Baru'}
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              {editingId ? 'Perbarui data dan riwayat biografi' : 'Isi profil biografi pendiri pesantren'}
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
        <form id="pendiri-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {/* — Identitas Pendiri — */}
          <Section title="Identitas Pendiri" />

          <Field label="Nama Lengkap & Gelar Keagamaan" icon={User}>
            <input
              type="text"
              required
              value={formData.nama}
              onChange={(e) => set('nama', e.target.value)}
              placeholder="Contoh: KH. Ali Tamam bin Mu'abih. Abdul Mu'in"
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Gelar / Peran Utama" icon={Award}>
              <input
                type="text"
                value={formData.gelar}
                onChange={(e) => set('gelar', e.target.value)}
                placeholder="Pendiri & Pengasuh Utama"
                className={inputCls}
              />
            </Field>

            <Field label="Jabatan / Pembinaan" icon={Briefcase}>
              <input
                type="text"
                value={formData.jabatan}
                onChange={(e) => set('jabatan', e.target.value)}
                placeholder="Pengasuh PP Al-Fatich"
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Periode Kepemimpinan" icon={Calendar}>
              <input
                type="text"
                value={formData.periode}
                onChange={(e) => set('periode', e.target.value)}
                placeholder="Pendiri sejak 1988"
                className={inputCls}
              />
            </Field>

            <Field label="Asal / Tempat Tanggal Lahir" icon={MapPin}>
              <input
                type="text"
                value={formData.tempat_tanggal_lahir}
                onChange={(e) => set('tempat_tanggal_lahir', e.target.value)}
                placeholder="Tambak Osowilangun, Surabaya"
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Urutan Tampil" icon={LayoutList}>
              <input
                type="number"
                min={0}
                value={formData.sort_order}
                onChange={(e) => set('sort_order', Number(e.target.value))}
                className={inputCls}
              />
            </Field>

            <Field label="Status Tampil">
              <button
                type="button"
                onClick={() => set('aktif', !formData.aktif)}
                className={`mt-0.5 w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  formData.aktif
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-gray-50 border-gray-200 text-gray-500'
                }`}
              >
                <span>{formData.aktif ? 'Ditampilkan' : 'Disembunyikan'}</span>
                <span
                  className={`w-8 h-4 rounded-full relative transition-colors ${
                    formData.aktif ? 'bg-emerald-400' : 'bg-gray-300'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${
                      formData.aktif ? 'left-4' : 'left-0.5'
                    }`}
                  />
                </span>
              </button>
            </Field>
          </div>

          {/* — Foto Profil — */}
          <Section title="Foto / Avatar" />

          <Field label="URL Foto Profil" hint="bisa link eksternal atau /images/..." icon={ImageIcon}>
            <input
              type="text"
              value={formData.foto_url}
              onChange={(e) => set('foto_url', e.target.value)}
              placeholder="/images/pendiri-kh-ali-tamam.jpg"
              className={inputCls}
            />
          </Field>

          {/* — Biografi & Riwayat — */}
          <Section title="Biografi & Riwayat" />

          <Field label="Latar Belakang / Bio Singkat" icon={AlignLeft}>
            <textarea
              rows={4}
              value={formData.bio_singkat}
              onChange={(e) => set('bio_singkat', e.target.value)}
              placeholder="Uraian latar belakang masa kecil, asal usul, dan awal mula ketertarikan pada ilmu agama..."
              className={`${textareaCls} min-h-[90px] leading-relaxed`}
            />
          </Field>

          <Field label="Riwayat Pendidikan & Sanad Keilmuan" icon={BookOpen}>
            <textarea
              rows={3}
              value={formData.riwayat_pendidikan}
              onChange={(e) => set('riwayat_pendidikan', e.target.value)}
              placeholder="Pesantren tempat berguru, kitab-kitab yang didalami, dan sanad keilmuan..."
              className={`${textareaCls} min-h-[80px] leading-relaxed`}
            />
          </Field>

          {/* — Perjuangan & Visi — */}
          <Section title="Perjuangan & Visi" />

          <Field label="Kisah Perjuangan Mendirikan Pesantren" icon={HeartHandshake}>
            <textarea
              rows={4}
              value={formData.perjuangan}
              onChange={(e) => set('perjuangan', e.target.value)}
              placeholder="Kisah perintisan pondok pada tahun 1988 bersama santri awal, suka duka perjuangan dakwah..."
              className={`${textareaCls} min-h-[90px] leading-relaxed`}
            />
          </Field>

          <Field label="Visi & Komitmen Pendidikan" icon={Sparkles}>
            <textarea
              rows={3}
              value={formData.visi_misi}
              onChange={(e) => set('visi_misi', e.target.value)}
              placeholder="Komitmen beliau dalam menjaga tradisi salaf dan membekali santri menghadapi zaman..."
              className={`${textareaCls} min-h-[80px] leading-relaxed`}
            />
          </Field>

          {/* — Filosofi & Kutipan — */}
          <Section title="Filosofi & Kutipan" />

          <Field label="Kutipan / Motto Kepemimpinan" hint="kata mutiara" icon={Quote}>
            <textarea
              rows={3}
              value={formData.kutipan}
              onChange={(e) => set('kutipan', e.target.value)}
              placeholder="Tekun dalam Bertafaqquh fid-Din, Amanah dalam Berkhidmah dan Teguh dalam Perjuangan Agama dan Bangsa."
              className={`${textareaCls} min-h-[70px] leading-relaxed`}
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
            form="pendiri-form"
            disabled={saving}
            className="flex-1 btn-green inline-flex justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Menyimpan...
              </span>
            ) : (
              <>
                <Save size={15} /> {editingId ? 'Simpan Perubahan' : 'Tambah Pendiri'}
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
