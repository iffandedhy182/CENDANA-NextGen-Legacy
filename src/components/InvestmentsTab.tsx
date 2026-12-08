import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, Pencil, X } from 'lucide-react';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { formatRupiah, getTodayIsoDate } from '../utils/finance';
import type { WalletColorTheme } from '../types/kasbon';
import {
  deleteUserInvestmentDoc,
  saveUserInvestmentDoc,
  subscribeUserInvestments,
} from '../services/kasbonStore';

export interface InvestmentItem {
  id: string;
  name: string;
  category: 'Emas' | 'Reksadana' | 'Saham' | 'Kripto' | 'Deposito' | 'Properti' | 'Lainnya';
  initialCapital: number;
  currentValue: number;
  date: string;
  note: string;
  colorTheme: WalletColorTheme;
}

interface InvestmentsTabProps {
  ownerUid?: string;
  isDemoMode?: boolean;
  masked?: boolean;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

const INITIAL_INVESTMENTS: InvestmentItem[] = [
  {
    id: 'inv-1',
    name: 'Emas Batangan Antam',
    category: 'Emas',
    initialCapital: 5000000,
    currentValue: 5650000,
    date: '2026-01-15',
    note: 'Simpanan lindung nilai',
    colorTheme: 'gold',
  },
  {
    id: 'inv-2',
    name: 'Reksadana Pendapatan Tetap',
    category: 'Reksadana',
    initialCapital: 3000000,
    currentValue: 3250000,
    date: '2026-02-10',
    note: 'Bibit / Bareksa',
    colorTheme: 'teal',
  },
];

function getInvestmentsStorageKey(ownerUid?: string): string {
  return `kasbon_investments_v1_${ownerUid || 'demo'}`;
}

function loadInvestments(ownerUid?: string, isDemoMode?: boolean): InvestmentItem[] {
  try {
    const scoped = localStorage.getItem(getInvestmentsStorageKey(ownerUid));
    if (scoped) {
      const parsed = JSON.parse(scoped);
      if (Array.isArray(parsed)) return parsed;
    }
    const legacy = localStorage.getItem('kasbon_investments_v1');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return isDemoMode ? INITIAL_INVESTMENTS : [];
}

export const InvestmentsTab: React.FC<InvestmentsTabProps> = ({
  ownerUid,
  isDemoMode = false,
  masked = false,
  onBack,
  onNotify,
}) => {
  const [investments, setInvestments] = useState<InvestmentItem[]>(() =>
    loadInvestments(ownerUid, isDemoMode)
  );
  const migratedUidRef = useRef<string | null>(null);
  const isCloudEnabled = !isDemoMode && Boolean(ownerUid) && ownerUid !== 'demo-user';

  useEffect(() => {
    if (!isCloudEnabled || !ownerUid) {
      setInvestments(loadInvestments(ownerUid, isDemoMode));
      return;
    }

    const unsub = subscribeUserInvestments(
      ownerUid,
      (cloudList) => {
        if (cloudList.length === 0 && migratedUidRef.current !== ownerUid) {
          migratedUidRef.current = ownerUid;
          // Only migrate legacy unscoped data on first-ever sync (never resurrect after a wipe)
          const hasScopedCache = localStorage.getItem(getInvestmentsStorageKey(ownerUid)) !== null;
          if (!hasScopedCache) {
            try {
              const legacyRaw = localStorage.getItem('kasbon_investments_v1');
              const legacyParsed = legacyRaw ? JSON.parse(legacyRaw) : null;
              if (Array.isArray(legacyParsed) && legacyParsed.length > 0) {
                setInvestments(legacyParsed);
                localStorage.setItem(
                  getInvestmentsStorageKey(ownerUid),
                  JSON.stringify(legacyParsed)
                );
                localStorage.removeItem('kasbon_investments_v1');
                void Promise.allSettled(
                  legacyParsed.map((item: InvestmentItem) => saveUserInvestmentDoc(ownerUid, item))
                );
                return;
              }
            } catch {
              // ignore legacy migration parse errors
            }
          }
        }
        migratedUidRef.current = ownerUid;
        setInvestments(cloudList);
        try {
          localStorage.setItem(getInvestmentsStorageKey(ownerUid), JSON.stringify(cloudList));
        } catch {
          // ignore cache errors
        }
      },
      () => {
        setInvestments(loadInvestments(ownerUid, false));
      }
    );

    return () => unsub();
  }, [ownerUid, isDemoMode, isCloudEnabled]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InvestmentItem['category']>('Emas');
  const [capital, setCapital] = useState('');
  const [currentVal, setCurrentVal] = useState('');
  const [note, setNote] = useState('');

  const saveToStorage = (list: InvestmentItem[]) => {
    setInvestments(list);
    try {
      localStorage.setItem(getInvestmentsStorageKey(ownerUid), JSON.stringify(list));
    } catch {
      // ignore storage errors
    }
  };

  const totalCapital = investments.reduce((acc, item) => acc + (Number(item.initialCapital) || 0), 0);
  const totalValuation = investments.reduce((acc, item) => acc + (Number(item.currentValue) || 0), 0);
  const totalReturn = totalValuation - totalCapital;
  const returnPct = totalCapital > 0 ? (totalReturn / totalCapital) * 100 : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const capNum = Math.max(0, Number(capital.replace(/[^\d]/g, '')) || 0);
    const valNum = Math.max(0, Number(currentVal.replace(/[^\d]/g, '')) || capNum);
    const existingItem = editingId ? investments.find((i) => i.id === editingId) : undefined;
    const payload: Omit<InvestmentItem, 'id'> = {
      name: name.trim(),
      category,
      initialCapital: capNum,
      currentValue: valNum,
      date: existingItem?.date || getTodayIsoDate(),
      note: note.trim(),
      colorTheme:
        existingItem?.colorTheme ||
        (category === 'Emas' ? 'gold' : category === 'Reksadana' ? 'teal' : 'forest'),
    };

    if (isCloudEnabled && ownerUid) {
      try {
        await saveUserInvestmentDoc(ownerUid, editingId ? { id: editingId, ...payload } : payload);
        onNotify(
          editingId
            ? 'Portofolio investasi diperbarui di Firebase Cloud.'
            : 'Investasi baru tersimpan di Firebase Cloud.'
        );
      } catch {
        onNotify('Gagal menyimpan investasi ke Cloud.');
        return;
      }
    } else if (editingId) {
      const updated = investments.map((inv) =>
        inv.id === editingId ? { ...inv, ...payload } : inv
      );
      saveToStorage(updated);
      onNotify('Portofolio investasi berhasil diperbarui.');
    } else {
      const newItem: InvestmentItem = {
        id: `inv-${Date.now()}`,
        ...payload,
      };
      saveToStorage([newItem, ...investments]);
      onNotify('Investasi baru berhasil ditambahkan.');
    }

    setModalOpen(false);
    setEditingId(null);
    setName('');
    setCapital('');
    setCurrentVal('');
    setNote('');
  };

  const handleDelete = async (id: string) => {
    if (isCloudEnabled && ownerUid) {
      try {
        await deleteUserInvestmentDoc(ownerUid, id);
        onNotify('Investasi dihapus dari Firebase Cloud.');
      } catch {
        onNotify('Gagal menghapus investasi.');
      }
      return;
    }
    const updated = investments.filter((i) => i.id !== id);
    saveToStorage(updated);
    onNotify('Investasi dihapus.');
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
              setName('');
              setCategory('Emas');
              setCapital('');
              setCurrentVal('');
              setNote('');
              setModalOpen(true);
            }}
            className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tambah Investasi</span>
          </button>
        }
        eyebrow="PORTOFOLIO KEKAYAAN & INVESTASI"
        title="Kelola Investasi & Aset"
        subtitle={`${investments.length} instrumen investasi aktif tercatat`}
        badgeText={`${totalReturn >= 0 ? '+' : ''}${returnPct.toFixed(1)}%`}
        badgeTone={totalReturn >= 0 ? 'positive' : 'negative'}
        stats={[
          {
            label: 'Total Valuasi Saat Ini',
            value: formatRupiah(totalValuation, masked),
          },
          {
            label: 'Total Modal Awal',
            value: formatRupiah(totalCapital, masked),
          },
          {
            label: 'Total Keuntungan / (Rugi)',
            value: `${totalReturn >= 0 ? '+' : ''}${formatRupiah(totalReturn, masked)}`,
            valueTone: totalReturn >= 0 ? 'positive' : 'negative',
          },
        ]}
      />

