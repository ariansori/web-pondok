'use client';

import { useState, useEffect, useRef } from 'react';
import {
  Sliders,
  Save,
  Check,
  RefreshCw,
  School,
  Trophy,
  Phone,
  Mail,
  Globe,
  Heart,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  X,
  ArrowUp,
  ArrowDown,
  Upload,
  Network,
  Compass,
  Image as ImageIcon,
  Tag,
  AlignLeft,
  LayoutList,
  Target,
  MapPin,
  Clock,
  Share2,
  Camera,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchProfil,
  fetchStats,
  deleteStat,
  updateStats,
  fetchFilosofi,
  createFilosofi,
  updateFilosofi,
  deleteFilosofi,
  uploadMedia,
  getMediaUrl,
  getSafeExternalUrl,
  getSafeGoogleMapsEmbedUrl,
  getErrorMessage,
  StatItem,
  StatInput,
  FilosofiItem,
} from '@/lib/api';
import { api } from '@/lib/api';
import { STAT_ICON_NAMES, DEFAULT_STAT_ICON, getStatIcon, normalizeStatIcon } from '@/lib/statIcons';

interface ProfilData {
  nama_pesantren?: string;
  singkatan?: string;
  tagline?: string;
  deskripsi?: string;
  alamat?: string;
  kota?: string;
  provinsi?: string;
  telepon?: string;
  email?: string;
  website?: string;
  wa_admin?: string;
  tahun_berdiri?: number;
  status_pesantren?: string;
  nspp?: string;
  pendiri?: string;
  pengasuh?: string;
  jumlah_santri?: string;
  jumlah_pengajar?: string;
  unit_pendidikan?: string;
  visi?: string;
  misi?: string;
  tujuan?: string;
  struktur_organisasi_foto?: string;
  struktur_organisasi_deskripsi?: string;
  lambang_foto?: string;
  lambang_deskripsi?: string;
  kode_pos?: string;
  petunjuk_arah?: string;
  jam_operasional?: string;
  foto_view_pondok?: string;
  google_maps_embed?: string;
  google_maps_url?: string;
  instagram_url?: string;
  youtube_url?: string;
  facebook_url?: string;
  tiktok_url?: string;
}

type StatForm = {
  id: number | null;
  label: string;
  value: string;
  suffix: string;
  icon: string;
  sort_order: number;
};

type FilosofiForm = {
  simbol: string;
  makna: string;
  gambar: string;
  sort_order: number;
};

const DEFAULT_PROFIL: ProfilData = {
  nama_pesantren: 'Pondok Pesantren Salafi Al-Fatich',
  singkatan: 'PP Al-Fatich',
  tagline: 'Mewarisi Tradisi Ilmu, Membangun Generasi Rabbani',
  deskripsi:
    "Pondok Pesantren Salafi Al-Fatich Surabaya merupakan lembaga pendidikan Islam tradisional yang mengajarkan ilmu-ilmu agama berdasarkan al-Qur'an dan al-Hadits sesuai manhaj Salafus Shalih.",
  alamat: 'Jl. Tambak Osowilangun No. 98, Kec. Benowo',
  kota: 'Surabaya',
  provinsi: 'Jawa Timur',
  telepon: '081-758-4276',
  email: 'pondokpesantrenalfattichsurabaya@gmail.com',
  website: 'https://alfatich.ponpes.id',
  wa_admin: '62817584276',
  tahun_berdiri: 1988,
  status_pesantren: 'Pesantren Salafi Swasta',
  nspp: '510035780001',
  pendiri: "KH. Ali Tamam bin Mu'abih. Abdul Mu'in",
  pengasuh: "KH. Ali Tamam & Ny. Hj. Nah'ah",
  jumlah_santri: '±1.250 Santri (Putra & Putri)',
  jumlah_pengajar: '87 Asatidz & Ustadzah',
  unit_pendidikan: '6 Unit (RA, MI, MTs, MA, MAQ, MD)',
  visi: 'Terwujudnya generasi Islam yang beriman, bertaqwa, berakhlaqul karimah, berwawasan luas, terampil, dan mandiri demi terlaksananya ajaran Islam secara kaffah.',
  misi: "1. Menyelenggarakan pendidikan keislaman yang berpedoman pada Al-Qur'an dan Sunnah.\n2. Membina santri untuk memiliki akhlaq mulia dan kepribadian Islam yang kuat.\n3. Mengembangkan ilmu pengetahuan agama dan umum secara terpadu dan berkesinambungan.\n4. Mencetak kader ulama dan pemimpin umat yang siap berkhidmah kepada masyarakat.\n5. Membangun lingkungan pesantren yang kondusif, bersih, nyaman, dan Islami.",
  tujuan:
    "1. Menghasilkan lulusan santri yang mutafaqqih fid-din (ahli dalam ilmu agama) dan hafidz/hafidzah Al-Qur'an.\n2. Membentuk pribadi santri yang berintegritas tinggi, berakhlak mulia, dan berjiwa kepemimpinan.\n3. Memberikan kontribusi nyata dalam pemberdayaan dakwah Islam rahmatan lil 'alamin bagi masyarakat dan bangsa.\n4. Mempersiapkan generasi santri yang siap melanjutkan ke jenjang perguruan tinggi dan berkiprah di kancah global.",
  struktur_organisasi_foto: '',
  struktur_organisasi_deskripsi:
    'Bagan Struktur Kepengurusan dan Dewan Pengasuh Pondok Pesantren Salafi Al-Fatich Surabaya.',
  lambang_foto: '/lambang-alfatich.png',
  lambang_deskripsi:
    'Lambang resmi Pondok Pesantren Salafi Al-Fatich Surabaya memuat simbol-simbol luhur yang merefleksikan perpaduan nilai tauhid, sumber keilmuan Al-Qur\'an dan Sunnah, tradisi intelektual salafus shalih, syi\'ar dakwah Islam, serta wawasan peradaban global.',
  kode_pos: '60191',
  petunjuk_arah:
    'Terletak di jalur utama Pantura Surabaya-Gresik, berjarak ±500 meter di sebelah barat Terminal Tambak Osowilangun (TOW). Akses mudah dijangkau angkutan umum dan kendaraan pribadi.',
  jam_operasional:
    'Senin - Ahad: 07.30 - 17.00 WIB (Kantor Sekretariat Gedung A)',
  foto_view_pondok: '',
  google_maps_embed:
    'https://www.google.com/maps?q=Pondok+Pesantren+Al-Fatich+Tambak+Osowilangun+Surabaya&output=embed',
  google_maps_url:
    'https://maps.google.com/?q=Pondok+Pesantren+Al-Fatich+Tambak+Osowilangun+Surabaya',
  instagram_url: 'https://instagram.com/alfatich.surabaya',
  youtube_url: 'https://youtube.com/@alfatich',
  facebook_url: 'https://facebook.com/alfatichsurabaya',
  tiktok_url: 'https://tiktok.com/@alfatich.surabaya',
};

