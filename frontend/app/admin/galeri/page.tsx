'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import toast from 'react-hot-toast';
import {
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Edit,
  X,
  Eye,
  Video,
  Film,
  Tag,
  ExternalLink,
  Upload,
  Calendar,
  Check,
  Loader2,
  Play,
  Camera,
  RefreshCw,
  FolderOpen,
} from 'lucide-react';
import {
  fetchGaleri,
  createGaleri,
  updateGaleri,
  deleteGaleri,
  uploadMedia,
  getMediaUrl,
  getErrorMessage,
  GaleriItem,
} from '@/lib/api';
import { formatDateLong } from '@/lib/utils';

type GaleriForm = {
  judul: string;
  deskripsi: string;
  url: string;
  thumbnail: string;
  kategori: string;
  customKategori: string;
  tipe: GaleriItem['tipe'];
  tanggal: string;
};

const KATEGORI_OPTIONS = [
  'Kegiatan',
  'Wisuda',
  'Akademik',
  'Kajian',
  'Prestasi',
  'Fasilitas',
  'Sosial',
  'PSMB',
  'Lainnya',
];

const ALL = 'Semua';

const emptyForm = (): GaleriForm => ({
  judul: '',
  deskripsi: '',
  url: '',
  thumbnail: '',
  kategori: KATEGORI_OPTIONS[0],
  customKategori: '',
  tipe: 'foto',
  tanggal: new Date().toISOString().split('T')[0],
});

function getYouTubeVideoId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/);
  return match ? match[1] : null;
}

