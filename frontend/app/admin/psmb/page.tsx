'use client';

import { useState, useEffect, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  GraduationCap,
  Search,
  Check,
  X,
  Clock,
  CheckCircle,
  AlertCircle,
  User,
  Users,
  Phone,
  MapPin,
  Filter,
  MessageSquare,
  Eye,
  Trash2,
  School,
} from 'lucide-react';
import { fetchPSMBList, updatePSMBStatus, deletePSMB, getErrorMessage, PSMBItem } from '@/lib/api';

type Status = PSMBItem['status'];

const STATUS_CONFIG: Record<Status, { label: string; color: string; icon: typeof Clock }> = {
  pending: { label: 'Menunggu Seleksi', color: 'bg-yellow-100 text-yellow-800', icon: Clock },
  diterima: { label: 'Diterima', color: 'bg-green-100 text-green-800', icon: CheckCircle },
  ditolak: { label: 'Ditolak', color: 'bg-red-100 text-red-800', icon: AlertCircle },
};

const STATUS_FILTERS = ['semua', 'pending', 'diterima', 'ditolak'] as const;

// Nomor lokal 08xx → format internasional untuk wa.me
const toWaNumber = (phone: string) => phone.replace(/\D/g, '').replace(/^0/, '62');

const waUrl = (phone: string, text?: string) =>
  `https://wa.me/${toWaNumber(phone)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

// created_at dari MySQL bisa "YYYY-MM-DD HH:mm:ss" (UTC). Format ISO-kan dulu supaya terbaca di semua browser.
const formatDate = (value?: string | null) => {
  if (!value) return '';
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value) ? `${value.replace(' ', 'T')}Z` : value;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });
};

export default function AdminPSMBPage() {
  const [list, setList] = useState<PSMBItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>('semua');
  const [jenjangFilter, setJenjangFilter] = useState('Semua');
  const [detailItem, setDetailItem] = useState<PSMBItem | null>(null);

  // Fetch lewat .then() di dalam effect; reload() menaikkan reloadKey untuk mengambil ulang dari server.
  const [reloadKey, setReloadKey] = useState(0);
  const reload = () => setReloadKey((k) => k + 1);

  useEffect(() => {
    let cancelled = false;
    fetchPSMBList()
      .then((data) => {
        if (cancelled) return;
        setList(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err, 'Gagal memuat data pendaftar'));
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
    if (!detailItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDetailItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailItem]);

  const handleUpdateStatus = async (id: number, status: 'diterima' | 'ditolak') => {
    if (status === 'ditolak' && !confirm('Tolak pendaftar ini?')) return;
    try {
      await updatePSMBStatus(id, status);
      toast.success(status === 'diterima' ? 'Pendaftar diterima' : 'Pendaftar ditolak');
      setDetailItem(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal mengubah status'));
    }
  };

  // Backend hanya mengizinkan Super Admin menghapus (403 untuk admin biasa)
  const handleDelete = async (id: number) => {
    if (!confirm('Hapus data pendaftaran ini? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      await deletePSMB(id);
      toast.success('Data pendaftar dihapus');
      setDetailItem(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Gagal menghapus data'));
    }
  };

  const filtered = useMemo(() => {
    const keyword = search.toLowerCase();
    return list.filter((p) => {
      const matchStatus = statusFilter === 'semua' || p.status === statusFilter;
      const matchJenjang = jenjangFilter === 'Semua' || p.jenjang === jenjangFilter;
      const matchSearch =
        p.nama_lengkap.toLowerCase().includes(keyword) ||
        (p.nama_ayah?.toLowerCase().includes(keyword) ?? false) ||
        (p.nama_ibu?.toLowerCase().includes(keyword) ?? false) ||
        p.no_hp.includes(keyword);
      return matchStatus && matchJenjang && matchSearch;
    });
  }, [list, search, statusFilter, jenjangFilter]);

  const jenjangOptions = useMemo(() => ['Semua', ...new Set(list.map((p) => p.jenjang))], [list]);

  const counts = useMemo(
    () => ({
      semua: list.length,
      pending: list.filter((p) => p.status === 'pending').length,
      diterima: list.filter((p) => p.status === 'diterima').length,
      ditolak: list.filter((p) => p.status === 'ditolak').length,
    }),
    [list],
  );

  const detailFields = detailItem
    ? [
      { label: 'Nama Santri', value: detailItem.nama_lengkap, icon: User },
      {
        label: 'Jenis Kelamin',
        value: detailItem.jenis_kelamin === 'P' ? 'Perempuan' : 'Laki-laki',
        icon: User,
      },
      {
        label: 'Tempat, Tanggal Lahir',
        value: [detailItem.tempat_lahir, formatDate(detailItem.tanggal_lahir)].filter(Boolean).join(', '),
        icon: User,
      },
      { label: 'Jenjang Dituju', value: detailItem.jenjang, icon: School },
      { label: 'Program Pesantren', value: detailItem.program_tambahan, icon: GraduationCap },
      { label: 'Asal Sekolah', value: detailItem.asal_sekolah, icon: School },
      { label: 'Nama Ayah / Wali', value: detailItem.nama_ayah, icon: Users },
      { label: 'Nama Ibu', value: detailItem.nama_ibu, icon: Users },
      { label: 'No. HP / WhatsApp Wali', value: detailItem.no_hp, icon: Phone },
      { label: 'Alamat', value: detailItem.alamat, icon: MapPin },
    ]
    : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-playfair)' }}>
            Pendaftaran PSMB — Seleksi Santri
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Kelola data pendaftaran, verifikasi, dan keputusan seleksi penerimaan santri baru.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2.5 bg-green-50 border border-green-200 rounded-2xl text-green-800 text-xs font-bold">
          <GraduationCap size={16} />
          Total {counts.semua} Pendaftar
        </div>
      </div>

      {/* Status Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Semua', value: counts.semua, color: 'bg-blue-50 border-blue-100', textColor: 'text-blue-800' },
          { label: 'Pending', value: counts.pending, color: 'bg-yellow-50 border-yellow-100', textColor: 'text-yellow-800' },
          { label: 'Diterima', value: counts.diterima, color: 'bg-green-50 border-green-100', textColor: 'text-green-800' },
          { label: 'Ditolak', value: counts.ditolak, color: 'bg-red-50 border-red-100', textColor: 'text-red-800' },
        ].map((s) => (
          <div key={s.label} className={`rounded-2xl p-4 border ${s.color} text-center`}>
            <p className={`text-2xl font-black ${s.textColor}`}>{s.value}</p>
            <p className={`text-[11px] font-bold uppercase tracking-wider mt-0.5 ${s.textColor}`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 flex flex-col sm:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama santri, wali, atau nomor HP..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-green-600"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all capitalize ${statusFilter === s ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              {s}
            </button>
          ))}
          <div className="flex items-center gap-1 ml-2">
            <Filter size={14} className="text-gray-400" />
            <select
              value={jenjangFilter}
              onChange={(e) => setJenjangFilter(e.target.value)}
              className="text-xs border border-gray-200 rounded-xl px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:border-green-600"
            >
              {jenjangOptions.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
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

      {/* Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-600">
            <thead className="bg-gray-50/80 text-gray-700 uppercase tracking-wider font-extrabold border-b border-gray-100">
              <tr>
                <th className="px-5 py-4">Nama Santri</th>
                <th className="px-5 py-4">Wali</th>
                <th className="px-5 py-4">Jenjang</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4">Daftar</th>
                <th className="px-5 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((item) => {
                const statusConf = STATUS_CONFIG[item.status];
                const StatusIcon = statusConf.icon;

                return (
                  <tr key={item.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${item.jenis_kelamin === 'P' ? 'bg-pink-100 text-pink-700' : 'bg-blue-100 text-blue-700'
                            }`}
                        >
                          {item.jenis_kelamin}
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{item.nama_lengkap}</p>
                          {item.asal_sekolah && <p className="text-[11px] text-gray-400">{item.asal_sekolah}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{item.nama_ayah || '-'}</p>
                      <a
                        href={waUrl(item.no_hp)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-[11px] text-green-700 hover:underline mt-0.5"
                      >
                        <MessageSquare size={11} />
                        {item.no_hp}
                      </a>
                    </td>
                    <td className="px-5 py-4">
                      <span className="px-2.5 py-1 bg-green-50 text-green-800 rounded-full text-[11px] font-bold flex items-center gap-1 w-fit">
                        <School size={10} /> {item.jenjang}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 w-fit ${statusConf.color}`}
                      >
                        <StatusIcon size={10} />
                        {statusConf.label}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-500">{formatDate(item.created_at) || '-'}</td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setDetailItem(item)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 transition-colors"
                          title="Lihat Detail"
                          aria-label={`Lihat detail ${item.nama_lengkap}`}
                        >
                          <Eye size={14} />
                        </button>
                        {item.status === 'pending' && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(item.id, 'diterima')}
                              className="p-1.5 rounded-lg text-green-600 hover:bg-green-50 transition-colors"
                              title="Terima"
                              aria-label={`Terima ${item.nama_lengkap}`}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(item.id, 'ditolak')}
                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                              title="Tolak"
                              aria-label={`Tolak ${item.nama_lengkap}`}
                            >
                              <X size={14} />
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          title="Hapus (khusus Super Admin)"
                          aria-label={`Hapus ${item.nama_lengkap}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {loading ? (
          <div className="text-center py-12 text-gray-400 text-sm">Memuat data pendaftar...</div>
        ) : (
          filtered.length === 0 && (
            <div className="text-center py-12 text-gray-400">
              <GraduationCap size={40} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm font-semibold">
                {loadError
                  ? 'Data tidak dapat ditampilkan'
                  : list.length === 0
                    ? 'Belum ada pendaftar'
                    : 'Tidak ada data yang sesuai filter'}
              </p>
            </div>
          )
        )}
      </div>

      {/* ── Detail Modal ── */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setDetailItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="psmb-detail-title"
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
              <h3
                id="psmb-detail-title"
                className="text-lg font-bold text-gray-900"
                style={{ fontFamily: 'var(--font-playfair)' }}
              >
                Detail Pendaftar
              </h3>
              <button
                onClick={() => setDetailItem(null)}
                aria-label="Tutup"
                className="p-1 rounded-full text-gray-400 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              {/* Status Badge */}
              {(() => {
                const conf = STATUS_CONFIG[detailItem.status];
                const StatusIcon = conf.icon;
                return (
                  <div className={`px-4 py-2.5 rounded-2xl flex items-center gap-2 text-sm font-bold ${conf.color}`}>
                    <StatusIcon size={16} />
                    {conf.label}
                  </div>
                );
              })()}

              {/* Info Grid */}
              {detailFields.map((field) =>
                field.value ? (
                  <div key={field.label} className="flex items-start gap-3">
                    <field.icon size={15} className="text-green-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-bold text-gray-400 uppercase">{field.label}</p>
                      <p className="text-sm font-semibold text-gray-900">{field.value}</p>
                    </div>
                  </div>
                ) : null,
              )}

              {detailItem.catatan && (
                <div className="bg-yellow-50 border border-yellow-100 rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-yellow-700 mb-1">Catatan dari Wali</p>
                  <p className="text-xs text-gray-700 whitespace-pre-line">{detailItem.catatan}</p>
                </div>
              )}

              {/* WhatsApp Button */}
              <a
                href={waUrl(
                  detailItem.no_hp,
                  `Assalamu'alaikum warahmatullahi wabarakatuh, kami dari PP Al-Fatich ingin menyampaikan informasi mengenai pendaftaran putra/putri Bapak/Ibu atas nama ${detailItem.nama_lengkap}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-green-600 hover:bg-green-700 text-white font-bold text-sm transition-all"
              >
                <MessageSquare size={16} />
                Chat WhatsApp Wali Santri
              </a>

              {/* Quick Status Actions */}
              {detailItem.status === 'pending' && (
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => handleUpdateStatus(detailItem.id, 'diterima')}
                    className="flex-1 py-2.5 rounded-2xl bg-green-700 text-white text-xs font-bold flex items-center justify-center gap-2"
                  >
                    <Check size={14} /> Terima Pendaftar
                  </button>
                  <button
                    onClick={() => handleUpdateStatus(detailItem.id, 'ditolak')}
                    className="flex-1 py-2.5 rounded-2xl border border-red-200 text-red-600 text-xs font-bold flex items-center justify-center gap-2 hover:bg-red-50"
                  >
                    <X size={14} /> Tolak
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}