const emptyStatRow = (): StatForm => ({
  id: null,
  label: '',
  value: '',
  suffix: '+',
  icon: DEFAULT_STAT_ICON,
  sort_order: 0,
});

const emptyFilosofiForm = (): FilosofiForm => ({
  simbol: '',
  makna: '',
  gambar: '',
  sort_order: 1,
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

export default function AdminProfilPage() {
  const [profil, setProfil] = useState<ProfilData>(DEFAULT_PROFIL);
  const [statRows, setStatRows] = useState<StatForm[]>([]);
  const [filosofiList, setFilosofiList] = useState<FilosofiItem[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [filosofiLoading, setFilosofiLoading] = useState(true);
  const [statsError, setStatsError] = useState('');

  const [activeTab, setActiveTab] = useState<
    'identitas' | 'visi_misi' | 'struktur' | 'filosofi' | 'statistik' | 'kontak'
  >('identitas');

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [uploadingStruktur, setUploadingStruktur] = useState(false);
  const fileInputStrukturRef = useRef<HTMLInputElement>(null);

  // Upload Lambang Utama State
  const [uploadingLambang, setUploadingLambang] = useState(false);
  const fileInputLambangRef = useRef<HTMLInputElement>(null);

  // Upload Foto View Utama Pondok State
  const [uploadingFotoView, setUploadingFotoView] = useState(false);
  const fileInputFotoViewRef = useRef<HTMLInputElement>(null);

  // Drawer Filosofi State
  const [filosofiDrawerOpen, setFilosofiDrawerOpen] = useState(false);
  const [editingFilosofiId, setEditingFilosofiId] = useState<number | null>(null);
  const [filosofiForm, setFilosofiForm] = useState<FilosofiForm>(emptyFilosofiForm());
  const [savingFilosofi, setSavingFilosofi] = useState(false);
  const [uploadingPotongan, setUploadingPotongan] = useState(false);
  const fileInputPotonganRef = useRef<HTMLInputElement>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reloadAll = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;

    fetchProfil()
      .then((data) => {
        if (!cancelled && data) setProfil((prev) => ({ ...prev, ...data }));
      })
      .catch(() => {});

    fetchStats()
      .then((data) => {
        if (cancelled) return;
        setStatRows(
          data.map((item: StatItem, i: number) => ({
            id: item.id,
            label: item.label ?? '',
            value: String(item.value ?? 0),
            suffix: item.suffix ?? '',
            icon: normalizeStatIcon(item.icon),
            sort_order: item.sort_order ?? i + 1,
          }))
        );
        setStatsError('');
      })
      .catch((err) => {
        if (!cancelled) setStatsError(getErrorMessage(err, 'Gagal memuat data statistik'));
      })
      .finally(() => {
        if (!cancelled) setStatsLoading(false);
      });

    fetchFilosofi()
      .then((data) => {
        if (!cancelled) setFilosofiList(data || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFilosofiLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // ESC handler for filosofi drawer
  useEffect(() => {
    if (!filosofiDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFilosofiDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [filosofiDrawerOpen]);

  const handleSaveProfil = async () => {
    setSaving(true);
    try {
      await api.put('/profil', profil);
      setSavedMsg('Profil pesantren berhasil disimpan!');
      toast.success('Pengaturan profil berhasil diperbarui');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan profil'));
    } finally {
      setSaving(false);
    }
  };

  // Upload Gambar Bagan Struktur Organisasi
  const handleUploadStruktur = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingStruktur(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setProfil((prev) => ({ ...prev, struktur_organisasi_foto: res.url }));
        toast.success('Bagan struktur organisasi berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah bagan struktur'));
    } finally {
      setUploadingStruktur(false);
      if (fileInputStrukturRef.current) fileInputStrukturRef.current.value = '';
    }
  };

  // Upload Gambar Lambang Utama Pesantren
  const handleUploadLambang = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingLambang(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setProfil((prev) => ({ ...prev, lambang_foto: res.url }));
        toast.success('Gambar lambang berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah gambar lambang'));
    } finally {
      setUploadingLambang(false);
      if (fileInputLambangRef.current) fileInputLambangRef.current.value = '';
    }
  };

  // Upload Foto View Utama Pondok
  const handleUploadFotoView = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFotoView(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setProfil((prev) => ({ ...prev, foto_view_pondok: res.url }));
        toast.success('Foto view utama pondok berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah foto view'));
    } finally {
      setUploadingFotoView(false);
      if (fileInputFotoViewRef.current) fileInputFotoViewRef.current.value = '';
    }
  };

  // Upload Potongan Gambar Elemen Filosofi
  const handleUploadPotongan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPotongan(true);
    try {
      const res = await uploadMedia(file);
      if (res?.url) {
        setFilosofiForm((prev) => ({ ...prev, gambar: res.url }));
        toast.success('Potongan gambar berhasil diunggah');
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengunggah potongan gambar'));
    } finally {
      setUploadingPotongan(false);
      if (fileInputPotonganRef.current) fileInputPotonganRef.current.value = '';
    }
  };

  // ── Editor Filosofi Lambang ──
  const handleOpenAddFilosofi = () => {
    setEditingFilosofiId(null);
    setFilosofiForm({
      ...emptyFilosofiForm(),
      sort_order: filosofiList.length + 1,
    });
    setFilosofiDrawerOpen(true);
  };

  const handleOpenEditFilosofi = (item: FilosofiItem) => {
    setEditingFilosofiId(item.id);
    setFilosofiForm({
      simbol: item.simbol,
      makna: item.makna,
      gambar: item.gambar || '',
      sort_order: item.sort_order ?? 1,
    });
    setFilosofiDrawerOpen(true);
  };

  const handleDeleteFilosofi = async (id: number) => {
    if (!confirm('Hapus elemen filosofi lambang ini?')) return;
    try {
      await deleteFilosofi(id);
      toast.success('Elemen filosofi dihapus');
      reloadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus elemen filosofi'));
    }
  };

  const handleSaveFilosofiForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filosofiForm.simbol.trim() || !filosofiForm.makna.trim()) {
      toast.error('Simbol dan makna filosofi wajib diisi');
      return;
    }

    setSavingFilosofi(true);
    try {
      if (editingFilosofiId) {
        await updateFilosofi(editingFilosofiId, filosofiForm);
        toast.success('Filosofi lambang diperbarui');
      } else {
        await createFilosofi(filosofiForm);
        toast.success('Filosofi lambang ditambahkan');
      }
      setFilosofiDrawerOpen(false);
      reloadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan filosofi'));
    } finally {
      setSavingFilosofi(false);
    }
  };

  // ── Editor Statistik ──
  const updateRow = (index: number, patch: Partial<StatForm>) =>
    setStatRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const handleAddRow = () => {
    setStatRows((rows) => [...rows, { ...emptyStatRow(), sort_order: rows.length + 1 }]);
  };

  const handleDeleteRow = async (index: number) => {
    const row = statRows[index];
    if (!row.id) {
      setStatRows((rows) => rows.filter((_, i) => i !== index));
      return;
    }
    if (!confirm(`Hapus statistik "${row.label || 'tanpa label'}"?`)) return;

    try {
      await deleteStat(row.id);
      setStatRows((rows) => rows.filter((_, i) => i !== index));
      toast.success('Statistik dihapus');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus statistik'));
    }
  };

  const handleMoveRow = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    setStatRows((rows) => {
      if (target < 0 || target >= rows.length) return rows;
      const next = [...rows];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((row, i) => ({ ...row, sort_order: i + 1 }));
    });
  };

  const handleSaveStats = async () => {
    if (statRows.length === 0) {
      toast.error('Minimal satu data statistik harus diisi');
      return;
    }

    const payload: StatInput[] = [];
    for (const [index, row] of statRows.entries()) {
      const label = row.label.trim();
      const value = Number(row.value);

      if (!label) {
        toast.error(`Baris #${index + 1}: label statistik wajib diisi`);
        return;
      }
      if (row.value.trim() === '' || !Number.isInteger(value) || value < 0) {
        toast.error(`Baris #${index + 1}: nilai harus bilangan bulat 0 atau lebih`);
        return;
      }

      payload.push({
        ...(row.id ? { id: row.id } : {}),
        label,
        value,
        suffix: row.suffix.trim(),
        icon: row.icon || DEFAULT_STAT_ICON,
        sort_order: index + 1,
      });
    }

    setSaving(true);
    try {
      await updateStats(payload);
      toast.success('Data statistik diperbarui');
      setSavedMsg('Statistik berhasil diperbarui!');
      setTimeout(() => setSavedMsg(''), 3000);
      reloadAll();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan statistik'));
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id: 'identitas', label: 'Identitas Pesantren', icon: School },
    { id: 'visi_misi', label: 'Visi, Misi & Tujuan', icon: Heart },
    { id: 'struktur', label: 'Struktur Organisasi', icon: Network },
    { id: 'filosofi', label: 'Filosofi Lambang', icon: Compass },
    { id: 'statistik', label: 'Data Statistik', icon: Trophy },
    { id: 'kontak', label: 'Kontak & Lokasi', icon: Phone },
  ] as const;

  const inputCls =
    'w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-500/25 focus:border-green-500 transition-colors placeholder:text-gray-300';
  const textareaCls = `${inputCls} resize-none`;

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fade-in">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Profil & Pengaturan Pesantren
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Kelola data identitas, visi misi & tujuan, struktur organisasi, filosofi lambang, serta statistik.
          </p>
        </div>
        {savedMsg && (
          <div className="flex items-center gap-2 px-4 py-2 bg-green-50 border border-green-200 rounded-2xl text-green-800 text-xs font-bold">
            <Check size={16} className="text-green-600" />
            {savedMsg}
          </div>
        )}
      </div>

      {/* ── Tabs Navigation ── */}
      <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 flex gap-1 flex-wrap">
        {TABS.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex-1 min-w-[130px] justify-center ${
                isActive ? 'bg-green-700 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <TabIcon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Tab: Identitas Pesantren ── */}
      {activeTab === 'identitas' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <School size={18} className="text-green-700" />
              Identitas Resmi Pondok Pesantren
            </h2>
            <span className="text-xs text-gray-400">Tampil pada halaman profil & identitas</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Lengkap Pesantren">
              <input
                type="text"
                value={profil.nama_pesantren || ''}
                onChange={(e) => setProfil({ ...profil, nama_pesantren: e.target.value })}
                className={inputCls}
              />
            </Field>

            <Field label="Singkatan / Brand Name">
              <input
                type="text"
                value={profil.singkatan || ''}
                onChange={(e) => setProfil({ ...profil, singkatan: e.target.value })}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Status Lembaga">
              <input
                type="text"
                value={profil.status_pesantren || ''}
                onChange={(e) => setProfil({ ...profil, status_pesantren: e.target.value })}
                placeholder="Pesantren Salafi Swasta"
                className={inputCls}
              />
            </Field>

            <Field label="NSPP (Nomor Statistik)">
              <input
                type="text"
                value={profil.nspp || ''}
                onChange={(e) => setProfil({ ...profil, nspp: e.target.value })}
                placeholder="510035780001"
                className={inputCls}
              />
            </Field>

            <Field label="Tahun Berdiri">
              <input
                type="number"
                value={profil.tahun_berdiri || 1988}
                onChange={(e) => setProfil({ ...profil, tahun_berdiri: Number(e.target.value) })}
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Nama Tokoh Pendiri">
              <input
                type="text"
                value={profil.pendiri || ''}
                onChange={(e) => setProfil({ ...profil, pendiri: e.target.value })}
                placeholder="KH. Ali Tamam bin Mu'abih. Abdul Mu'in"
                className={inputCls}
              />
            </Field>

            <Field label="Pengasuh Saat Ini">
              <input
                type="text"
                value={profil.pengasuh || ''}
                onChange={(e) => setProfil({ ...profil, pengasuh: e.target.value })}
                placeholder="KH. Ali Tamam & Ny. Hj. Nah'ah"
                className={inputCls}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Estimasi Jumlah Santri">
              <input
                type="text"
                value={profil.jumlah_santri || ''}
                onChange={(e) => setProfil({ ...profil, jumlah_santri: e.target.value })}
                placeholder="±1.250 Santri (Putra & Putri)"
                className={inputCls}
              />
            </Field>

            <Field label="Jumlah Pengajar / Asatidz">
              <input
                type="text"
                value={profil.jumlah_pengajar || ''}
                onChange={(e) => setProfil({ ...profil, jumlah_pengajar: e.target.value })}
                placeholder="87 Asatidz"
                className={inputCls}
              />
            </Field>

            <Field label="Ringkasan Unit Pendidikan">
              <input
                type="text"
                value={profil.unit_pendidikan || ''}
                onChange={(e) => setProfil({ ...profil, unit_pendidikan: e.target.value })}
                placeholder="6 Unit (RA, MI, MTs, MA, MAQ, MD)"
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Tagline / Slogan Pesantren">
            <input
              type="text"
              value={profil.tagline || ''}
              onChange={(e) => setProfil({ ...profil, tagline: e.target.value })}
              placeholder="Mewarisi Tradisi Ilmu, Membangun Generasi Rabbani"
              className={inputCls}
            />
          </Field>

          <Field label="Deskripsi Singkat Pesantren">
            <textarea
              rows={4}
              value={profil.deskripsi || ''}
              onChange={(e) => setProfil({ ...profil, deskripsi: e.target.value })}
              placeholder="Deskripsi ringkas profil pesantren yang tampil di halaman beranda..."
              className={`${textareaCls} min-h-[90px] leading-relaxed`}
            />
          </Field>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="btn-green inline-flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Identitas Pesantren'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Visi, Misi & Tujuan (Tanpa Motto) ── */}
      {activeTab === 'visi_misi' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Heart size={18} className="text-green-700" />
              Visi, Misi & Tujuan Pesantren
            </h2>
            <span className="text-xs text-gray-400">Tampil pada halaman publik /profil/visi-misi</span>
          </div>

          <Field label="Visi Pesantren">
            <textarea
              rows={3}
              value={profil.visi || ''}
              onChange={(e) => setProfil({ ...profil, visi: e.target.value })}
              placeholder="Cita-cita luhur dan arah jangka panjang yang ingin dicapai pesantren..."
              className={`${textareaCls} min-h-[80px] leading-relaxed`}
            />
          </Field>

          <Field label="Misi Pesantren" hint="satu poin per baris (gunakan 1. 2. 3. atau tanda strip)">
            <textarea
              rows={6}
              value={profil.misi || ''}
              onChange={(e) => setProfil({ ...profil, misi: e.target.value })}
              placeholder="1. Menyelenggarakan pendidikan keislaman berpedoman Al-Qur'an dan Sunnah..."
              className={`${textareaCls} min-h-[140px] leading-relaxed`}
            />
          </Field>

          <Field
            label="Tujuan Pesantren"
            hint="target capaian konkret pendidikan pesantren (menggantikan motto)"
            icon={Target}
          >
            <textarea
              rows={6}
              value={profil.tujuan || ''}
              onChange={(e) => setProfil({ ...profil, tujuan: e.target.value })}
              placeholder="1. Menghasilkan lulusan santri yang mutafaqqih fid-din dan berakhlaqul karimah..."
              className={`${textareaCls} min-h-[140px] leading-relaxed`}
            />
          </Field>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="btn-green inline-flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Visi, Misi & Tujuan'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Struktur Organisasi (Upload Gambar) ── */}
      {activeTab === 'struktur' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Network size={18} className="text-green-700" />
                Bagan Struktur Organisasi
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Unggah gambar bagan struktur organisasi kepengurusan pondok pesantren.
              </p>
            </div>
            <span className="text-xs text-gray-400">Tampil di /profil/struktur</span>
          </div>

          <div className="space-y-4">
            {/* Input file upload tersembunyi */}
            <input
              ref={fileInputStrukturRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadStruktur}
            />

            {/* Area Preview Gambar */}
            {profil.struktur_organisasi_foto ? (
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50 text-center relative group">
                <img
                  src={getMediaUrl(profil.struktur_organisasi_foto)}
                  alt="Bagan Struktur Organisasi"
                  className="max-h-[380px] mx-auto rounded-xl shadow-sm object-contain bg-white p-2 border border-gray-100"
                />
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputStrukturRef.current?.click()}
                    disabled={uploadingStruktur}
                    className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-100 text-gray-700 transition-colors flex items-center gap-1.5"
                  >
                    <Upload size={14} /> Ganti Gambar
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfil((prev) => ({ ...prev, struktur_organisasi_foto: '' }))}
                    className="px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold hover:bg-red-100 text-red-600 transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 size={14} /> Hapus Gambar
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputStrukturRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/40 rounded-2xl p-10 text-center cursor-pointer transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center mx-auto mb-3 text-green-700">
                  {uploadingStruktur ? (
                    <RefreshCw size={24} className="animate-spin text-green-700" />
                  ) : (
                    <Upload size={24} />
                  )}
                </div>
                <h4 className="text-sm font-bold text-gray-800">
                  {uploadingStruktur ? 'Sedang mengunggah bagan...' : 'Klik untuk Unggah Gambar Bagan Struktur'}
                </h4>
                <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                  Format PNG, JPG, JPEG, atau WEBP (Maksimal 10MB).
                </p>
              </div>
            )}

            <Field label="Atau Masukkan URL Gambar Bagan" icon={ImageIcon}>
              <input
                type="text"
                value={profil.struktur_organisasi_foto || ''}
                onChange={(e) => setProfil({ ...profil, struktur_organisasi_foto: e.target.value })}
                placeholder="Contoh: /uploads/bagan-struktur.png atau https://..."
                className={inputCls}
              />
            </Field>

            <Field label="Keterangan / Catatan Bagan Struktur" icon={AlignLeft}>
              <textarea
                rows={3}
                value={profil.struktur_organisasi_deskripsi || ''}
                onChange={(e) => setProfil({ ...profil, struktur_organisasi_deskripsi: e.target.value })}
                placeholder="Catatan struktur kepengurusan periode terkini..."
                className={`${textareaCls} min-h-[70px]`}
              />
            </Field>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving || uploadingStruktur}
              className="btn-green inline-flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Struktur Organisasi'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Filosofi Lambang (Lambang Utama + Bagian Elemen) ── */}
      {activeTab === 'filosofi' && (
        <div className="space-y-6">
          {/* 1. Upload & Preview Lambang Utama di Paling Atas */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <Compass size={18} className="text-green-700" />
                  Lambang Utama Pesantren
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Unggah gambar lambang resmi PP Al-Fatich yang ditampilkan di bagian atas halaman filosofi lambang.
                </p>
              </div>
              <span className="text-xs text-gray-400">Tampil di /profil/filosofi</span>
            </div>

            <div className="space-y-4">
              {/* Input file upload lambang tersembunyi */}
              <input
                ref={fileInputLambangRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleUploadLambang}
              />

              {/* Area Preview Lambang */}
              {profil.lambang_foto ? (
                <div className="border border-gray-200 rounded-2xl p-6 bg-gradient-to-b from-gray-50/80 to-white text-center relative group">
                  <div className="inline-block p-4 rounded-2xl bg-white border border-gray-100 shadow-sm">
                    <img
                      src={getMediaUrl(profil.lambang_foto)}
                      alt="Lambang Utama PP Al-Fatich"
                      className="max-h-[220px] max-w-full mx-auto object-contain"
                    />
                  </div>
                  <div className="mt-4 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputLambangRef.current?.click()}
                      disabled={uploadingLambang}
                      className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-100 text-gray-700 transition-colors flex items-center gap-1.5 shadow-xs"
                    >
                      <Upload size={14} /> Ganti Gambar Lambang
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfil((prev) => ({ ...prev, lambang_foto: '' }))}
                      className="px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold hover:bg-red-100 text-red-600 transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 size={14} /> Hapus Gambar
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputLambangRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/40 rounded-2xl p-8 text-center cursor-pointer transition-all"
                >
                  <div className="w-14 h-14 rounded-2xl bg-white shadow-sm border border-gray-100 flex items-center justify-center mx-auto mb-3 text-green-700">
                    {uploadingLambang ? (
                      <RefreshCw size={24} className="animate-spin text-green-700" />
                    ) : (
                      <Upload size={24} />
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-gray-800">
                    {uploadingLambang ? 'Sedang mengunggah lambang...' : 'Klik untuk Unggah Gambar Lambang Utama'}
                  </h4>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                    Format PNG, JPG, JPEG, atau WEBP transparan (Maksimal 10MB).
                  </p>
                </div>
              )}

              <Field label="Atau Masukkan URL / Path Gambar Lambang" icon={ImageIcon}>
                <input
                  type="text"
                  value={profil.lambang_foto || ''}
                  onChange={(e) => setProfil({ ...profil, lambang_foto: e.target.value })}
                  placeholder="Contoh: /lambang-alfatich.png atau /uploads/..."
                  className={inputCls}
                />
              </Field>

              <Field label="Keterangan / Pengantar Filosofi Lambang" icon={AlignLeft}>
                <textarea
                  rows={3}
                  value={profil.lambang_deskripsi || ''}
                  onChange={(e) => setProfil({ ...profil, lambang_deskripsi: e.target.value })}
                  placeholder="Pengantar filosofi lambang resmi pondok pesantren..."
                  className={`${textareaCls} min-h-[80px] leading-relaxed`}
                />
              </Field>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-100">
              <button
                onClick={handleSaveProfil}
                disabled={saving || uploadingLambang}
                className="btn-green inline-flex items-center gap-2"
              >
                {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
                {saving ? 'Menyimpan...' : 'Simpan Lambang Pesantren'}
              </button>
            </div>
          </div>

          {/* 2. Bagian-Bagian Filosofi Lambang (Elemen Potongan Gambar) */}
          <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                  <LayoutList size={18} className="text-green-700" />
                  Bagian-Bagian Elemen Lambang
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Setiap bagian terdiri dari potongan gambar elemen lambang, nama elemen, dan deskripsi filosofisnya.
                </p>
              </div>
              <button onClick={handleOpenAddFilosofi} className="btn-green inline-flex items-center gap-1.5 shrink-0">
                <Plus size={15} /> Tambah Bagian Elemen
              </button>
            </div>

            {filosofiLoading ? (
              <div className="text-center py-12 text-gray-400 text-sm">Memuat data bagian filosofi...</div>
            ) : filosofiList.length === 0 ? (
              <div className="text-center py-12 border border-dashed border-gray-200 rounded-2xl text-gray-400 text-sm">
                Belum ada bagian elemen filosofi lambang. Klik &quot;Tambah Bagian Elemen&quot; untuk menambahkan.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {filosofiList.map((item, idx) => (
                  <div
                    key={item.id}
                    className="bg-gray-50/60 border border-gray-200/80 rounded-2xl p-4 sm:p-5 hover:border-green-300 hover:bg-white hover:shadow-sm transition-all flex flex-col justify-between group"
                  >
                    <div className="flex gap-4">
                      {/* Potongan Gambar */}
                      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white border border-gray-200/80 p-1.5 flex items-center justify-center shrink-0 overflow-hidden shadow-xs group-hover:border-green-200 transition-colors">
                        {item.gambar ? (
                          <img
                            src={getMediaUrl(item.gambar)}
                            alt={item.simbol}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <div className="text-center text-gray-300">
                            <ImageIcon size={24} className="mx-auto mb-1 text-gray-300" />
                            <span className="text-[10px] block font-medium text-gray-400">Belum ada foto</span>
                          </div>
                        )}
                      </div>

                      {/* Detail Bagian */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-green-100 text-green-800">
                            #{item.sort_order ?? idx + 1}
                          </span>
                          <h4 className="font-bold text-gray-900 text-sm sm:text-base truncate">{item.simbol}</h4>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 mt-1.5">{item.makna}</p>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 mt-4">
                      <button
                        onClick={() => handleOpenEditFilosofi(item)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-gray-600 hover:bg-green-50 hover:text-green-700 border border-transparent hover:border-green-200 transition-colors flex items-center gap-1"
                        title="Edit Elemen"
                      >
                        <Edit2 size={13} /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteFilosofi(item.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-500 hover:bg-red-50 hover:text-red-700 border border-transparent hover:border-red-200 transition-colors flex items-center gap-1"
                        title="Hapus Elemen"
                      >
                        <Trash2 size={13} /> Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Tab: Statistik Beranda ── */}
      {activeTab === 'statistik' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Trophy size={18} className="text-green-700" />
              Data Statistik Pesantren
            </h2>
            <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2">
              <AlertCircle size={13} />
              <span>Angka yang tampil di halaman beranda website publik</span>
            </div>
          </div>

          {statsError && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-3 flex items-center justify-between gap-4">
              <span>{statsError}</span>
              <button onClick={reloadAll} className="font-bold underline">
                Coba lagi
              </button>
            </div>
          )}

          {statsLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse h-24 bg-gray-100 rounded-2xl" />
              ))}
            </div>
          ) : statRows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 p-8 text-center">
              <p className="text-sm text-gray-500">
                Belum ada data statistik. Klik &quot;Tambah Baris Statistik&quot; untuk menambahkan.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {statRows.map((row, index) => {
                const PreviewIcon = getStatIcon(row.icon);
                const numeric = Number(row.value);
                const preview =
                  row.value.trim() !== '' && Number.isFinite(numeric)
                    ? `${numeric.toLocaleString('id-ID')}${row.suffix}`
                    : '—';

                return (
                  <div key={row.id ?? `baru-${index}`} className="border border-gray-100 rounded-2xl p-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="w-10 h-10 rounded-xl bg-green-50 border border-green-100 flex items-center justify-center shrink-0">
                        <PreviewIcon size={20} className="text-green-700" />
                      </div>

                      <div className="flex-1 min-w-[180px]">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          Label Statistik *
                        </label>
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => updateRow(index, { label: e.target.value })}
                          placeholder="Mis: Santri Aktif"
                          className={inputCls}
                        />
                      </div>

                      <div className="w-28">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Angka *</label>
                        <input
                          type="number"
                          min={0}
                          value={row.value}
                          onChange={(e) => updateRow(index, { value: e.target.value })}
                          className={inputCls}
                        />
                      </div>

                      <div className="w-20">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Akhiran</label>
                        <input
                          type="text"
                          maxLength={6}
                          value={row.suffix}
                          onChange={(e) => updateRow(index, { suffix: e.target.value })}
                          placeholder="+"
                          className={inputCls}
                        />
                      </div>

                      <div className="w-36">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Ikon</label>
                        <select
                          value={row.icon}
                          onChange={(e) => updateRow(index, { icon: e.target.value })}
                          className={inputCls}
                        >
                          {STAT_ICON_NAMES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, -1)}
                          disabled={index === 0}
                          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30"
                          title="Geser ke atas"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, 1)}
                          disabled={index === statRows.length - 1}
                          className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30"
                          title="Geser ke bawah"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(index)}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                          title="Hapus baris"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-gray-100">
            <button
              type="button"
              onClick={handleAddRow}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-dashed border-gray-300 hover:border-green-600 hover:text-green-700 text-xs font-bold text-gray-600 transition-colors"
            >
              <Plus size={14} /> Tambah Baris Statistik
            </button>
            <button
              onClick={handleSaveStats}
              disabled={saving}
              className="btn-green inline-flex items-center justify-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Statistik'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Kontak & Lokasi ── */}
      {activeTab === 'kontak' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-8">
          <div className="flex items-center justify-between border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <Phone size={18} className="text-green-700" />
                Kontak, Lokasi &amp; Tampilan Halaman Hubungi Kami
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Data ini tampil langsung pada halaman publik <strong>Hubungi Kami (/kontak)</strong> dan footer website.
              </p>
            </div>
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="btn-green inline-flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>

          {/* 1. SEKSI ALAMAT & AKSES */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-2">
              <MapPin size={14} /> 1. Alamat &amp; Akses Pesantren
            </h3>

            <Field label="Alamat Lengkap Pesantren" icon={MapPin}>
              <input
                type="text"
                value={profil.alamat || ''}
                onChange={(e) => setProfil({ ...profil, alamat: e.target.value })}
                placeholder="Jl. Tambak Osowilangun No. 98, Kec. Benowo"
                className={inputCls}
              />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Kota / Kabupaten">
                <input
                  type="text"
                  value={profil.kota || ''}
                  onChange={(e) => setProfil({ ...profil, kota: e.target.value })}
                  placeholder="Surabaya"
                  className={inputCls}
                />
              </Field>
              <Field label="Provinsi">
                <input
                  type="text"
                  value={profil.provinsi || ''}
                  onChange={(e) => setProfil({ ...profil, provinsi: e.target.value })}
                  placeholder="Jawa Timur"
                  className={inputCls}
                />
              </Field>
              <Field label="Kode Pos">
                <input
                  type="text"
                  value={profil.kode_pos || ''}
                  onChange={(e) => setProfil({ ...profil, kode_pos: e.target.value })}
                  placeholder="60191"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Petunjuk Arah / Rute Akses Lokasi" icon={Navigation} hint="Membantu wali santri/tamu menemukan lokasi">
              <textarea
                rows={2}
                value={profil.petunjuk_arah || ''}
                onChange={(e) => setProfil({ ...profil, petunjuk_arah: e.target.value })}
                placeholder="Contoh: Jalur pantura Surabaya-Gresik, ±500 meter barat Terminal Tambak Osowilangun (TOW)."
                className={textareaCls}
              />
            </Field>
          </div>

          {/* 2. SEKSI FOTO VIEW UTAMA PONDOK */}
          <div className="space-y-4 pt-6 border-t border-gray-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-2">
              <Camera size={14} /> 2. Foto View Utama Pondok (Header Halaman Hubungi Kami)
            </h3>

            <input
              ref={fileInputFotoViewRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadFotoView}
            />

            {profil.foto_view_pondok ? (
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/70">
                <div className="relative aspect-video max-h-72 w-full rounded-xl bg-white border border-gray-200 overflow-hidden shadow-xs">
                  <img
                    src={getMediaUrl(profil.foto_view_pondok)}
                    alt="View Utama Pondok"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-xs text-white text-[10px] font-bold">
                    Foto Aktif
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-500 font-mono truncate max-w-sm">
                    {profil.foto_view_pondok}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputFotoViewRef.current?.click()}
                      disabled={uploadingFotoView}
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-100 text-gray-700 transition-colors flex items-center gap-1.5"
                    >
                      <Upload size={13} /> Ganti Foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfil((prev) => ({ ...prev, foto_view_pondok: '' }))}
                      className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold hover:bg-red-100 text-red-600 transition-colors flex items-center gap-1.5"
                    >
                      <Trash2 size={13} /> Hapus
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputFotoViewRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/30 rounded-2xl p-6 text-center cursor-pointer transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-white shadow-xs border border-gray-200 flex items-center justify-center mx-auto mb-2 text-green-700">
                  {uploadingFotoView ? (
                    <RefreshCw size={20} className="animate-spin text-green-700" />
                  ) : (
                    <Upload size={20} />
                  )}
                </div>
                <p className="text-xs font-bold text-gray-700">
                  {uploadingFotoView ? 'Mengunggah foto view pondok...' : 'Klik untuk Unggah Foto View Utama Pesantren'}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">Format PNG, JPG, atau WEBP rasio 16:9 disarankan (Maks. 5MB)</p>
              </div>
            )}

            <Field label="Atau URL Gambar Eksternal / Path Khusus" icon={ImageIcon}>
              <input
                type="text"
                value={profil.foto_view_pondok || ''}
                onChange={(e) => setProfil({ ...profil, foto_view_pondok: e.target.value })}
                placeholder="Contoh: /uploads/pesantren-view.jpg atau https://..."
                className={inputCls}
              />
            </Field>
          </div>

          {/* 3. SEKSI PETA INTERAKTIF GOOGLE MAPS */}
          <div className="space-y-4 pt-6 border-t border-gray-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-2">
              <Compass size={14} /> 3. Peta Interaktif (Google Maps)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="URL Embed Google Maps (iframe embed)" icon={Globe} hint="Dipakai untuk iframe peta interaktif">
                <input
                  type="text"
                  value={profil.google_maps_embed || ''}
                  onChange={(e) => setProfil({ ...profil, google_maps_embed: e.target.value })}
                  placeholder="https://www.google.com/maps?q=...&output=embed"
                  className={inputCls}
                />
              </Field>

              <Field label="URL Tautan Langsung Google Maps" icon={ExternalLink} hint="Untuk tombol 'Buka Petunjuk Arah'">
                <input
                  type="text"
                  value={profil.google_maps_url || ''}
                  onChange={(e) => setProfil({ ...profil, google_maps_url: e.target.value })}
                  placeholder="https://maps.google.com/?q=..."
                  className={inputCls}
                />
              </Field>
            </div>

            {/* Pratinjau Peta di Admin */}
            {getSafeGoogleMapsEmbedUrl(profil.google_maps_embed) && (
              <div className="rounded-2xl border border-gray-200 overflow-hidden bg-gray-50">
                <div className="px-4 py-2 bg-gray-100 border-b border-gray-200 flex items-center justify-between text-xs text-gray-600 font-semibold">
                  <span>Pratinjau Peta Interaktif</span>
                  {profil.google_maps_url && (
                    <a
                      href={getSafeExternalUrl(profil.google_maps_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-green-700 hover:underline flex items-center gap-1 text-[11px]"
                    >
                      Buka di Tab Baru <ExternalLink size={11} />
                    </a>
                  )}
                </div>
                <div className="w-full h-52 sm:h-64">
                  <iframe
                    src={getSafeGoogleMapsEmbedUrl(profil.google_maps_embed)}
                    title="Pratinjau Google Maps"
                    className="w-full h-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    sandbox="allow-scripts allow-same-origin allow-popups"
                  />
                </div>
              </div>
            )}
          </div>

          {/* 4. SEKSI KOMUNIKASI & JAM OPERASIONAL */}
          <div className="space-y-4 pt-6 border-t border-gray-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-2">
              <Phone size={14} /> 4. Komunikasi &amp; Jam Layanan
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="WhatsApp Admin / CS (Format 628...)" icon={Phone} hint="Nomor utama WhatsApp publik">
                <input
                  type="text"
                  value={profil.wa_admin || ''}
                  onChange={(e) => setProfil({ ...profil, wa_admin: e.target.value })}
                  placeholder="62817584276"
                  className={inputCls}
                />
              </Field>

              <Field label="Nomor Telepon Kantor / Sekretariat" icon={Phone}>
                <input
                  type="text"
                  value={profil.telepon || ''}
                  onChange={(e) => setProfil({ ...profil, telepon: e.target.value })}
                  placeholder="081-758-4276"
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Email Resmi Pesantren" icon={Mail}>
                <input
                  type="email"
                  value={profil.email || ''}
                  onChange={(e) => setProfil({ ...profil, email: e.target.value })}
                  placeholder="pondokpesantrenalfattichsurabaya@gmail.com"
                  className={inputCls}
                />
              </Field>

              <Field label="Website Resmi" icon={Globe}>
                <input
                  type="url"
                  value={profil.website || ''}
                  onChange={(e) => setProfil({ ...profil, website: e.target.value })}
                  placeholder="https://alfatich.ponpes.id"
                  className={inputCls}
                />
              </Field>
            </div>

            <Field label="Jam Operasional / Pelayanan Tamu &amp; Santri" icon={Clock}>
              <input
                type="text"
                value={profil.jam_operasional || ''}
                onChange={(e) => setProfil({ ...profil, jam_operasional: e.target.value })}
                placeholder="Senin - Ahad: 07.30 - 17.00 WIB (Kantor Sekretariat Gedung A)"
                className={inputCls}
              />
            </Field>
          </div>

          {/* 5. SEKSI MEDIA SOSIAL RESMI */}
          <div className="space-y-4 pt-6 border-t border-gray-100">
            <h3 className="text-xs font-bold uppercase tracking-wider text-green-700 flex items-center gap-2">
              <Share2 size={14} /> 5. Tautan Media Sosial Resmi
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Instagram URL">
                <input
                  type="url"
                  value={profil.instagram_url || ''}
                  onChange={(e) => setProfil({ ...profil, instagram_url: e.target.value })}
                  placeholder="https://instagram.com/alfatich.surabaya"
                  className={inputCls}
                />
              </Field>

              <Field label="YouTube URL">
                <input
                  type="url"
                  value={profil.youtube_url || ''}
                  onChange={(e) => setProfil({ ...profil, youtube_url: e.target.value })}
                  placeholder="https://youtube.com/@alfatich"
                  className={inputCls}
                />
              </Field>

              <Field label="Facebook URL">
                <input
                  type="url"
                  value={profil.facebook_url || ''}
                  onChange={(e) => setProfil({ ...profil, facebook_url: e.target.value })}
                  placeholder="https://facebook.com/alfatichsurabaya"
                  className={inputCls}
                />
              </Field>

              <Field label="TikTok URL">
                <input
                  type="url"
                  value={profil.tiktok_url || ''}
                  onChange={(e) => setProfil({ ...profil, tiktok_url: e.target.value })}
                  placeholder="https://tiktok.com/@alfatich.surabaya"
                  className={inputCls}
                />
              </Field>
            </div>
          </div>

          {/* Tombol Simpan Bawah */}
          <div className="flex justify-end pt-6 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="btn-green inline-flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan Data...' : 'Simpan Kontak &amp; Lokasi'}
            </button>
          </div>
        </div>
      )}

      {/* ── Slide-over Drawer untuk Filosofi Lambang ── */}
      <div
        onClick={() => setFilosofiDrawerOpen(false)}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-[2px] transition-opacity duration-200 ${
          filosofiDrawerOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      <aside
        className={`fixed top-0 right-0 z-50 h-full w-full sm:w-[480px] bg-white shadow-2xl flex flex-col transition-transform duration-250 ease-out ${
          filosofiDrawerOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label="Form filosofi lambang"
      >
        <div className="shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              {editingFilosofiId ? 'Edit Bagian Elemen Lambang' : 'Tambah Bagian Elemen Lambang'}
            </h2>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Potongan gambar, nama elemen, dan deskripsi filosofis
            </p>
          </div>
          <button
            onClick={() => setFilosofiDrawerOpen(false)}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSaveFilosofiForm} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {/* Upload Potongan Gambar */}
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-1.5">
              <ImageIcon size={14} className="text-green-700" />
              Potongan Gambar Elemen
            </label>

            <input
              ref={fileInputPotonganRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleUploadPotongan}
            />

            {filosofiForm.gambar ? (
              <div className="border border-gray-200 rounded-2xl p-4 bg-gray-50/70 text-center">
                <div className="w-24 h-24 mx-auto rounded-xl bg-white border border-gray-200 p-2 shadow-xs flex items-center justify-center overflow-hidden">
                  <img
                    src={getMediaUrl(filosofiForm.gambar)}
                    alt="Preview Potongan"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="mt-3 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputPotonganRef.current?.click()}
                    disabled={uploadingPotongan}
                    className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold hover:bg-gray-100 text-gray-700 transition-colors flex items-center gap-1"
                  >
                    <Upload size={13} /> Ganti Potongan
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilosofiForm((prev) => ({ ...prev, gambar: '' }))}
                    className="px-3 py-1.5 bg-red-50 border border-red-200 rounded-xl text-xs font-semibold hover:bg-red-100 text-red-600 transition-colors flex items-center gap-1"
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputPotonganRef.current?.click()}
                className="border-2 border-dashed border-gray-300 hover:border-green-500 bg-gray-50/70 hover:bg-green-50/30 rounded-2xl p-6 text-center cursor-pointer transition-all"
              >
                <div className="w-10 h-10 rounded-xl bg-white shadow-xs border border-gray-200 flex items-center justify-center mx-auto mb-2 text-green-700">
                  {uploadingPotongan ? (
                    <RefreshCw size={18} className="animate-spin text-green-700" />
                  ) : (
                    <Upload size={18} />
                  )}
                </div>
                <p className="text-xs font-bold text-gray-700">
                  {uploadingPotongan ? 'Mengunggah gambar...' : 'Klik untuk Unggah Potongan Gambar'}
                </p>
                <p className="text-[11px] text-gray-400 mt-0.5">PNG, JPG, atau WEBP (Maks. 5MB)</p>
              </div>
            )}
          </div>

          <Field label="Atau URL Potongan Gambar (Opsional)" icon={ImageIcon}>
            <input
              type="text"
              value={filosofiForm.gambar}
              onChange={(e) => setFilosofiForm({ ...filosofiForm, gambar: e.target.value })}
              placeholder="Contoh: /uploads/potongan-kabah.png atau https://..."
              className={inputCls}
            />
          </Field>

          <Field label="Nama Elemen Lambang" icon={Tag}>
            <input
              type="text"
              required
              value={filosofiForm.simbol}
              onChange={(e) => setFilosofiForm({ ...filosofiForm, simbol: e.target.value })}
              placeholder="Contoh: Ka'bah, Pena Emas, Kitab Suci Al-Qur'an"
              className={inputCls}
            />
          </Field>

          <Field label="Urutan Tampil" icon={LayoutList}>
            <input
              type="number"
              min={0}
              value={filosofiForm.sort_order}
              onChange={(e) => setFilosofiForm({ ...filosofiForm, sort_order: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>

          <Field label="Deskripsi / Makna Filosofis" icon={AlignLeft}>
            <textarea
              rows={5}
              required
              value={filosofiForm.makna}
              onChange={(e) => setFilosofiForm({ ...filosofiForm, makna: e.target.value })}
              placeholder="Jelaskan arti, nilai spiritual, dan makna mendalam dari bagian lambang ini..."
              className={`${textareaCls} min-h-[130px] leading-relaxed`}
            />
          </Field>
        </form>

        <div className="shrink-0 border-t border-gray-100 px-6 py-4 flex gap-3 bg-white">
          <button
            type="button"
            onClick={() => setFilosofiDrawerOpen(false)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleSaveFilosofiForm}
            disabled={savingFilosofi || uploadingPotongan}
            className="flex-1 btn-green inline-flex justify-center disabled:opacity-50"
          >
            {savingFilosofi ? (
              <span className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Menyimpan...
              </span>
            ) : (
              <>
                <Save size={15} /> {editingFilosofiId ? 'Simpan Perubahan' : 'Tambah Elemen'}
              </>
            )}
          </button>
        </div>
      </aside>
    </div>
  );
}
