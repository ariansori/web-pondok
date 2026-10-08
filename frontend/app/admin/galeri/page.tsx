'use client';

import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
  Eye,
  Video,
  Film,
  Tag,
  ExternalLink,
} from 'lucide-react';
import { fetchGaleri, createGaleri, deleteGaleri, getErrorMessage, GaleriItem } from '@/lib/api';
import { formatDateLong } from '@/lib/utils';

type GaleriForm = {
  judul: string;
  deskripsi: string;
  url: string;
  thumbnail: string;
  kategori: string;
  tipe: GaleriItem['tipe'];
};

const KATEGORI_OPTIONS = ['Kegiatan', 'Wisuda', 'Fasilitas', 'Kajian', 'PSMB', 'Lainnya'];
const TIPE_OPTIONS: { value: GaleriItem['tipe']; label: string }[] = [
  { value: 'foto', label: 'Foto' },
  { value: 'video', label: 'Video' },
];
const ALL = 'Semua';

const emptyForm = (): GaleriForm => ({
  judul: '',
  deskripsi: '',
  url: '',
  thumbnail: '',
  kategori: KATEGORI_OPTIONS[0],
  tipe: 'foto',
});

export default function AdminGaleriPage() {
  const [galeriList, setGaleriList] = useState<GaleriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState(ALL);
  const [modalOpen, setModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<GaleriItem | null>(null);
  const [formData, setFormData] = useState<GaleriForm>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Fetch lewat .then() di dalam effect; reload() menaikkan reloadKey untuk mengambil ulang dari server.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchGaleri({ limit: 200 })
      .then((data) => {
        if (cancelled) return;
        setGaleriList(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat galeri'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Tutup modal dengan Escape
  useEffect(() => {
    if (!modalOpen && !previewItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalOpen(false);
        setPreviewItem(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, previewItem]);

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus item galeri ini?')) return;
    try {
      await deleteGaleri(id);
      toast.success('Item galeri dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus item galeri'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.url.trim()) return;

    setSaving(true);
    try {
      await createGaleri({ ...formData, thumbnail: formData.thumbnail || undefined });
      toast.success('Item galeri ditambahkan');
      setModalOpen(false);
      setFormData(emptyForm());
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan item galeri'));
    } finally {
      setSaving(false);
    }
  };

  // Filter kategori mengikuti data yang ada
  const kategoriFilters = useMemo(() => [ALL, ...new Set(galeriList.map((g) => g.kategori))], [galeriList]);

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase();
    return galeriList.filter(
      (g) => (kategoriFilter === ALL || g.kategori === kategoriFilter) && g.judul.toLowerCase().includes(keyword),
    );
  }, [galeriList, kategoriFilter, search]);

  // Class Tailwind ditulis utuh (bukan `bg-${color}-100`) supaya ikut terbentuk saat build
  const stats = [
    { label: 'Total Item', value: galeriList.length, icon: ImageIcon, bg: 'bg-green-100', text: 'text-green-700' },
    { label: 'Foto', value: galeriList.filter((g) => g.tipe === 'foto').length, icon: ImageIcon, bg: 'bg-blue-100', text: 'text-blue-700' },
    { label: 'Video', value: galeriList.filter((g) => g.tipe === 'video').length, icon: Film, bg: 'bg-purple-100', text: 'text-purple-700' },
    { label: 'Kategori Aktif', value: kategoriFilters.length - 1, icon: Tag, bg: 'bg-amber-100', text: 'text-amber-700' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-playfair)' }}>
            Galeri Kegiatan & Dokumentasi
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Kelola dokumentasi foto dan video kegiatan Pondok Pesantren Al-Fatich.
          </p>
        </div>
        <button
          onClick={() => {
            setFormData(emptyForm());
            setModalOpen(true);
          }}
          className="px-5 py-2.5 rounded-2xl bg-green-700 hover:bg-green-800 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
        >
          <Plus size={16} /> Tambah Dokumentasi
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul galeri..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-green-600"
          />
        </div>
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          {kategoriFilters.map((k) => (
            <button
              key={k}
              onClick={() => setKategoriFilter(k)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${kategoriFilter === k ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3">
              <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                <Icon size={18} className={stat.text} />
              </div>
              <div>
                <p className="text-xs text-gray-500">{stat.label}</p>
                <p className="text-xl font-bold text-gray-900">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {loadError && (
        <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-3 flex items-center justify-between gap-4">
          <span>{loadError}</span>
          <button onClick={reload} className="font-bold underline">
            Coba lagi
          </button>
        </div>
      )}

      {/* Gallery Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((item) => {
          const dateValue = item.tanggal ?? item.created_at;
          return (
            <div key={item.id} className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden group">
              {/* Thumbnail */}
              <div className="relative h-48 bg-gray-100 overflow-hidden">
                {item.thumbnail ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.thumbnail}
                    alt={item.judul}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300">
                    {item.tipe === 'video' ? <Video size={48} /> : <ImageIcon size={48} />}
                  </div>
                )}
                {/* Tipe Badge */}
                <div
                  className={`absolute top-3 left-3 px-2 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 ${item.tipe === 'video' ? 'bg-purple-600 text-white' : 'bg-green-600 text-white'
                    }`}
                >
                  {item.tipe === 'video' ? <Video size={10} /> : <ImageIcon size={10} />}
                  {item.tipe === 'video' ? 'VIDEO' : 'FOTO'}
                </div>
                {/* Overlay Actions */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 group-focus-within:bg-black/40 transition-all duration-300 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                  <button
                    onClick={() => setPreviewItem(item)}
                    className="p-2.5 rounded-full bg-white/90 text-gray-800 hover:bg-white shadow-lg"
                    title="Preview"
                    aria-label={`Preview ${item.judul}`}
                  >
                    <Eye size={16} />
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-full bg-white/90 text-gray-800 hover:bg-white shadow-lg"
                    title="Buka URL"
                    aria-label={`Buka ${item.judul}`}
                  >
                    <ExternalLink size={16} />
                  </a>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2.5 rounded-full bg-red-500 text-white hover:bg-red-600 shadow-lg"
                    title="Hapus"
                    aria-label={`Hapus ${item.judul}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {/* Info */}
              <div className="p-4">
                <span className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-0.5 rounded-full">
                  {item.kategori}
                </span>
                <h3 className="font-bold text-gray-900 text-sm mt-2 line-clamp-1">{item.judul}</h3>
                {item.deskripsi && <p className="text-xs text-gray-500 mt-1 line-clamp-2">{item.deskripsi}</p>}
                {dateValue && <p className="text-[11px] text-gray-400 mt-2">{formatDateLong(dateValue)}</p>}
              </div>
            </div>
          );
        })}
      </div>

      {!loading && filtered.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <ImageIcon size={48} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm font-semibold">
            {loadError
              ? 'Data tidak dapat ditampilkan'
              : galeriList.length === 0
                ? 'Belum ada item galeri'
                : 'Tidak ada item yang sesuai filter'}
          </p>
          {galeriList.length === 0 && !loadError && (
            <p className="text-xs mt-1">Klik tombol &ldquo;Tambah Dokumentasi&rdquo; untuk menambahkan konten baru.</p>
          )}
        </div>
      )}
      {loading && <div className="text-center py-16 text-gray-400 text-sm">Memuat galeri...</div>}

      {/* ── Modal Add Galeri ── */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-gray-100">
              <h3 className="text-xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-playfair)' }}>
                Tambah Dokumentasi Baru
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="p-1 rounded-full text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Judul Dokumentasi *</label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  placeholder="Mis: Wisuda Santri Tahfizh 2026"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Kategori</label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-green-600"
                  >
                    {KATEGORI_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Tipe Media</label>
                  <select
                    value={formData.tipe}
                    onChange={(e) => setFormData({ ...formData, tipe: e.target.value as GaleriItem['tipe'] })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-green-600"
                  >
                    {TIPE_OPTIONS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">URL Foto/Video *</label>
                <input
                  type="url"
                  required
                  pattern="https?://.+"
                  title="URL harus diawali http:// atau https://"
                  value={formData.url}
                  onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                  placeholder="https://... (URL gambar atau YouTube)"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  URL Thumbnail {formData.tipe === 'video' ? '(disarankan untuk video)' : '(Opsional)'}
                </label>
                <input
                  type="url"
                  pattern="https?://.+"
                  title="URL harus diawali http:// atau https://"
                  value={formData.thumbnail}
                  onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                  placeholder="https://... (URL gambar thumbnail preview)"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
                />
                {formData.thumbnail && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formData.thumbnail}
                    alt="preview"
                    className="mt-2 h-24 w-full object-cover rounded-xl border border-gray-100"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Deskripsi Singkat</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  placeholder="Keterangan singkat tentang dokumentasi ini..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving ? 'Menyimpan...' : 'Simpan ke Galeri'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Preview Modal ── */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={() => setPreviewItem(null)}
        >
          <div className="relative max-w-3xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewItem(null)}
              aria-label="Tutup"
              className="absolute -top-10 right-0 text-white/70 hover:text-white"
            >
              <X size={24} />
            </button>
            {previewItem.tipe === 'video' ? (
              <div className="aspect-video bg-black rounded-2xl flex flex-col items-center justify-center gap-4 text-white/70">
                <Video size={64} />
                <a
                  href={previewItem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-bold flex items-center gap-2"
                >
                  <ExternalLink size={16} /> Tonton Video
                </a>
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewItem.url}
                alt={previewItem.judul}
                className="w-full rounded-2xl max-h-[75vh] object-contain shadow-2xl"
              />
            )}
            <div className="mt-3 text-center text-white">
              <p className="font-bold">{previewItem.judul}</p>
              {previewItem.deskripsi && <p className="text-sm text-white/70 mt-1">{previewItem.deskripsi}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}