function getYouTubeEmbedUrl(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?autoplay=1` : null;
}

function getYouTubeThumbnail(url: string): string | null {
  const id = getYouTubeVideoId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

export default function AdminGaleriPage() {
  const [galeriList, setGaleriList] = useState<GaleriItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState(ALL);
  const [tipeFilter, setTipeFilter] = useState(ALL);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [previewItem, setPreviewItem] = useState<GaleriItem | null>(null);
  const [formData, setFormData] = useState<GaleriForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingThumbnail, setUploadingThumbnail] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchGaleri({ limit: 200 })
      .then((data) => {
        if (cancelled) return;
        setGaleriList(Array.isArray(data) ? data : []);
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

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData(emptyForm());
    setModalOpen(true);
  };

  const handleOpenEdit = (item: GaleriItem) => {
    setEditingId(item.id);
    const isStandardCat = KATEGORI_OPTIONS.includes(item.kategori);
    setFormData({
      judul: item.judul,
      deskripsi: item.deskripsi || '',
      url: item.url,
      thumbnail: item.thumbnail || '',
      kategori: isStandardCat ? item.kategori : 'Lainnya',
      customKategori: isStandardCat ? '' : item.kategori,
      tipe: item.tipe || 'foto',
      tanggal: item.tanggal ? item.tanggal.split('T')[0] : new Date().toISOString().split('T')[0],
    });
    setModalOpen(true);
  };

  const handleDelete = async (id: number, judul: string) => {
    if (!confirm(`Hapus dokumentasi "${judul}" dari galeri?`)) return;
    try {
      await deleteGaleri(id);
      toast.success('Item galeri berhasil dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus item galeri'));
    }
  };

  // Upload Foto Media Utama
  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({
          ...prev,
          url: res.url,
          thumbnail: prev.tipe === 'foto' ? res.url : prev.thumbnail,
        }));
        toast.success('Foto berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah foto'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  // Upload Thumbnail Video
  const handleUploadThumbnail = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingThumbnail(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, thumbnail: res.url }));
        toast.success('Thumbnail video berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah thumbnail'));
    } finally {
      setUploadingThumbnail(false);
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = '';
    }
  };

  // Auto-detect YouTube thumbnail jika user menginput link YouTube
  const handleVideoUrlChange = (val: string) => {
    const autoThumb = getYouTubeThumbnail(val);
    setFormData((prev) => ({
      ...prev,
      url: val,
      thumbnail: !prev.thumbnail && autoThumb ? autoThumb : prev.thumbnail,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim()) {
      toast.error('Judul dokumentasi wajib diisi');
      return;
    }
    if (!formData.url.trim()) {
      toast.error('URL atau file foto/video wajib diisi');
      return;
    }

    const finalKategori =
      formData.kategori === 'Lainnya' && formData.customKategori.trim()
        ? formData.customKategori.trim()
        : formData.kategori;

    const payload = {
      judul: formData.judul.trim(),
      deskripsi: formData.deskripsi.trim() || undefined,
      url: formData.url.trim(),
      thumbnail: formData.thumbnail.trim() || (formData.tipe === 'foto' ? formData.url.trim() : undefined),
      kategori: finalKategori,
      tipe: formData.tipe,
      tanggal: formData.tanggal || undefined,
    };

    setSaving(true);
    try {
      if (editingId) {
        await updateGaleri(editingId, payload);
        toast.success('Dokumentasi galeri berhasil diperbarui');
      } else {
        await createGaleri(payload);
        toast.success('Dokumentasi baru berhasil ditambahkan');
      }
      setModalOpen(false);
      setFormData(emptyForm());
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan dokumentasi galeri'));
    } finally {
      setSaving(false);
    }
  };

  // Filter Kategori
  const kategoriFilters = useMemo(() => {
    const unique = Array.from(new Set(galeriList.map((g) => g.kategori).filter(Boolean)));
    return [ALL, ...unique];
  }, [galeriList]);

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase();
    return galeriList.filter((g) => {
      const matchKategori = kategoriFilter === ALL || g.kategori === kategoriFilter;
      const matchTipe = tipeFilter === ALL || (g.tipe || 'foto').toLowerCase() === tipeFilter.toLowerCase();
      const matchSearch =
        g.judul.toLowerCase().includes(keyword) ||
        (g.deskripsi && g.deskripsi.toLowerCase().includes(keyword));
      return matchKategori && matchTipe && matchSearch;
    });
  }, [galeriList, kategoriFilter, tipeFilter, search]);

  const stats = [
    { label: 'Total Item', value: galeriList.length, icon: FolderOpen, bg: 'bg-[#EBF3EE]', text: 'text-[#0A2E1C]' },
    { label: 'Koleksi Foto', value: galeriList.filter((g) => g.tipe === 'foto').length, icon: ImageIcon, bg: 'bg-[#EBF3EE]', text: 'text-[#169645]' },
    { label: 'Koleksi Video', value: galeriList.filter((g) => g.tipe === 'video').length, icon: Film, bg: 'bg-[#EBF3EE]', text: 'text-[#169645]' },
    { label: 'Kategori Aktif', value: Math.max(0, kategoriFilters.length - 1), icon: Tag, bg: 'bg-[#EBF3EE]', text: 'text-[#52665A]' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in pb-12">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
            Galeri Kegiatan & Dokumentasi
          </h1>
          <p className="text-xs text-[#52665A] mt-1">
            Kelola arsip dokumentasi foto dan video kegiatan, wisuda, kajian, dan fasilitas santri PP Al-Fatich.
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-5 py-2.5 rounded-xl bg-[#169645] hover:bg-[#0A2E1C] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 hover:scale-[1.02]"
        >
          <Plus size={16} /> Tambah Dokumentasi
        </button>
      </div>

      {/* ── Stats Bar ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex items-center gap-3.5 transition-all hover:border-[#169645]/30"
            >
              <div className={`w-11 h-11 rounded-xl ${stat.bg} ${stat.text} flex items-center justify-center border border-[#D5E3DA]`}>
                <Icon size={20} />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#52665A]">{stat.label}</p>
                <p className="text-xl font-black text-gray-900 leading-tight">{stat.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Filter Bar ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari dokumentasi berdasarkan judul atau deskripsi..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>

        {/* Tipe Filter Buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="flex gap-1 p-1 bg-[#F4F8F5] border border-[#D5E3DA] rounded-xl w-full md:w-auto">
            {['Semua', 'Foto', 'Video'].map((t) => (
              <button
                key={t}
                onClick={() => setTipeFilter(t)}
                className={`flex-1 md:flex-initial px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  tipeFilter === t
                    ? 'bg-[#169645] text-white shadow-xs'
                    : 'text-[#52665A] hover:text-[#0A2E1C]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Kategori Select */}
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:border-[#169645] text-[#0F1713] font-semibold"
          >
            {kategoriFilters.map((k) => (
              <option key={k} value={k}>
                {k === ALL ? 'Semua Kategori' : k}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ── Error Message ── */}
      {loadError && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs p-4 flex items-center justify-between gap-4">
          <span>{loadError}</span>
          <button onClick={reload} className="font-bold underline flex items-center gap-1">
            <RefreshCw size={12} /> Coba lagi
          </button>
        </div>
      )}

      {/* ── Gallery Cards Grid ── */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-white rounded-3xl border border-gray-100 p-3 space-y-3 animate-pulse">
              <div className="h-44 bg-gray-200 rounded-2xl" />
              <div className="h-4 bg-gray-200 rounded w-1/3" />
              <div className="h-4 bg-gray-200 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-200 p-8">
          <ImageIcon size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="text-sm font-bold text-gray-800">
            {galeriList.length === 0 ? 'Belum ada dokumentasi galeri' : 'Tidak ada hasil yang cocok'}
          </p>
          <p className="text-xs text-[#52665A] mt-1 max-w-sm mx-auto">
            {galeriList.length === 0
              ? 'Mulai dokumentasikan kegiatan santri dengan mengklik tombol "Tambah Dokumentasi".'
              : 'Coba ubah kata kunci pencarian atau reset filter kategori/tipe.'}
          </p>
          {galeriList.length === 0 && (
            <button
              onClick={handleOpenAdd}
              className="mt-4 px-4 py-2 rounded-xl bg-[#169645] text-white text-xs font-bold hover:bg-[#0A2E1C] transition-colors inline-flex items-center gap-1.5"
            >
              <Plus size={14} /> Tambah Dokumentasi Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => {
            const displayImg = getMediaUrl(item.thumbnail || item.url);
            const dateValue = item.tanggal ?? item.created_at;

            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail Container */}
                  <div className="relative h-48 bg-[#0A2E1C] overflow-hidden">
                    {displayImg ? (
                      <img
                        src={displayImg}
                        alt={item.judul}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30">
                        {item.tipe === 'video' ? <Video size={48} /> : <ImageIcon size={48} />}
                      </div>
                    )}

                    {/* Badge Tipe */}
                    <div
                      className={`absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm ${
                        item.tipe === 'video'
                          ? 'bg-[#0A2E1C] text-[#EBF3EE] border border-white/20'
                          : 'bg-[#169645] text-white'
                      }`}
                    >
                      {item.tipe === 'video' ? <Video size={11} /> : <ImageIcon size={11} />}
                      {item.tipe === 'video' ? 'VIDEO' : 'FOTO'}
                    </div>

                    {/* Overlay Action Buttons */}
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        onClick={() => setPreviewItem(item)}
                        className="w-9 h-9 rounded-full bg-white text-gray-800 hover:bg-[#EBF3EE] hover:text-[#169645] flex items-center justify-center shadow-lg transition-transform hover:scale-110"
                        title="Pratinjau Media"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(item)}
                        className="w-9 h-9 rounded-full bg-white text-gray-800 hover:bg-[#EBF3EE] hover:text-[#169645] flex items-center justify-center shadow-lg transition-transform hover:scale-110"
                        title="Edit Data"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id, item.judul)}
                        className="w-9 h-9 rounded-full bg-red-600 text-white hover:bg-red-700 flex items-center justify-center shadow-lg transition-transform hover:scale-110"
                        title="Hapus"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Card Content */}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-bold text-[#0A2E1C] bg-[#EBF3EE] border border-[#D5E3DA] px-2.5 py-0.5 rounded-full uppercase">
                        {item.kategori}
                      </span>
                      {dateValue && (
                        <span className="text-[11px] text-[#52665A] flex items-center gap-1">
                          <Calendar size={11} />
                          {formatDateLong(dateValue)}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-gray-900 text-sm sm:text-base line-clamp-1 leading-snug group-hover:text-[#169645] transition-colors">
                      {item.judul}
                    </h3>
                    {item.deskripsi && (
                      <p className="text-xs text-[#52665A] mt-1.5 line-clamp-2 leading-relaxed">
                        {item.deskripsi}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Footer Quick Links */}
                <div className="px-5 py-3 border-t border-gray-100 bg-[#F4F8F5]/60 flex items-center justify-between text-xs">
                  <span className="text-[#52665A] text-[11px]">ID #{item.id}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpenEdit(item)}
                      className="font-bold text-[#169645] hover:underline text-[11px]"
                    >
                      Edit
                    </button>
                    <span className="text-gray-300">•</span>
                    <button
                      onClick={() => handleDelete(item.id, item.judul)}
                      className="font-bold text-red-600 hover:underline text-[11px]"
                    >
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          MODAL TAMBAH & EDIT GALERI (Konsisten dengan Standar Modal Admin)
         ═════════════════════════════════════════════════════════════════════════ */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl relative max-h-[92vh] overflow-y-auto border border-gray-100"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 mb-5 border-b border-gray-100">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#EBF3EE] text-[#0A2E1C] border border-[#D5E3DA] flex items-center justify-center shrink-0 shadow-xs">
                  {formData.tipe === 'video' ? <Video size={20} /> : <Camera size={20} />}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 tracking-tight">
                    {editingId ? 'Edit Dokumentasi Galeri' : 'Tambah Dokumentasi Baru'}
                  </h3>
                  <p className="text-xs text-[#52665A] mt-0.5">
                    {editingId
                      ? 'Perbarui data foto/video dokumentasi kegiatan pondok.'
                      : 'Unggah file atau masukkan tautan dokumentasi kegiatan santri.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup"
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 1. Tipe Media Switcher (Pill Selector) */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Tipe Media Dokumentasi *
                </label>
                <div className="grid grid-cols-2 gap-3 p-1.5 bg-[#F4F8F5] border border-[#D5E3DA] rounded-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        tipe: 'foto',
                        thumbnail: prev.thumbnail || prev.url,
                      }));
                    }}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      formData.tipe === 'foto'
                        ? 'bg-white text-[#0A2E1C] shadow-sm border border-[#D5E3DA]'
                        : 'text-[#52665A] hover:text-[#0A2E1C]'
                    }`}
                  >
                    <Camera size={16} className={formData.tipe === 'foto' ? 'text-[#169645]' : ''} />
                    Dokumentasi Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({
                        ...prev,
                        tipe: 'video',
                      }));
                    }}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      formData.tipe === 'video'
                        ? 'bg-white text-[#0A2E1C] shadow-sm border border-[#D5E3DA]'
                        : 'text-[#52665A] hover:text-[#0A2E1C]'
                    }`}
                  >
                    <Video size={16} className={formData.tipe === 'video' ? 'text-[#169645]' : ''} />
                    Dokumentasi Video
                  </button>
                </div>
              </div>

              {/* 2. Judul Dokumentasi */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Judul Dokumentasi *
                </label>
                <input
                  type="text"
                  required
                  maxLength={150}
                  value={formData.judul}
                  onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                  placeholder="Contoh: Haflah Khotmil Qur'an & Wisuda Santri 2026"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
                />
              </div>

              {/* 3. Kategori & Tanggal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Kategori *
                  </label>
                  <select
                    value={formData.kategori}
                    onChange={(e) => setFormData({ ...formData, kategori: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
                  >
                    {KATEGORI_OPTIONS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Tanggal Kegiatan
                  </label>
                  <input
                    type="date"
                    value={formData.tanggal}
                    onChange={(e) => setFormData({ ...formData, tanggal: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
                  />
                </div>
              </div>

              {/* Custom Category Input if "Lainnya" */}
              {formData.kategori === 'Lainnya' && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                    Tuliskan Nama Kategori Kustom
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.customKategori}
                    onChange={(e) => setFormData({ ...formData, customKategori: e.target.value })}
                    placeholder="Misal: Rihlah Ilmiah / Khutbatul Arsy"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645]"
                  />
                </div>
              )}

              {/* 4. Media Area (Upload Foto vs URL Video) */}
              <div className="p-4 rounded-2xl bg-[#F4F8F5] border border-[#D5E3DA] space-y-4">
                {formData.tipe === 'foto' ? (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                        File Foto / Gambar *
                      </label>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="text-xs font-bold text-[#169645] hover:text-[#0A2E1C] flex items-center gap-1"
                      >
                        {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                        {uploading ? 'Mengunggah...' : 'Pilih File Komputer'}
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleUploadFile}
                      className="hidden"
                    />

                    {formData.url ? (
                      <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-white p-3 flex flex-col sm:flex-row items-center gap-4">
                        <img
                          src={getMediaUrl(formData.url)}
                          alt="Pratinjau Foto"
                          className="w-32 h-24 object-cover rounded-xl border border-gray-100 shrink-0"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                        <div className="flex-1 min-w-0 text-xs">
                          <p className="font-bold text-gray-800 truncate">{formData.url}</p>
                          <p className="text-[#52665A] text-[11px] mt-0.5">
                            Foto siap disimpan. Anda dapat menggantinya dengan upload baru atau ketik tautan di bawah.
                          </p>
                          <div className="mt-2.5 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="text-xs font-bold text-[#169645] hover:underline"
                            >
                              Ganti Foto
                            </button>
                            <span className="text-gray-300">•</span>
                            <button
                              type="button"
                              onClick={() => setFormData({ ...formData, url: '', thumbnail: '' })}
                              className="text-xs font-bold text-red-600 hover:underline"
                            >
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-[#D5E3DA] hover:border-[#169645] bg-white rounded-2xl p-6 text-center cursor-pointer transition-colors group"
                      >
                        <div className="w-12 h-12 rounded-full bg-[#EBF3EE] text-[#169645] flex items-center justify-center mx-auto mb-2 group-hover:scale-105 transition-transform">
                          {uploading ? <Loader2 size={24} className="animate-spin" /> : <Upload size={24} />}
                        </div>
                        <p className="text-xs font-bold text-gray-800">
                          {uploading ? 'Mengunggah foto...' : 'Klik untuk Unggah Foto dari Perangkat'}
                        </p>
                        <p className="text-[11px] text-[#52665A] mt-0.5">Format JPG, PNG, WEBP hingga 10MB</p>
                      </div>
                    )}

                    {/* Atau input URL Langsung */}
                    <div className="mt-3">
                      <label className="block text-[11px] font-semibold text-[#52665A] mb-1">
                        Atau masukkan URL gambar langsung (CDN/External):
                      </label>
                      <input
                        type="text"
                        value={formData.url}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            url: e.target.value,
                            thumbnail: e.target.value,
                          })
                        }
                        placeholder="https://... atau /uploads/..."
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#169645] bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Input URL Video */}
                    <div>
                      <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-1.5">
                        Tautan Video (YouTube / MP4) *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.url}
                        onChange={(e) => handleVideoUrlChange(e.target.value)}
                        placeholder="Contoh: https://www.youtube.com/watch?v=... atau https://youtu.be/..."
                        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645] bg-white"
                      />
                      <p className="text-[11px] text-[#52665A] mt-1">
                        Mendukung tautan video YouTube standar, shorts, atau file MP4 eksternal.
                      </p>
                    </div>

                    {/* Thumbnail Video */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                          Foto Sampul / Thumbnail Video (Disarankan)
                        </label>
                        <button
                          type="button"
                          onClick={() => thumbnailInputRef.current?.click()}
                          disabled={uploadingThumbnail}
                          className="text-xs font-bold text-[#169645] hover:text-[#0A2E1C] flex items-center gap-1"
                        >
                          {uploadingThumbnail ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                          {uploadingThumbnail ? 'Mengunggah...' : 'Upload Sampul'}
                        </button>
                      </div>

                      <input
                        ref={thumbnailInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadThumbnail}
                        className="hidden"
                      />

                      <input
                        type="text"
                        value={formData.thumbnail}
                        onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                        placeholder="Tautan gambar sampul video (otomatis diambil jika YouTube)"
                        className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#169645] bg-white"
                      />

                      {formData.thumbnail && (
                        <div className="mt-2 relative rounded-xl overflow-hidden border border-gray-200 h-24 w-40 bg-black">
                          <img
                            src={getMediaUrl(formData.thumbnail)}
                            alt="Sampul Video"
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 5. Deskripsi Singkat */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Deskripsi / Keterangan Dokumentasi (Opsional)
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={formData.deskripsi}
                  onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                  placeholder="Ceritakan momen singkat dari dokumentasi ini, nama tokoh, lokasi, atau rangkaian acara..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#169645] focus:ring-2 focus:ring-[#169645]/15 transition-all"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-[#52665A] hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading || uploadingThumbnail}
                  className="px-6 py-2.5 rounded-xl bg-[#169645] hover:bg-[#0A2E1C] text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      {editingId ? 'Simpan Perubahan' : 'Tambahkan ke Galeri'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════════════════
          MODAL PREVIEW LIGHTBOX ADMIN
         ═════════════════════════════════════════════════════════════════════════ */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fade-in"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setPreviewItem(null)}
              aria-label="Tutup"
              className="absolute top-4 right-4 z-20 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
            >
              <X size={18} />
            </button>

            <div className="w-full bg-black aspect-video flex items-center justify-center relative overflow-hidden">
              {previewItem.tipe === 'video' ? (
                (() => {
                  const embed = getYouTubeEmbedUrl(previewItem.url);
                  if (embed) {
                    return (
                      <iframe
                        src={embed}
                        title={previewItem.judul}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        className="w-full h-full border-0"
                      />
                    );
                  }
                  return (
                    <div className="text-center p-6 space-y-3">
                      <Play size={48} className="mx-auto text-[#169645]" />
                      <p className="text-white font-medium text-sm">Dokumentasi Video</p>
                      <a
                        href={previewItem.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#169645] text-white text-xs font-bold hover:bg-[#0A2E1C]"
                      >
                        Buka Video di Tab Baru <ExternalLink size={13} />
                      </a>
                    </div>
                  );
                })()
              ) : (
                <img
                  src={getMediaUrl(previewItem.url || previewItem.thumbnail)}
                  alt={previewItem.judul}
                  className="w-full h-full object-contain"
                />
              )}
            </div>

            <div className="p-6">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-xs font-bold text-[#0A2E1C] bg-[#EBF3EE] border border-[#D5E3DA] px-2.5 py-0.5 rounded-full uppercase">
                  {previewItem.kategori}
                </span>
                {previewItem.tanggal && (
                  <span className="text-xs text-[#52665A]">
                    {formatDateLong(previewItem.tanggal)}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">{previewItem.judul}</h3>
              {previewItem.deskripsi && (
                <p className="text-sm text-[#52665A] leading-relaxed">{previewItem.deskripsi}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}