'use client';

import { useState, useEffect } from 'react';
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
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  fetchProfil,
  fetchStats,
  deleteStat,
  updateStats,
  getErrorMessage,
  StatItem,
  StatInput,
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
  visi?: string;
  misi?: string;
}

/** Satu baris editor kartu statistik (angka disimpan sebagai string agar mudah diketik). */
type StatForm = {
  id: number | null;
  label: string;
  value: string;
  suffix: string;
  icon: string;
  sort_order: number;
};

const DEFAULT_PROFIL: ProfilData = {
  nama_pesantren: 'Pondok Pesantren Salafi Al-Fatich',
  singkatan: 'PP Al-Fatich',
  tagline: 'Mewarisi Tradisi Ilmu, Membangun Generasi Rabbani',
  deskripsi: 'Pondok Pesantren Salafi Al-Fatich Surabaya merupakan lembaga pendidikan Islam tradisional yang mengajarkan ilmu-ilmu agama berdasarkan al-Qur\'an dan al-Hadits sesuai manhaj Salafus Shalih.',
  alamat: 'Jl. Raya Kendangsari No. 123',
  kota: 'Surabaya',
  provinsi: 'Jawa Timur',
  telepon: '031-8731234',
  email: 'info@alfatich.ponpes.id',
  website: 'https://alfatich.ponpes.id',
  wa_admin: '6281234567890',
  tahun_berdiri: 1989,
  visi: 'Menjadi Pondok Pesantren Salafi terkemuka yang melahirkan ulama rabbani, berakhlak mulia, dan memberikan manfaat bagi umat.',
  misi: '1. Menyelenggarakan pendidikan Islam berdasarkan al-Qur\'an, al-Hadits, dan kitab-kitab klasik ulama salaf.\n2. Membangun generasi hafizh al-Qur\'an yang berakhlak mulia.\n3. Mengembangkan keilmuan Islam melalui kajian fiqih, hadits, dan ilmu syariah.',
};

const emptyStatRow = (): StatForm => ({
  id: null,
  label: '',
  value: '',
  suffix: '+',
  icon: DEFAULT_STAT_ICON,
  sort_order: 0,
});

