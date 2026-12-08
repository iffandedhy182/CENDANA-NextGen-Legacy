import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Pencil, CheckCircle2, X } from 'lucide-react';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { formatRupiah, getTodayIsoDate } from '../utils/finance';
import {
  deleteUserDebtDoc,
  saveUserDebtDoc,
  subscribeUserDebts,
} from '../services/kasbonStore';

export interface DebtItem {
  id: string;
  title: string;
  creditor: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string;
  type: 'utang_saya' | 'piutang';
  status: 'active' | 'lunas';
  note: string;
}

interface DebtsTabProps {
  ownerUid?: string;
  isDemoMode?: boolean;
  masked?: boolean;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

const INITIAL_DEBTS: DebtItem[] = [
  {
    id: 'debt-1',
    title: 'Cicilan Laptop Kantor',
    creditor: 'Koperasi Karyawan',
    totalAmount: 6000000,
    remainingAmount: 2500000,
    dueDate: '2026-12-25',
    type: 'utang_saya',
    status: 'active',
    note: 'Sisa 5 bulan cicilan',
  },
  {
    id: 'debt-2',
    title: 'Pinjaman Teman (Budi)',
    creditor: 'Budi Santoso',
    totalAmount: 500000,
    remainingAmount: 500000,
    dueDate: '2026-12-10',
    type: 'piutang',
    status: 'active',
    note: 'Jatuh tempo awal bulan',
  },
];

function getDebtsStorageKey(ownerUid?: string): string {
  return `kasbon_debts_v1_${ownerUid || 'demo'}`;
}

function loadDebts(ownerUid?: string, isDemoMode?: boolean): DebtItem[] {
  try {
    const scoped = localStorage.getItem(getDebtsStorageKey(ownerUid));
    if (scoped) {
      const parsed = JSON.parse(scoped);
      if (Array.isArray(parsed)) return parsed;
    }
    const legacy = localStorage.getItem('kasbon_debts_v1');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return isDemoMode ? INITIAL_DEBTS : [];
}

export const DebtsTab: React.FC<DebtsTabProps> = ({
  ownerUid,
  isDemoMode = false,
  masked = false,
  onBack,
  onNotify,
}) => {
  const [debts, setDebts] = useState<DebtItem[]>(() => loadDebts(ownerUid, isDemoMode));
  const migratedUidRef = useRef<string | null>(null);
  const isCloudEnabled = !isDemoMode && Boolean(ownerUid) && ownerUid !== 'demo-user';

  useEffect(() => {
    if (!isCloudEnabled || !ownerUid) {
      setDebts(loadDebts(ownerUid, isDemoMode));
      return;
    }

    const unsub = subscribeUserDebts(
      ownerUid,
      (cloudList) => {
        if (cloudList.length === 0 && migratedUidRef.current !== ownerUid) {
          migratedUidRef.current = ownerUid;
          // Only migrate legacy unscoped data on first-ever sync (never resurrect after a wipe)
          const hasScopedCache = localStorage.getItem(getDebtsStorageKey(ownerUid)) !== null;
          if (!hasScopedCache) {
            try {
              const legacyRaw = localStorage.getItem('kasbon_debts_v1');
              const legacyParsed = legacyRaw ? JSON.parse(legacyRaw) : null;
              if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
                setDebts(legacyParsed);
                localStorage.setItem(getDebtsStorageKey(ownerUid), JSON.stringify(legacyParsed));
                localStorage.removeItem('kasbon_debts_v1');
                void Promise.allSettled(
                  legacyParsed.map((item: DebtItem) => saveUserDebtDoc(ownerUid, item))
                );
                return;
              }
            } catch {
              // ignore legacy migration parse errors
            }
          }
        }
        migratedUidRef.current = ownerUid;
        setDebts(cloudList);
        try {
          localStorage.setItem(getDebtsStorageKey(ownerUid), JSON.stringify(cloudList));
        } catch {
          // ignore storage cache errors
        }
      },
      () => {
        // Fallback to local cache when offline
        setDebts(loadDebts(ownerUid, false));
      }
    );

    return () => unsub();
  }, [ownerUid, isDemoMode, isCloudEnabled]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [creditor, setCreditor] = useState('');
  const [amount, setAmount] = useState('');
  const [remaining, setRemaining] = useState('');
  const [dueDate, setDueDate] = useState(getTodayIsoDate());
  const [type, setType] = useState<DebtItem['type']>('utang_saya');
  const [note, setNote] = useState('');

  const saveToStorage = (list: DebtItem[]) => {
    setDebts(list);
    try {
      localStorage.setItem(getDebtsStorageKey(ownerUid), JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  };

  const totalUtangSaya = debts
    .filter((d) => d.type === 'utang_saya' && d.status === 'active')
    .reduce((acc, item) => acc + (Number(item.remainingAmount) || 0), 0);

  const totalPiutangOrangLain = debts
    .filter((d) => d.type === 'piutang' && d.status === 'active')
    .reduce((acc, item) => acc + (Number(item.remainingAmount) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const totalNum = Math.max(0, Number(amount.replace(/[^\d]/g, '')) || 0);
    const remNum =
      remaining.trim() === ''
        ? totalNum
        : Math.max(0, Number(remaining.replace(/[^\d]/g, '')) || 0);

    const payload: Omit<DebtItem, 'id'> = {
      title: title.trim(),
      creditor: creditor.trim() || 'Lainnya',
      totalAmount: totalNum,
      remainingAmount: remNum,
      dueDate,
      type,
      status: remNum <= 0 ? 'lunas' : 'active',
      note: note.trim(),
    };

    if (isCloudEnabled && ownerUid) {
      try {
        await saveUserDebtDoc(ownerUid, editingId ? { id: editingId, ...payload } : payload);
        onNotify(
          editingId
            ? 'Catatan pinjaman diperbarui di Firebase Cloud.'
            : 'Catatan pinjaman tersimpan di Firebase Cloud.'
        );
      } catch {
        onNotify('Gagal menyimpan ke Cloud. Periksa koneksi internet Anda.');
        return;
      }
    } else if (editingId) {
      const updated = debts.map((d) => (d.id === editingId ? { ...d, ...payload } : d));
      saveToStorage(updated);
      onNotify('Catatan pinjaman berhasil diperbarui.');
    } else {
      const newItem: DebtItem = {
        id: `debt-${Date.now()}`,
        ...payload,
      };
      saveToStorage([newItem, ...debts]);
      onNotify('Catatan pinjaman baru berhasil ditambahkan.');
    }

    setModalOpen(false);
    setEditingId(null);
    setTitle('');
    setCreditor('');
    setAmount('');
    setRemaining('');
    setNote('');
  };

  const handleMarkLunas = async (id: string) => {
    const target = debts.find((d) => d.id === id);
    if (!target) return;
    if (isCloudEnabled && ownerUid) {
      try {
        await saveUserDebtDoc(ownerUid, {
          ...target,
          remainingAmount: 0,
          status: 'lunas',
        });
        onNotify('Pinjaman ditandai Lunas & tersinkronisasi di Cloud.');
      } catch {
        onNotify('Gagal memperbarui status pinjaman.');
      }
      return;
    }
    const updated = debts.map((d) =>
      d.id === id ? { ...d, remainingAmount: 0, status: 'lunas' as const } : d
    );
    saveToStorage(updated);
    onNotify('Pinjaman ditandai Lunas.');
  };

  const handleDelete = async (id: string) => {
    if (isCloudEnabled && ownerUid) {
      try {
        await deleteUserDebtDoc(ownerUid, id);
        onNotify('Catatan pinjaman dihapus dari Firebase Cloud.');
      } catch {
        onNotify('Gagal menghapus catatan pinjaman.');
      }
      return;
    }
    const updated = debts.filter((d) => d.id !== id);
    saveToStorage(updated);
    onNotify('Catatan pinjaman dihapus.');
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={onBack}
        topRightActions={
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setTitle('');
              setCreditor('');
              setAmount('');
              setRemaining('');
              setDueDate(getTodayIsoDate());
              setType('utang_saya');
              setNote('');
              setModalOpen(true);
            }}
            className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tambah Pinjaman</span>
          </button>
        }
        eyebrow="PENCATATAN PINJAMAN KEUANGAN"
        title="Kelola Pinjaman"
        subtitle={`${debts.filter((d) => d.status === 'active').length} catatan pinjaman aktif berjalan`}
        badgeText={`${debts.filter((d) => d.status === 'active').length} Aktif`}
        badgeTone="neutral"
        stats={[
          {
            label: 'Total Pinjaman Saya (Kewajiban)',
            value: formatRupiah(totalUtangSaya, masked),
            valueTone: 'negative',
          },
          {
            label: 'Total Pinjaman Diberikan (Ke Orang Lain)',
            value: formatRupiah(totalPiutangOrangLain, masked),
            valueTone: 'positive',
          },
        ]}
      />

      {/* Debts List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {debts.map((item) => {
          const isUtangSaya = item.type === 'utang_saya';
          const isLunas = item.status === 'lunas';

          return (
            <div
              key={item.id}
              className={`bg-white dark:bg-[#1B1D1A] border rounded-3xl p-5 flex flex-col justify-between space-y-4 ${
                isLunas
                  ? 'border-[#EAE6DC] dark:border-[#2E312C] opacity-75'
                  : isUtangSaya
                    ? 'border-[#F3C6C2]/60 dark:border-[#5D312E]'
                    : 'border-[#C8E1CE] dark:border-[#2D4D35]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase ${
                        isUtangSaya
                          ? 'bg-[#FDECEB] text-[#9A3A31] dark:bg-[#3A201E] dark:text-[#F5B0A8]'
                          : 'bg-[#EAF3EC] text-[#081B2C] dark:bg-[#1B2D20] dark:text-[#86EFAC]'
                      }`}
                    >
                      {isUtangSaya ? 'Pinjaman Saya' : 'Pinjaman Diberikan'}
                    </span>
                    {isLunas && (
                      <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                        Lunas
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] break-words">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                    Pihak terkait:{' '}
                    <strong className="text-[#1F1D18] dark:text-white">{item.creditor}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!isLunas && (
                    <button
                      type="button"
                      onClick={() => handleMarkLunas(item.id)}
                      title="Tandai Lunas"
                      aria-label={`Tandai lunas ${item.title}`}
                      className="w-8 h-8 rounded-xl bg-[#EAF3EC] dark:bg-[#1B2D20] text-[#081B2C] dark:text-[#86EFAC] hover:bg-[#D5EAD9] flex items-center justify-center cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Edit pinjaman ${item.title}`}
                    onClick={() => {
                      setEditingId(item.id);
                      setTitle(item.title);
                      setCreditor(item.creditor);
                      setAmount(String(item.totalAmount));
                      setRemaining(String(item.remainingAmount));
                      setDueDate(item.dueDate || getTodayIsoDate());
                      setType(item.type);
                      setNote(item.note);
                      setModalOpen(true);
                    }}
                    className="w-8 h-8 rounded-xl bg-[#F4F1EA] dark:bg-[#242622] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus pinjaman ${item.title}`}
                    onClick={() => handleDelete(item.id)}
                    className="w-8 h-8 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 pt-2 border-t border-[#F2ECE1] dark:border-[#272A25]">
                <div>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">Sisa Tagihan</p>
                  <p className="text-sm font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5">
                    {formatRupiah(item.remainingAmount, masked)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">Jatuh Tempo</p>
                  <p className="text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] mt-1">
                    {item.dueDate || '-'}
                  </p>
                </div>
              </div>

              {item.note && (
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] italic">
                  Catatan: {item.note}
                </p>
              )}
            </div>
          );
        })}

        {debts.length === 0 && (
          <div className="col-span-full py-12 px-4 text-center space-y-2 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl">
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada catatan pinjaman
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
              Klik tombol Tambah Pinjaman di atas untuk mulai mencatat pinjaman keuangan.
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit Pinjaman Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#171917] border border-transparent dark:border-[#2C2F2B] w-full sm:max-w-[460px] max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {editingId ? 'Edit Catatan Pinjaman' : 'Tambah Catatan Pinjaman'}
              </h3>
              <button
                type="button"
                aria-label="Tutup modal pinjaman"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Jenis Pencatatan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setType('utang_saya')}
                    className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      type === 'utang_saya'
                        ? 'bg-[#9A3A31] text-white shadow-xs'
                        : 'bg-[#F4F1EA] dark:bg-[#222521] text-[#7A7468]'
                    }`}
                  >
                    Pinjaman Saya (Kewajiban)
                  </button>
                  <button
                    type="button"
                    onClick={() => setType('piutang')}
                    className={`py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                      type === 'piutang'
                        ? 'bg-[#102A43] text-white shadow-xs'
                        : 'bg-[#F4F1EA] dark:bg-[#222521] text-[#7A7468]'
                    }`}
                  >
                    Pinjaman Diberikan
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Judul / Keperluan
                </label>
                <input
                  type="text"
                  maxLength={80}
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Mis. Cicilan Motor / Pinjaman Budi"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Pihak Terkait (Pemberi / Peminjam)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={creditor}
                  onChange={(e) => setCreditor(e.target.value)}
                  placeholder="Mis. Bank BCA / Budi Santoso"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Total Nominal (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Sisa Tagihan (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={remaining}
                    onChange={(e) => setRemaining(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Kosongkan jika sama"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Tanggal Jatuh Tempo
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Catatan (opsional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Mis. Cicilan dibayar tiap tanggal 25"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-sm font-bold cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Pinjaman'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
