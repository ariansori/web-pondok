'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  Clock,
  Plus,
  Trash2,
  Edit2,
  X,
  Save,
  Calendar,
  Upload,
  Image as ImageIcon,
  FileText,
  BookOpen,
  Search,
  Tag,
  ArrowUpDown,
  AlignLeft,
  Link as LinkIcon,
  Sparkles,
  History,
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Heading3,
} from 'lucide-react';
import { FormattedText } from '@/components/ui/FormattedText';
import {
  fetchSejarah,
  createSejarah,
  updateSejarah,
  deleteSejarah,
  fetchProfil,
  updateProfil,
  uploadMedia,
  getMediaUrl,
  getErrorMessage,
  SejarahItem,
} from '@/lib/api';

type SejarahForm = {
  tahun: number;
  judul: string;
  deskripsi: string;
  sort_order: number;
  foto_url: string;
};

const emptyForm = (): SejarahForm => ({
  tahun: new Date().getFullYear(),
  judul: '',
  deskripsi: '',
  sort_order: 0,
  foto_url: '',
});

/* ── Reusable Field Wrapper ── */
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

/* ── Section Divider inside Drawer ── */
function SectionTitle({ title }: { title: string }) {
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

export default function AdminSejarahPage() {
  const [activeTab, setActiveTab] = useState<'milestone' | 'profil'>('milestone');
  const [sejarahList, setSejarahList] = useState<SejarahItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');

  // Profil Sejarah State
  const [deskripsiUtama, setDeskripsiUtama] = useState('');
  const [deskripsiView, setDeskripsiView] = useState<'edit' | 'preview'>('edit');
  const deskripsiTextareaRef = useRef<HTMLTextAreaElement>(null);
  const [fotoUtama, setFotoUtama] = useState('');
  const [ebookUrl, setEbookUrl] = useState('');
  const [savingProfil, setSavingProfil] = useState(false);
  const [uploadingFotoUtama, setUploadingFotoUtama] = useState(false);
  const [fotoUtamaMode, setFotoUtamaMode] = useState<'upload' | 'url'>('upload');
  const fileInputFotoUtamaRef = useRef<HTMLInputElement>(null);

  // Helper untuk menyisipkan formatting ke textarea deskripsi
  const insertFormat = (prefix: string, suffix = '', defaultPlaceholder = 'teks') => {
    const el = deskripsiTextareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = deskripsiUtama.substring(start, end);
    const content = selected || defaultPlaceholder;
    const toInsert = `${prefix}${content}${suffix}`;
    const updated = deskripsiUtama.substring(0, start) + toInsert + deskripsiUtama.substring(end);
    setDeskripsiUtama(updated);

    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + content.length);
    }, 0);
  };

  // Milestone Drawer State
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<SejarahForm>(emptyForm());
  const [savingMilestone, setSavingMilestone] = useState(false);
  const [uploadingMilestoneFoto, setUploadingMilestoneFoto] = useState(false);
  const [milestoneFotoMode, setMilestoneFotoMode] = useState<'upload' | 'url'>('upload');
  const fileInputMilestoneRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  const closeDrawer = () => {
    setDrawerOpen(false);
    setEditingId(null);
    setFormData(emptyForm());
  };

  // Fetch Data
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchSejarah(), fetchProfil()])
      .then(([sejarahData, profilData]) => {
        if (cancelled) return;
        setSejarahList(sejarahData || []);
        if (profilData) {
          setDeskripsiUtama(profilData.sejarah_deskripsi || '');
          setFotoUtama(profilData.sejarah_foto || '');
          setEbookUrl(profilData.sejarah_ebook_url || '');
        }
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat data sejarah'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Drawer ESC Key Handler
  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Filtered Sejarah List
  const filteredSejarah = useMemo(() => {
    if (!search.trim()) return sejarahList;
    const q = search.toLowerCase();
    return sejarahList.filter(
      (item) =>
        item.judul.toLowerCase().includes(q) ||
        String(item.tahun).includes(q) ||
        (item.deskripsi && item.deskripsi.toLowerCase().includes(q))
    );
  }, [sejarahList, search]);

  // Handle Save Profil Sejarah
  const handleSaveProfil = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfil(true);
    try {
      await updateProfil({
        sejarah_deskripsi: deskripsiUtama,
        sejarah_foto: fotoUtama,
        sejarah_ebook_url: ebookUrl,
      });
      toast.success('Narasi dan foto profil sejarah berhasil disimpan');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan profil'));
    } finally {
      setSavingProfil(false);
    }
  };

  // Handle Upload Foto Utama
  const handleUploadFotoUtama = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFotoUtama(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFotoUtama(res.url);
        toast.success('Foto sampul berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah foto'));
    } finally {
      setUploadingFotoUtama(false);
      if (fileInputFotoUtamaRef.current) fileInputFotoUtamaRef.current.value = '';
    }
  };

  // Handle Upload Foto Milestone
  const handleUploadFotoMilestone = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMilestoneFoto(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFormData((prev) => ({ ...prev, foto_url: res.url }));
        toast.success('Foto milestone berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah foto milestone'));
    } finally {
      setUploadingMilestoneFoto(false);
      if (fileInputMilestoneRef.current) fileInputMilestoneRef.current.value = '';
    }
  };

  const handleEditMilestone = (item: SejarahItem) => {
    setEditingId(item.id);
    setFormData({
      tahun: item.tahun,
      judul: item.judul,
      deskripsi: item.deskripsi || '',
      sort_order: item.sort_order || 0,
      foto_url: item.foto_url || '',
    });
    setMilestoneFotoMode(item.foto_url && !item.foto_url.startsWith('/uploads/') ? 'url' : 'upload');
    setDrawerOpen(true);
  };

  const handleDeleteMilestone = async (id: number) => {
    if (!confirm('Hapus milestone sejarah ini? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await deleteSejarah(id);
      toast.success('Milestone sejarah berhasil dihapus');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus milestone'));
    }
  };

  const handleSubmitMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.judul.trim() || !formData.tahun) {
      toast.error('Tahun dan judul wajib diisi');
      return;
    }

    setSavingMilestone(true);
    try {
      if (editingId) {
        await updateSejarah(editingId, formData);
        toast.success('Milestone sejarah berhasil diperbarui');
      } else {
        await createSejarah(formData);
        toast.success('Milestone baru berhasil ditambahkan');
      }
      closeDrawer();
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan milestone'));
    } finally {
      setSavingMilestone(false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-fade-in pb-16">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-green-700 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <History size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
              Kelola Sejarah Pesantren
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Kelola narasi pengantar, foto dokumentasi, dan linimasa perjalanan santri sejak 1988.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'milestone' && (
            <button
              onClick={() => {
                setEditingId(null);
                setFormData(emptyForm());
                setDrawerOpen(true);
              }}
              className="btn-green inline-flex items-center gap-2 text-xs shadow-sm"
            >
              <Plus size={15} /> Tambah Milestone
            </button>
          )}
        </div>
      </div>

      {/* ── Navigation Tabs ── */}
      <div className="flex items-center gap-2 p-1.5 bg-gray-100 rounded-2xl w-fit border border-gray-200/60">
        <button
          onClick={() => setActiveTab('milestone')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'milestone'
              ? 'bg-white text-emerald-800 shadow-sm font-bold'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <Calendar size={14} className={activeTab === 'milestone' ? 'text-emerald-600' : 'text-gray-400'} />
          Linimasa Milestone ({sejarahList.length})
        </button>
        <button
          onClick={() => setActiveTab('profil')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            activeTab === 'profil'
              ? 'bg-white text-emerald-800 shadow-sm font-bold'
              : 'text-gray-500 hover:text-gray-900'
          }`}
        >
          <FileText size={14} className={activeTab === 'profil' ? 'text-emerald-600' : 'text-gray-400'} />
          Narasi & Foto Utama
        </button>
      </div>

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* TAB 1: MILESTONE LINIMASA                                    */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {activeTab === 'milestone' && (
        <div className="space-y-6">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-gray-500">Total Milestone</span>
                <div className="text-2xl font-bold text-gray-900 mt-0.5">{sejarahList.length}</div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <Calendar size={18} />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-gray-500">Tahun Perjalanan</span>
                <div className="text-2xl font-bold text-gray-900 mt-0.5">
                  {sejarahList.length > 0
                    ? `${Math.min(...sejarahList.map((s) => s.tahun))} - ${Math.max(...sejarahList.map((s) => s.tahun))}`
                    : '-'}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                <Clock size={18} />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[11px] font-medium text-gray-500">Dokumentasi Foto</span>
                <div className="text-2xl font-bold text-gray-900 mt-0.5">
                  {sejarahList.filter((s) => s.foto_url).length}
                </div>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <ImageIcon size={18} />
              </div>
            </div>
          </div>

          {/* Search bar & count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari tahun atau judul peristiwa..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <span className="text-xs text-gray-400">
              Menampilkan {filteredSejarah.length} dari {sejarahList.length} peristiwa
            </span>
          </div>

          {/* Timeline List */}
          {loading ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-gray-100">
              <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-xs text-gray-500">Memuat data linimasa sejarah...</p>
            </div>
          ) : loadError ? (
            <div className="bg-red-50 border border-red-100 rounded-3xl p-8 text-center">
              <p className="text-red-700 text-xs font-semibold">{loadError}</p>
              <button onClick={reload} className="mt-3 text-xs text-red-800 underline font-medium">
                Coba lagi
              </button>
            </div>
          ) : filteredSejarah.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-dashed border-gray-200">
              <History size={36} className="mx-auto mb-2 text-gray-300" />
              <p className="text-sm font-semibold text-gray-700">Tidak ada milestone ditemukan</p>
              <p className="text-xs text-gray-400 mt-1">
                {search ? 'Coba gunakan kata kunci pencarian lain.' : 'Mulai tambahkan tonggak perjalanan pesantren.'}
              </p>
              {!search && (
                <button
                  onClick={() => {
                    setEditingId(null);
                    setFormData(emptyForm());
                    setDrawerOpen(true);
                  }}
                  className="btn-green inline-flex mt-4 text-xs"
                >
                  <Plus size={14} /> Tambah Milestone Baru
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm">
              <div className="relative pl-8 sm:pl-10">
                {/* Vertical timeline spine */}
                <div className="absolute left-[13px] top-4 bottom-4 w-0.5 bg-gradient-to-b from-emerald-600 via-amber-400 to-emerald-600" />

                <div className="space-y-6">
                  {filteredSejarah.map((item, i) => (
                    <div key={item.id} className="relative group">
                      {/* Timeline Node Bubble */}
                      <div
                        className="absolute -left-8 sm:-left-10 top-3 w-7 h-7 rounded-full flex items-center justify-center shadow-sm z-10 ring-4 ring-white"
                        style={{ background: i % 2 === 0 ? '#169645' : '#F4B41A' }}
                      >
                        <span className="w-2.5 h-2.5 rounded-full bg-white shadow-xs" />
                      </div>

                      {/* Card Content */}
                      <div className="bg-gray-50 hover:bg-emerald-50/30 rounded-2xl p-5 border border-gray-100 hover:border-emerald-200 transition-all shadow-xs hover:shadow-md">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <span
                              className="text-2xl font-black tracking-tight"
                              style={{ color: i % 2 === 0 ? '#169645' : '#D4970E' }}
                            >
                              {item.tahun}
                            </span>
                            <span className="text-[11px] px-2 py-0.5 rounded-md bg-white border border-gray-200 text-gray-500 font-medium">
                              Urutan: {item.sort_order || 0}
                            </span>
                          </div>

                          {/* Quick Actions */}
                          <div className="flex items-center gap-1.5 self-end sm:self-auto">
                            <button
                              onClick={() => handleEditMilestone(item)}
                              className="px-3 py-1.5 rounded-lg bg-white border border-gray-200 text-xs font-semibold text-gray-700 hover:text-emerald-700 hover:border-emerald-300 transition-colors flex items-center gap-1.5 shadow-2xs"
                              title="Edit milestone"
                            >
                              <Edit2 size={13} className="text-emerald-600" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteMilestone(item.id)}
                              className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-400 hover:text-red-600 hover:border-red-200 transition-colors shadow-2xs"
                              title="Hapus milestone"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Content Grid */}
                        <div className="grid sm:grid-cols-4 gap-4 items-start">
                          {item.foto_url && (
                            <div className="sm:col-span-1 rounded-xl overflow-hidden border border-gray-200 bg-white shadow-2xs">
                              <img
                                src={getMediaUrl(item.foto_url)}
                                alt={item.judul}
                                className="w-full h-28 object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          )}
                          <div className={item.foto_url ? 'sm:col-span-3' : 'sm:col-span-4'}>
                            <h3 className="font-bold text-gray-900 text-base mb-1.5 leading-snug">{item.judul}</h3>
                            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                              {item.deskripsi}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* TAB 2: NARASI & FOTO PROFIL UTAMA                            */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {activeTab === 'profil' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Form: 7 cols */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-sm">
            <div className="flex items-center gap-3 pb-4 mb-6 border-b border-gray-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-base font-bold text-gray-900">Pengaturan Narasi Profil Sejarah</h2>
                <p className="text-xs text-gray-400">Konten pengantar yang dibaca pengunjung web pertama kali.</p>
              </div>
            </div>

            <form onSubmit={handleSaveProfil} className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                    <AlignLeft size={14} className="text-emerald-600" />
                    <span>Deskripsi Narasi Sejarah Utama</span>
                    <span className="text-red-500 font-bold">*</span>
                  </label>

                  {/* Mode Editor / Preview Toggle */}
                  <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setDeskripsiView('edit')}
                      className={`px-2.5 py-1 rounded-md font-medium transition ${
                        deskripsiView === 'edit'
                          ? 'bg-white shadow-xs text-gray-900 font-bold'
                          : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      Editor Teks
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeskripsiView('preview')}
                      className={`px-2.5 py-1 rounded-md font-medium transition ${
                        deskripsiView === 'preview'
                          ? 'bg-white shadow-xs text-gray-900 font-bold'
                          : 'text-gray-500 hover:text-gray-900'
                      }`}
                    >
                      Pratinjau Format
                    </button>
                  </div>
                </div>

                {deskripsiView === 'edit' ? (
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
                        {deskripsiUtama.length} karakter
                      </span>
                    </div>

                    <textarea
                      ref={deskripsiTextareaRef}
                      value={deskripsiUtama}
                      onChange={(e) => setDeskripsiUtama(e.target.value)}
                      className={`${textareaCls} min-h-[220px] text-justify leading-relaxed text-sm`}
                      placeholder="Tuliskan latar belakang singkat dan sejarah pendirian pesantren..."
                      required
                    />
                    <div className="flex items-center justify-between text-[11px] text-gray-400">
                      <span>Mendukung teks rata kiri-kanan (justify), penomoran, poin, tebal, & miring.</span>
                      <span>Enter 2x = Paragraf baru</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl border border-gray-200 bg-gray-50/50 min-h-[240px] max-h-[380px] overflow-y-auto">
                    {deskripsiUtama ? (
                      <FormattedText content={deskripsiUtama} justify={true} />
                    ) : (
                      <p className="text-gray-400 text-xs italic text-center py-10">
                        Belum ada teks deskripsi untuk dipratinjau.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Foto Sampul */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                    <ImageIcon size={14} className="text-emerald-600" />
                    <span>Foto Sampul Utama Sejarah</span>
                  </label>

                  <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFotoUtamaMode('upload')}
                      className={`px-2.5 py-1 rounded-md font-medium transition ${
                        fotoUtamaMode === 'upload' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setFotoUtamaMode('url')}
                      className={`px-2.5 py-1 rounded-md font-medium transition ${
                        fotoUtamaMode === 'url' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                      }`}
                    >
                      URL Gambar
                    </button>
                  </div>
                </div>

                {fotoUtamaMode === 'upload' ? (
                  <div className="space-y-2">
                    <input
                      type="file"
                      ref={fileInputFotoUtamaRef}
                      onChange={handleUploadFotoUtama}
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="hidden"
                    />
                    <div
                      onClick={() => fileInputFotoUtamaRef.current?.click()}
                      className="border-2 border-dashed border-gray-200 hover:border-emerald-500/60 rounded-2xl p-5 text-center cursor-pointer bg-gray-50/50 hover:bg-emerald-50/20 transition-all group"
                    >
                      <Upload
                        size={24}
                        className="mx-auto mb-2 text-gray-400 group-hover:text-emerald-600 transition"
                      />
                      <span className="text-xs font-bold text-gray-700 block">
                        {uploadingFotoUtama ? 'Mengunggah file...' : 'Klik untuk memilih file foto'}
                      </span>
                      <span className="text-[11px] text-gray-400 block mt-0.5">
                        PNG, JPG, WEBP atau GIF (Maks. 10MB)
                      </span>
                    </div>
                  </div>
                ) : (
                  <Field label="URL Foto" icon={LinkIcon}>
                    <input
                      type="text"
                      value={fotoUtama}
                      onChange={(e) => setFotoUtama(e.target.value)}
                      className={inputCls}
                      placeholder="https://... atau /images/sejarah-gedung-alfatich.jpg"
                    />
                  </Field>
                )}

                {/* Foto Preview & Remove */}
                {fotoUtama && (
                  <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-100 max-w-sm">
                    <img
                      src={getMediaUrl(fotoUtama)}
                      alt="Sampul Sejarah"
                      className="w-full h-40 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setFotoUtama('')}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold flex items-center gap-1 shadow"
                      >
                        <Trash2 size={13} /> Hapus Foto
                      </button>
                    </div>
                    <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md truncate max-w-[200px]">
                      {fotoUtama}
                    </span>
                  </div>
                )}
              </div>

              {/* Link E-Book */}
              <Field
                label="Tautan E-Book / Dokumen Sejarah"
                icon={BookOpen}
                hint="Opsional"
              >
                <div className="relative">
                  <input
                    type="url"
                    value={ebookUrl}
                    onChange={(e) => setEbookUrl(e.target.value)}
                    className={`${inputCls} pl-9`}
                    placeholder="https://drive.google.com/file/d/..."
                  />
                  <LinkIcon size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
              </Field>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfil || uploadingFotoUtama}
                  className="btn-green inline-flex items-center gap-2 text-xs shadow-sm disabled:opacity-50"
                >
                  <Save size={15} />
                  {savingProfil ? 'Menyimpan...' : 'Simpan Narasi & Foto Profil'}
                </button>
              </div>
            </form>
          </div>

          {/* Right: Live Preview Card (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-emerald-900 text-white p-5 rounded-3xl shadow-md">
              <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold mb-3">
                <Sparkles size={14} />
                <span>Live Preview di Web Publik</span>
              </div>
              <p className="text-xs text-emerald-100/80 leading-relaxed">
                Berikut adalah simulasi bagaimana pengunjung melihat narasi dan foto sejarah pada seksi profil &amp; halaman
                utama.
              </p>
            </div>

            {/* Preview Box */}
            <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm space-y-4">
              <div className="rounded-2xl overflow-hidden border border-gray-100 bg-gray-50 aspect-video">
                {fotoUtama ? (
                  <img
                    src={getMediaUrl(fotoUtama)}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-gray-300">
                    <ImageIcon size={32} />
                    <span className="text-[11px] mt-1 text-gray-400">Belum ada foto sampul</span>
                  </div>
                )}
              </div>

              <div>
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md mb-1.5">
                  Profil Pesantren
                </span>
                <h3 className="font-bold text-gray-900 text-base">
                  Sejarah Singkat PP. Al-Fatich
                </h3>
                <div className="text-xs text-gray-600 max-h-64 overflow-y-auto pr-1 mt-2">
                  {deskripsiUtama ? (
                    <FormattedText content={deskripsiUtama} justify={true} className="text-xs space-y-2.5" />
                  ) : (
                    <p className="italic text-gray-400">Belum ada deskripsi yang diisikan...</p>
                  )}
                </div>
              </div>

              {ebookUrl && (
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                    <BookOpen size={13} /> E-Book Tersedia
                  </span>
                  <a
                    href={ebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-gray-400 hover:text-emerald-700 text-[11px]"
                  >
                    Buka Link &rarr;
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ═════════════════════════════════════════════════════════════ */}
      {/* SLIDE-OVER DRAWER FOR MILESTONE (FORM DARI KANAN)            */}
      {/* ═════════════════════════════════════════════════════════════ */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden animate-fade-in">
          {/* Backdrop */}
          <div
            onClick={closeDrawer}
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-lg bg-white shadow-2xl flex flex-col">
              {/* Sticky Header */}
              <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-white z-10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Calendar size={16} />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      {editingId ? 'Edit Milestone Sejarah' : 'Tambah Milestone Linimasa Baru'}
                    </h2>
                    <p className="text-[11px] text-gray-400">
                      {editingId ? 'Perbarui informasi tonggak peristiwa' : 'Lengkapi data peristiwa bersejarah'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeDrawer}
                  className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                id="milestone-form"
                onSubmit={handleSubmitMilestone}
                className="flex-1 overflow-y-auto px-6 py-5 space-y-5"
              >
                {/* Waktu & Urutan */}
                <SectionTitle title="Waktu & Penataan" />

                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tahun" required icon={Calendar}>
                    <input
                      type="number"
                      value={formData.tahun}
                      onChange={(e) => setFormData({ ...formData, tahun: Number(e.target.value) })}
                      className={inputCls}
                      placeholder="1988"
                      required
                      min={1900}
                      max={2100}
                    />
                  </Field>

                  <Field label="Urutan Tampil" icon={ArrowUpDown} hint="Mulai dari 0">
                    <input
                      type="number"
                      value={formData.sort_order}
                      onChange={(e) => setFormData({ ...formData, sort_order: Number(e.target.value) })}
                      className={inputCls}
                      placeholder="0"
                    />
                  </Field>
                </div>

                {/* Konten Peristiwa */}
                <SectionTitle title="Informasi Peristiwa" />

                <Field label="Judul Peristiwa" required icon={Tag}>
                  <input
                    type="text"
                    value={formData.judul}
                    onChange={(e) => setFormData({ ...formData, judul: e.target.value })}
                    className={inputCls}
                    placeholder="Pendirian PP. Al-Fatich"
                    required
                  />
                </Field>

                <Field
                  label="Deskripsi Peristiwa"
                  icon={AlignLeft}
                  hint={`${formData.deskripsi.length} karakter`}
                >
                  <textarea
                    value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    className={`${textareaCls} min-h-[110px] text-justify leading-relaxed`}
                    placeholder="Ceritakan detail perkembangan, tokoh yang terlibat, atau makna milestone ini..."
                  />
                </Field>

                {/* Dokumentasi Foto */}
                <SectionTitle title="Dokumentasi Foto" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-700 flex items-center gap-1.5">
                      <ImageIcon size={14} className="text-emerald-600" />
                      Foto Milestone (Opsional)
                    </label>

                    <div className="flex rounded-lg bg-gray-100 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setMilestoneFotoMode('upload')}
                        className={`px-2.5 py-0.5 rounded-md font-medium transition ${
                          milestoneFotoMode === 'upload' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                        }`}
                      >
                        Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => setMilestoneFotoMode('url')}
                        className={`px-2.5 py-0.5 rounded-md font-medium transition ${
                          milestoneFotoMode === 'url' ? 'bg-white shadow-xs text-gray-900 font-bold' : 'text-gray-500'
                        }`}
                      >
                        URL
                      </button>
                    </div>
                  </div>

                  {milestoneFotoMode === 'upload' ? (
                    <div>
                      <input
                        type="file"
                        ref={fileInputMilestoneRef}
                        onChange={handleUploadFotoMilestone}
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        className="hidden"
                      />
                      <div
                        onClick={() => fileInputMilestoneRef.current?.click()}
                        className="border-2 border-dashed border-gray-200 hover:border-emerald-500/60 rounded-2xl p-4 text-center cursor-pointer bg-gray-50/50 hover:bg-emerald-50/20 transition group"
                      >
                        <Upload
                          size={20}
                          className="mx-auto mb-1.5 text-gray-400 group-hover:text-emerald-600 transition"
                        />
                        <span className="text-xs font-semibold text-gray-700 block">
                          {uploadingMilestoneFoto ? 'Mengunggah file...' : 'Pilih foto dokumentasi'}
                        </span>
                        <span className="text-[10px] text-gray-400">Maksimal 10MB (JPG, PNG, WEBP)</span>
                      </div>
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={formData.foto_url}
                      onChange={(e) => setFormData({ ...formData, foto_url: e.target.value })}
                      className={inputCls}
                      placeholder="https://... atau /uploads/..."
                    />
                  )}

                  {/* Preview image */}
                  {formData.foto_url && (
                    <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-white">
                      <img
                        src={getMediaUrl(formData.foto_url)}
                        alt="Preview milestone"
                        className="w-full h-36 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, foto_url: '' })}
                        className="absolute top-2 right-2 p-1.5 bg-red-600 text-white rounded-lg opacity-90 hover:opacity-100 transition shadow"
                        title="Hapus foto"
                      >
                        <Trash2 size={13} />
                      </button>
                      <span className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md truncate max-w-[260px]">
                        {formData.foto_url}
                      </span>
                    </div>
                  )}
                </div>
              </form>

              {/* Sticky Footer */}
              <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-3 z-10">
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white hover:bg-gray-100 text-gray-700 text-xs font-semibold transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  form="milestone-form"
                  disabled={savingMilestone || uploadingMilestoneFoto}
                  className="btn-green inline-flex items-center gap-1.5 text-xs shadow-sm disabled:opacity-50"
                >
                  <Save size={14} />
                  {savingMilestone ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Tambah Milestone'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