export default function AdminProfilPage() {
  const [profil, setProfil] = useState<ProfilData>(DEFAULT_PROFIL);
  const [statRows, setStatRows] = useState<StatForm[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [activeTab, setActiveTab] = useState<'identitas' | 'visi_misi' | 'statistik' | 'kontak'>('identitas');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  // Data statistik kartu beranda (tabel `stats`): diambil & disimpan lewat /api/stats.
  // reloadKey menaikkan nilai sehingga data diambil ulang dari server setelah perubahan.
  const [reloadKey, setReloadKey] = useState(0);
  const reloadStats = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchProfil()
      .then((data) => { if (!cancelled && data) setProfil({ ...DEFAULT_PROFIL, ...data }); })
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
          })),
        );
        setStatsError('');
      })
      .catch((err) => {
        if (!cancelled) setStatsError(getErrorMessage(err, 'Gagal memuat data statistik'));
      })
      .finally(() => {
        if (!cancelled) setStatsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleSaveProfil = async () => {
    setSaving(true);
    try {
      await api.put('/profil', profil);
      setSavedMsg('Profil berhasil disimpan!');
      setTimeout(() => setSavedMsg(''), 3000);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan profil'));
    } finally {
      setSaving(false);
    }
  };

  // ── Editor kartu statistik beranda ──

  const updateRow = (index: number, patch: Partial<StatForm>) =>
    setStatRows((rows) => rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const handleAddRow = () => {
    setStatRows((rows) => [
      ...rows,
      { ...emptyStatRow(), sort_order: rows.length + 1 },
    ]);
  };

  const handleDeleteRow = async (index: number) => {
    const row = statRows[index];

    // Baris yang belum tersimpan cukup dibuang dari state.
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
      reloadStats(); // ambil ulang dari server, termasuk id baris yang baru dibuat
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menyimpan statistik'));
    } finally {
      setSaving(false);
    }
  };

  const TABS = [
    { id: 'identitas', label: 'Identitas Pesantren', icon: School },
    { id: 'visi_misi', label: 'Visi & Misi', icon: Heart },
    { id: 'statistik', label: 'Data Statistik', icon: Trophy },
    { id: 'kontak', label: 'Kontak & Lokasi', icon: Phone },
  ] as const;

  return (
    <div className="space-y-6 max-w-4xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-playfair)' }}>
            Profil & Pengaturan Website
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Update identitas, visi misi, statistik, dan informasi kontak pesantren yang tampil di publik.
          </p>
        </div>
        {savedMsg && (
          <div className="flex items-center gap-2 px-4 py-2.5 bg-green-50 border border-green-200 rounded-2xl text-green-800 text-xs font-bold">
            <Check size={16} className="text-green-600" />
            {savedMsg}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100 flex gap-1 flex-wrap">
        {TABS.map(tab => {
          const TabIcon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex-1 justify-center ${
                activeTab === tab.id
                  ? 'bg-green-700 text-white shadow-md'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <TabIcon size={14} />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── Tab: Identitas ── */}
      {activeTab === 'identitas' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <School size={18} className="text-green-700" />
            Identitas Pondok Pesantren
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Nama Lengkap Pesantren</label>
              <input
                type="text"
                value={profil.nama_pesantren || ''}
                onChange={e => setProfil({ ...profil, nama_pesantren: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Singkatan/Brand Name</label>
              <input
                type="text"
                value={profil.singkatan || ''}
                onChange={e => setProfil({ ...profil, singkatan: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Tagline / Motto Pesantren</label>
            <input
              type="text"
              value={profil.tagline || ''}
              onChange={e => setProfil({ ...profil, tagline: e.target.value })}
              placeholder="Mis: Mewarisi Tradisi Ilmu, Membangun Generasi Rabbani"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Deskripsi Singkat Pesantren</label>
            <textarea
              rows={4}
              value={profil.deskripsi || ''}
              onChange={e => setProfil({ ...profil, deskripsi: e.target.value })}
              placeholder="Deskripsi ringkas tentang pesantren yang tampil di halaman utama..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Tahun Berdiri</label>
            <input
              type="number"
              value={profil.tahun_berdiri || 1989}
              onChange={e => setProfil({ ...profil, tahun_berdiri: Number(e.target.value) })}
              min={1800}
              max={2100}
              className="w-48 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
            />
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Identitas'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Visi & Misi ── */}
      {activeTab === 'visi_misi' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Heart size={18} className="text-green-700" />
            Visi & Misi Pesantren
          </h2>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Visi Pesantren</label>
            <textarea
              rows={4}
              value={profil.visi || ''}
              onChange={e => setProfil({ ...profil, visi: e.target.value })}
              placeholder="Cita-cita jangka panjang yang ingin dicapai pesantren..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Misi Pesantren</label>
            <textarea
              rows={7}
              value={profil.misi || ''}
              onChange={e => setProfil({ ...profil, misi: e.target.value })}
              placeholder="Langkah-langkah strategis untuk mewujudkan visi pesantren..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600 leading-relaxed"
            />
            <p className="text-[11px] text-gray-400 mt-1">Tip: Gunakan angka (1. 2. 3.) atau tanda &quot;•&quot; untuk daftar misi per poin.</p>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Visi & Misi'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Statistik ── */}
      {activeTab === 'statistik' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Trophy size={18} className="text-green-700" />
              Data Statistik Pesantren
            </h2>
            <div className="flex items-center gap-2 text-xs text-yellow-700 bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2">
              <AlertCircle size={13} />
              <span>Angka yang tampil di halaman utama website publik</span>
            </div>
          </div>

          {statsError && (
            <div className="rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs px-4 py-3 flex items-center justify-between gap-4">
              <span>{statsError}</span>
              <button onClick={reloadStats} className="font-bold underline">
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
                Belum ada data statistik. Section statistik di beranda akan disembunyikan sampai
                data diisi.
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
                      {/* Pratinjau icon */}
                      <div className="w-11 h-11 rounded-xl bg-green-50 text-green-700 flex items-center justify-center shrink-0">
                        <PreviewIcon size={20} />
                      </div>

                      <div className="flex-1 min-w-[180px]">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Label</label>
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => updateRow(index, { label: e.target.value })}
                          placeholder="Mis: Jumlah Santri"
                          maxLength={100}
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
                        />
                      </div>

                      <div className="w-28">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Nilai</label>
                        <input
                          type="number"
                          value={row.value}
                          onChange={(e) => updateRow(index, { value: e.target.value })}
                          min={0}
                          placeholder="1250"
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-900 focus:outline-none focus:border-green-600"
                        />
                      </div>

                      <div className="w-24">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Akhiran</label>
                        <input
                          type="text"
                          value={row.suffix}
                          onChange={(e) => updateRow(index, { suffix: e.target.value })}
                          placeholder="+"
                          maxLength={10}
                          className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm text-center font-bold focus:outline-none focus:border-green-600"
                        />
                      </div>

                      <div className="w-44">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Icon</label>
                        <select
                          value={row.icon}
                          onChange={(e) => updateRow(index, { icon: e.target.value })}
                          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:border-green-600"
                        >
                          {STAT_ICON_NAMES.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Aksi baris */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, -1)}
                          disabled={index === 0}
                          title="Naikkan urutan"
                          className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveRow(index, 1)}
                          disabled={index === statRows.length - 1}
                          title="Turunkan urutan"
                          className="p-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <ArrowDown size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRow(index)}
                          title="Hapus statistik"
                          className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-gray-400 mt-2">
                      Tampil di beranda: <span className="font-bold text-gray-600">{preview}</span>
                      {row.id === null && <span className="ml-2 text-amber-600">(belum disimpan)</span>}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={handleAddRow}
              className="px-5 py-2.5 rounded-xl border border-green-200 text-green-800 bg-green-50 hover:bg-green-100 text-xs font-bold transition-all flex items-center gap-2 justify-center"
            >
              <Plus size={14} /> Tambah Statistik
            </button>
            <button
              onClick={handleSaveStats}
              disabled={saving || statsLoading}
              className="px-6 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 justify-center disabled:opacity-60"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Update Statistik'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Kontak ── */}
      {activeTab === 'kontak' && (
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 sm:p-8 space-y-5">
          <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
            <Phone size={18} className="text-green-700" />
            Informasi Kontak & Lokasi
          </h2>

          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1">Alamat Lengkap Pesantren</label>
            <input
              type="text"
              value={profil.alamat || ''}
              onChange={e => setProfil({ ...profil, alamat: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Kota</label>
              <input
                type="text"
                value={profil.kota || ''}
                onChange={e => setProfil({ ...profil, kota: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Provinsi</label>
              <input
                type="text"
                value={profil.provinsi || ''}
                onChange={e => setProfil({ ...profil, provinsi: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <Phone size={11} /> Nomor Telepon
              </label>
              <input
                type="text"
                value={profil.telepon || ''}
                onChange={e => setProfil({ ...profil, telepon: e.target.value })}
                placeholder="031-..."
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <Mail size={11} /> Email Resmi
              </label>
              <input
                type="email"
                value={profil.email || ''}
                onChange={e => setProfil({ ...profil, email: e.target.value })}
                placeholder="info@alfatich.ponpes.id"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <Globe size={11} /> Website
              </label>
              <input
                type="url"
                value={profil.website || ''}
                onChange={e => setProfil({ ...profil, website: e.target.value })}
                placeholder="https://alfatich.ponpes.id"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1">
                <Phone size={11} /> WhatsApp Admin (format internasional)
              </label>
              <input
                type="text"
                value={profil.wa_admin || ''}
                onChange={e => setProfil({ ...profil, wa_admin: e.target.value })}
                placeholder="628xxxxxxxxxx"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-green-600"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-gray-100">
            <button
              onClick={handleSaveProfil}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2"
            >
              {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
              {saving ? 'Menyimpan...' : 'Simpan Kontak & Lokasi'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