      {/* Investment Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {investments.map((inv) => {
          const diff = inv.currentValue - inv.initialCapital;
          const pct = inv.initialCapital > 0 ? (diff / inv.initialCapital) * 100 : 0;
          const isProfit = diff >= 0;

          return (
            <div
              key={inv.id}
              className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 flex flex-col justify-between space-y-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1 min-w-0">
                  <span className="inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold uppercase bg-[#F4F1EA] dark:bg-[#252823] text-[#5E594F] dark:text-[#C8C3B8]">
                    {inv.category}
                  </span>
                  <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] break-words">
                    {inv.name}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Edit investasi ${inv.name}`}
                    onClick={() => {
                      setEditingId(inv.id);
                      setName(inv.name);
                      setCategory(inv.category);
                      setCapital(String(inv.initialCapital));
                      setCurrentVal(String(inv.currentValue));
                      setNote(inv.note);
                      setModalOpen(true);
                    }}
                    className="w-8 h-8 rounded-xl bg-[#F4F1EA] dark:bg-[#242622] hover:bg-[#EAE5D9] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus investasi ${inv.name}`}
                    onClick={() => handleDelete(inv.id)}
                    className="w-8 h-8 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F8D7D5] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-3 pt-2 border-t border-[#F2ECE1] dark:border-[#272A25]">
                <div>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">Valuasi Sekarang</p>
                  <p className="text-sm font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5">
                    {formatRupiah(inv.currentValue, masked)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">Return / Profit</p>
                  <p
                    className={`text-sm font-extrabold font-num mt-0.5 ${
                      isProfit ? 'text-[#081B2C] dark:text-[#86EFAC]' : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {isProfit ? '+' : ''}
                    {formatRupiah(diff, masked)} ({isProfit ? '+' : ''}
                    {pct.toFixed(1)}%)
                  </p>
                </div>
              </div>

              {inv.note && (
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] italic">
                  Catatan: {inv.note}
                </p>
              )}
            </div>
          );
        })}

        {investments.length === 0 && (
          <div className="col-span-full py-12 px-4 text-center space-y-2 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl">
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada portofolio investasi
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
              Klik tombol Tambah Investasi di atas untuk mulai mencatat emas, reksadana, saham, atau deposito Anda.
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit Investment Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#171917] border border-transparent dark:border-[#2C2F2B] w-full sm:max-w-[460px] max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {editingId ? 'Edit Portofolio Investasi' : 'Tambah Portofolio Investasi'}
              </h3>
              <button
                type="button"
                aria-label="Tutup modal investasi"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Nama Aset / Investasi
                </label>
                <input
                  type="text"
                  maxLength={60}
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mis. Emas Antam / Reksadana Syariah"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as InvestmentItem['category'])}
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  <option value="Emas">Emas / Logam Mulia</option>
                  <option value="Reksadana">Reksadana</option>
                  <option value="Saham">Saham</option>
                  <option value="Kripto">Kripto</option>
                  <option value="Deposito">Deposito</option>
                  <option value="Properti">Properti</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Modal Awal (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={capital}
                    onChange={(e) => setCapital(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Valuasi Kini (Rp)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={currentVal}
                    onChange={(e) => setCurrentVal(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                  Keterangan (opsional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Mis. Disimpan di brankas rumah"
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#222521] text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-sm font-bold cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Simpan Investasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
