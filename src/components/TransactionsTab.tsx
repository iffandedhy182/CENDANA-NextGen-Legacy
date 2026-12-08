import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type { SavingsGoal, Transaction, Wallet } from '../types/kasbon';
import {
  computeTransactionsPeriodSummary,
  formatGroupDateID,
  formatMonthYearID,
  formatPaymentChannelLabel,
  formatRupiah,
  formatWalletLabel,
  getSavingsAdjustmentDirection,
  getTransactionHeaderLabel,
  isDirectTransferExpense,
  isSavingsTransaction,
} from '../utils/finance';
import { FeatureHeroHeader } from './FeatureHeroHeader';

export type TxTypeFilter =
  | 'all'
  | 'expense'
  | 'income'
  | 'direct_transfer'
  | 'wallet_transfer'
  | 'savings';

interface TransactionsTabProps {
  transactions: Transaction[];
  wallets: Wallet[];
  savingsGoals?: SavingsGoal[];
  selectedYear: number;
  selectedMonth: number;
  masked: boolean;
  isDeveloper?: boolean;
  initialWalletFilter?: string;
  initialTypeFilter?: TxTypeFilter;
  onBackToBeranda?: () => void;
  onChangeMonth: (delta: number) => void;
  onAddTransaction: () => void;
  onAddDirectTransfer: () => void;
  onSelectTransaction: (tx: Transaction) => void;
  onDeleteTransaction?: (tx: Transaction) => Promise<void>;
  onClearAllTransactions?: () => Promise<void>;
}

export const TransactionsTab: React.FC<TransactionsTabProps> = ({
  transactions,
  wallets,
  savingsGoals = [],
  selectedYear,
  selectedMonth,
  masked,
  isDeveloper = false,
  initialWalletFilter = 'all',
  initialTypeFilter = 'all',
  onBackToBeranda,
  onChangeMonth,
  onAddTransaction,
  onAddDirectTransfer,
  onSelectTransaction,
  onDeleteTransaction,
  onClearAllTransactions,
}) => {
  const [selectedWalletId, setSelectedWalletId] = useState<string>(initialWalletFilter);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<TxTypeFilter>(initialTypeFilter);
  const [showFilters, setShowFilters] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [confirmTargetTx, setConfirmTargetTx] = useState<Transaction | null>(null);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [selectedTxIds, setSelectedTxIds] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // Smooth mouse drag-to-scroll on desktop while letting native touch-pan-x handle smartphones
  const chipScrollerRef = useRef<HTMLDivElement | null>(null);
  const dragScrollRef = useRef<{ active: boolean; startX: number; startLeft: number; dragged: boolean }>({
    active: false,
    startX: 0,
    startLeft: 0,
    dragged: false,
  });

  React.useEffect(() => {
    setSelectedWalletId(initialWalletFilter);
  }, [initialWalletFilter]);

  React.useEffect(() => {
    setTypeFilter(initialTypeFilter);
  }, [initialTypeFilter]);

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, formatWalletLabel(w.name)])),
    [wallets]
  );

  const monthFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      const parts = tx.date.split('-').map(Number);
      if (parts[0] !== selectedYear || parts[1] - 1 !== selectedMonth) return false;

      if (
        selectedWalletId !== 'all' &&
        tx.walletId !== selectedWalletId &&
        tx.toWalletId !== selectedWalletId
      ) {
        return false;
      }

      if (typeFilter === 'expense' && (tx.type !== 'expense' || isSavingsTransaction(tx, savingsGoals))) {
        return false;
      }
      if (typeFilter === 'income' && tx.type !== 'income') return false;
      if (typeFilter === 'direct_transfer' && !isDirectTransferExpense(tx)) return false;
      if (typeFilter === 'wallet_transfer' && tx.type !== 'transfer') return false;
      if (typeFilter === 'savings' && !isSavingsTransaction(tx, savingsGoals)) return false;

      if (q) {
        const hit =
          tx.title.toLowerCase().includes(q) ||
          tx.categoryName.toLowerCase().includes(q) ||
          tx.personName.toLowerCase().includes(q) ||
          tx.place.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [transactions, savingsGoals, selectedYear, selectedMonth, selectedWalletId, typeFilter, search]);

  const periodSummary = useMemo(
    () => computeTransactionsPeriodSummary(monthFiltered, savingsGoals),
    [monthFiltered, savingsGoals]
  );

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, Transaction[]>();
    for (const tx of monthFiltered) {
      const existing = groups.get(tx.date) ?? [];
      existing.push(tx);
      groups.set(tx.date, existing);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [monthFiltered]);

  const handleChipPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !chipScrollerRef.current) return;
    dragScrollRef.current = {
      active: true,
      startX: e.clientX,
      startLeft: chipScrollerRef.current.scrollLeft,
      dragged: false,
    };
  };

  const handleChipPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragScrollRef.current.active || !chipScrollerRef.current) return;
    const dx = e.clientX - dragScrollRef.current.startX;
    if (Math.abs(dx) > 4) {
      dragScrollRef.current.dragged = true;
    }
    chipScrollerRef.current.scrollLeft = dragScrollRef.current.startLeft - dx;
  };

  const handleChipPointerUp = () => {
    dragScrollRef.current.active = false;
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={onBackToBeranda}
        eyebrow="RIWAYAT ARUS KAS"
        title="Transaksi"
        subtitle={`Periode ${formatMonthYearID(selectedYear, selectedMonth)}`}
        badgeText={`${monthFiltered.length} Transaksi`}
        badgeTone={periodSummary.netCashflow >= 0 ? 'positive' : 'negative'}
        stats={[
          {
            label: 'Selisih Bersih',
            value: `${periodSummary.netCashflow >= 0 ? '+' : ''}${formatRupiah(
              periodSummary.netCashflow,
              masked
            )}`,
            valueTone: periodSummary.netCashflow >= 0 ? 'positive' : 'negative',
          },
          {
            label: 'Total Pemasukan',
            value: formatRupiah(periodSummary.totalIncome, masked),
          },
          {
            label: 'Total Pengeluaran',
            value: formatRupiah(periodSummary.totalExpense, masked),
            valueTone: 'gold',
          },
        ]}
      />

      {isDeveloper && confirmClearAll && onClearAllTransactions && (
        <div className="rounded-2xl bg-[#FDECEB] dark:bg-[#3A201E] border border-[#F3C6C2] dark:border-[#5D312E] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8]">
            Hapus seluruh {transactions.length} riwayat transaksi di akun ini? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={clearingAll}
              onClick={async () => {
                setClearingAll(true);
                try {
                  await onClearAllTransactions();
                  setConfirmClearAll(false);
                } finally {
                  setClearingAll(false);
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {clearingAll ? 'Menghapus...' : 'Ya, Hapus Semua'}
            </button>
            <button
              type="button"
              disabled={clearingAll}
              onClick={() => setConfirmClearAll(false)}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#232622] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {deleteError && (
        <div className="rounded-2xl bg-[#FDECEB] dark:bg-[#3A201E] border border-[#F3C6C2] dark:border-[#5D312E] p-3.5 flex items-center justify-between gap-2.5">
          <p className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8]">{deleteError}</p>
          <button
            type="button"
            onClick={() => setDeleteError(null)}
            aria-label="Tutup pesan error"
            className="w-7 h-7 rounded-lg bg-white/70 dark:bg-[#232622] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Month Switcher Card */}
      <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChangeMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center">
          <p className="text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
            {formatMonthYearID(selectedYear, selectedMonth)}
          </p>
          <p className="text-[11px] font-medium text-[#8C6D1F] dark:text-[#E2BC59]">
            {monthFiltered.length} transaksi tercatat
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChangeMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* WALLET horizontal touch-swipeable selector */}
      <div className="space-y-1.5">
        <p className="text-[10px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589] px-0.5">
          WALLET
        </p>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-scroll-x snap-x snap-proximity scroll-px-1 bg-[#F4F1EA] dark:bg-[#1E201D] border border-[#EAE6DC] dark:border-[#2C2F2B] p-1 rounded-xl">
          <button
            type="button"
            onClick={(e) => {
              setSelectedWalletId('all');
              e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
            }}
            className={`h-8 px-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 snap-start cursor-pointer inline-flex items-center justify-center ${
              selectedWalletId === 'all'
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] border border-[#E5E0D5] dark:border-[#3A3E38] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                : 'border border-transparent text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
            }`}
          >
            Semua Wallet
          </button>
          {wallets.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={(e) => {
                setSelectedWalletId(w.id);
                e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
              }}
              className={`h-8 px-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 snap-start cursor-pointer inline-flex items-center justify-center ${
                selectedWalletId === w.id
                  ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] border border-[#E5E0D5] dark:border-[#3A3E38] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                  : 'border border-transparent text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
              }`}
            >
              {formatWalletLabel(w.name)}
            </button>
          ))}
        </div>
      </div>

      {/* Search + Filter row */}
      <div className="flex items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[#8C867A] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari transaksi..."
            aria-label="Cari transaksi"
            className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#1E201D] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/40"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowFilters((p) => !p)}
          className={`min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            showFilters || typeFilter !== 'all'
              ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white'
              : 'bg-[#F4F1EA] dark:bg-[#1E201D] text-[#1F1D18] dark:text-[#F3F1EB]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
          <span>Filter{typeFilter !== 'all' ? ' · 1' : ''}</span>
        </button>
      </div>

      {/* Horizontal Touch-Swipeable Filter Chips (Semua Jenis | Pengeluaran | Pemasukan | Transfer Direct) */}
      <div className="space-y-2">
        <div className="relative -mx-1 px-1">
          <div
            ref={chipScrollerRef}
            data-testid="tx-type-chip-scroller"
            onPointerDown={handleChipPointerDown}
            onPointerMove={handleChipPointerMove}
            onPointerUp={handleChipPointerUp}
            onPointerCancel={handleChipPointerUp}
            onPointerLeave={handleChipPointerUp}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-scroll-x snap-x snap-proximity pr-8 py-0.5 cursor-grab active:cursor-grabbing"
          >
            {(
              [
                { id: 'all', label: 'Semua Jenis' },
                { id: 'expense', label: 'Pengeluaran' },
                { id: 'income', label: 'Pemasukan' },
                { id: 'savings', label: 'NabungYuk!!' },
                { id: 'direct_transfer', label: 'Transfer Direct' },
              ] as const
            ).map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={(e) => {
                  if (dragScrollRef.current.dragged) {
                    dragScrollRef.current.dragged = false;
                    return;
                  }
                  setTypeFilter(chip.id);
                  e.currentTarget.scrollIntoView({
                    behavior: 'smooth',
                    inline: 'center',
                    block: 'nearest',
                  });
                }}
                className={`min-h-[40px] px-3.5 py-2 rounded-2xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 snap-start cursor-pointer ${
                  typeFilter === chip.id
                    ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white shadow-xs'
                    : 'bg-[#F4F1EA] dark:bg-[#1E201D] text-[#5E594F] dark:text-[#A39E93] hover:bg-[#EAE5D9] dark:hover:bg-[#2A2D28]'
                }`}
              >
                {chip.label}
              </button>
            ))}

            {typeFilter === 'wallet_transfer' && (
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-semibold bg-[#5E8B94] text-white whitespace-nowrap shrink-0 snap-start cursor-pointer"
              >
                <span>Riwayat Transfer Wallet</span>
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {/* Subtle mobile right-edge fade affordance indicating swipeable chips */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-7 bg-gradient-to-l from-[#FAF8F3] dark:from-[#121311] to-transparent sm:hidden"
          />
        </div>

        {/* Context banner when Transfer Direct is selected */}
        {typeFilter === 'direct_transfer' && (
          <div className="bg-[#FAF5E8] dark:bg-[#242117] border border-[#EAE0C3] dark:border-[#3D3620] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                Catatan Pengeluaran Transfer Direct (Antar / Sesama Bank)
              </p>
              <p className="text-[11px] text-[#7A7468] dark:text-[#A39E93]">
                Menampilkan pembayaran transfer langsung ke rekening bank atau E-Wallet pihak lain
              </p>
            </div>
            <button
              type="button"
              onClick={onAddDirectTransfer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Catat Transfer Direct</span>
            </button>
          </div>
        )}
      </div>

      {/* Grouped Daily Timeline */}
      {groupedByDate.length === 0 ? (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]">
            {typeFilter === 'direct_transfer'
              ? 'Belum ada catatan Transfer Direct di bulan ini'
              : 'Belum ada transaksi di bulan ini'}
          </p>
          <p className="text-xs text-[#7A7468] dark:text-[#A39E93]">
            {typeFilter === 'direct_transfer'
              ? 'Catat transfer pengeluaran antar bank atau sesama bank lengkap dengan penerima dan biaya admin.'
              : 'Catat transaksi pengeluaran, pemasukan, atau transfer direct bank untuk memantau arus kas.'}
          </p>
          {typeFilter === 'direct_transfer' && (
            <button
              type="button"
              onClick={onAddDirectTransfer}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Transfer Direct Baru</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map(([dateKey, items]) => {
            const dayNet = items.reduce((sum, tx) => {
              if (tx.type === 'transfer') return sum - (tx.adminFee || 0);
              if (isSavingsTransaction(tx, savingsGoals)) return sum - (tx.adminFee || 0);
              return sum + (tx.type === 'income' ? tx.amount : -(tx.amount + (tx.adminFee || 0)));
            }, 0);

            return (
              <div key={dateKey} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        dayNet >= 0 ? 'bg-[#52835B]' : 'bg-[#9D6159]'
                      }`}
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {formatGroupDateID(dateKey)}
                    </h3>
                  </div>
                  <span
                    className={`text-xs font-bold font-num ${
                      dayNet >= 0
                        ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                        : 'text-[#8B4F47] dark:text-[#F09A90]'
                    }`}
                  >
                    {dayNet >= 0 ? '↑ ' : '↓ '}
                    {formatRupiah(Math.abs(dayNet), masked)}
                  </span>
                </div>

                <div className="pl-3 sm:pl-4 border-l border-[#EAE6DC] dark:border-[#2E312C] ml-1 space-y-2.5">
                  {items.map((tx) => {
                    const inflow = tx.type === 'income';
                    const isTransfer = tx.type === 'transfer';
                    const isSavAlloc = tx.type === 'savings_allocate';
                    const isSavRelease = tx.type === 'savings_release';
                    const isSavAdjust = tx.type === 'savings_adjust';
                    const isSavAny = isSavingsTransaction(tx, savingsGoals);
                    const savAdjDir = isSavAdjust ? getSavingsAdjustmentDirection(tx) : 'up';
                    const isDirect = isDirectTransferExpense(tx);
                    const channelLabel = formatPaymentChannelLabel(tx.needOrWant);
                    const headerLabel = getTransactionHeaderLabel(tx);
                    const initial = (tx.personName || headerLabel || 'K')[0].toUpperCase();
                    const walletName = walletMap.get(tx.walletId) || 'Wallet';
                    const toWalletName = tx.toWalletId
                      ? walletMap.get(tx.toWalletId) || 'Wallet Tujuan'
                      : '';
                    const subMetaItems: Array<{ key: string; content: React.ReactNode }> = [];
                    if (tx.time) {
                      subMetaItems.push({
                        key: 'time',
                        content: <span className="font-mono-num">{tx.time}</span>,
                      });
                    }
                    if (isSavAny) {
                      subMetaItems.push({
                        key: 'savings_kind',
                        content: (
                          <span className="font-semibold text-[#8C6D1F] dark:text-[#E2BC59]">
                            {isSavRelease
                              ? 'Pelepasan Tabungan'
                              : isSavAdjust
                                ? 'Penyesuaian Goal'
                                : 'Alokasi Tabungan (Virtual)'}
                          </span>
                        ),
                      });
                    }
                    if (isTransfer && toWalletName) {
                      subMetaItems.push({
                        key: 'route',
                        content: (
                          <span className="font-medium text-[#5E594F] dark:text-[#C8C3B8]">
                            {walletName} → {toWalletName}
                          </span>
                        ),
                      });
                    }
                    if (channelLabel) {
                      subMetaItems.push({
                        key: 'channel',
                        content: (
                          <span className="font-semibold text-[#102A43] dark:text-[#E2BC59]">
                            {channelLabel}
                          </span>
                        ),
                      });
                    }
                    if (tx.place && !isSavAdjust) {
                      subMetaItems.push({
                        key: 'place',
                        content: <span>{tx.place}</span>,
                      });
                    }

                    const amountPrefix = isTransfer
                      ? '⇄ '
                      : inflow
                        ? '+'
                        : isSavRelease
                          ? '↩ '
                          : isSavAdjust
                            ? savAdjDir === 'down'
                              ? '-'
                              : '+'
                            : isSavAny
                              ? '⇄ '
                              : '-';

                    return (
                      <div
                        key={tx.id}
                        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#D4CCB8] dark:hover:border-[#42463E] rounded-2xl flex items-center justify-between gap-1.5 sm:gap-2 transition-all pr-2"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectTransaction(tx)}
                          className="flex-1 min-w-0 text-left p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <div className="flex flex-col items-center gap-1 shrink-0 w-9 sm:w-10">
                              <span
                                className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                                  isTransfer
                                    ? 'bg-[#5E8B94]'
                                    : isSavRelease
                                      ? 'bg-[#2E6A40]'
                                      : isSavAny
                                        ? 'bg-[#102A43]'
                                        : isDirect
                                          ? 'bg-[#C8AD7F]'
                                          : inflow
                                            ? 'bg-[#52835B]'
                                            : 'bg-[#9D6159]'
                                }`}
                              >
                                {isSavAny ? <PiggyBank className="w-4 h-4" /> : initial}
                              </span>
                              {tx.personName && (
                                <span className="text-[10px] text-[#7A7468] dark:text-[#9A9589] text-center leading-tight break-words max-w-[54px]">
                                  {tx.personName.split(' ')[0]}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                                {headerLabel}
                              </p>
                              <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-xs text-[#7A7468] dark:text-[#9A9589]">
                                {subMetaItems.length > 0 ? (
                                  subMetaItems.map((item, idx) => (
                                    <React.Fragment key={item.key}>
                                      {idx > 0 && <span aria-hidden="true">·</span>}
                                      {item.content}
                                    </React.Fragment>
                                  ))
                                ) : (
                                  <span>{inflow ? 'Pemasukan' : 'Pengeluaran'}</span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 space-y-0.5">
                            <p
                              className={`text-xs sm:text-sm font-extrabold font-num whitespace-nowrap ${
                                isTransfer
                                  ? 'text-[#5E8B94] dark:text-[#82B6C0]'
                                  : isSavRelease
                                    ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                                    : isSavAny
                                      ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
                                      : inflow
                                        ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                                        : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                              }`}
                            >
                              {amountPrefix}
                              {formatRupiah(tx.amount, masked)}
                            </p>
                            <p className="text-[11px] font-medium text-[#7A7468] dark:text-[#9A9589]">
                              {isSavAdjust && !tx.walletId ? 'Penyesuaian Manual' : walletName}
                              {tx.adminFee > 0 && (
                                <span className="text-[#9D6159] dark:text-[#F09A90] font-num">
                                  {' '}
                                  · +Fee {formatRupiah(tx.adminFee, masked)}
                                </span>
                              )}
                            </p>
                          </div>
                        </button>

                        {onDeleteTransaction && (
                          <div className="flex items-center gap-2 shrink-0">
                            {multiSelectMode && (
                              <input
                                type="checkbox"
                                checked={selectedTxIds.has(tx.id)}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  const next = new Set(selectedTxIds);
                                  if (e.target.checked) next.add(tx.id);
                                  else next.delete(tx.id);
                                  setSelectedTxIds(next);
                                }}
                                aria-label={`Pilih transaksi ${headerLabel}`}
                                className="w-4 h-4 rounded text-[#102A43] focus:ring-[#102A43] cursor-pointer"
                              />
                            )}
                            <button
                              type="button"
                              disabled={deletingTxId === tx.id}
                              aria-label={`Hapus transaksi ${headerLabel}`}
                              title="Hapus transaksi ini"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmTargetTx(tx);
                              }}
                              className="w-9 h-9 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F9D7D4] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Popup Modal */}
      {confirmTargetTx && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-xl space-y-4 border border-[#EAE6DC] dark:border-[#2E312C]">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Hapus Transaksi?
              </h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Pilih tindakan untuk transaksi &quot;{getTransactionHeaderLabel(confirmTargetTx)}&quot;:
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                disabled={deletingTxId === confirmTargetTx.id}
                onClick={async () => {
                  const tx = confirmTargetTx;
                  setConfirmTargetTx(null);
                  setDeletingTxId(tx.id);
                  try {
                    await onDeleteTransaction?.(tx);
                  } finally {
                    setDeletingTxId(null);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Hapus transaksi ini saja
              </button>
              <button
                type="button"
                onClick={() => {
                  setMultiSelectMode(true);
                  setSelectedTxIds(new Set([confirmTargetTx.id]));
                  setConfirmTargetTx(null);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#323630] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold transition-colors cursor-pointer"
              >
                Select beberapa transaksi
              </button>
              <button
                type="button"
                onClick={() => setConfirmTargetTx(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-[#F4F1EA] dark:hover:bg-[#252823] text-[#7A7468] dark:text-[#9A9589] text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Select Floating Bottom Bar */}
      {multiSelectMode && (
        <div className="fixed bottom-20 inset-x-4 z-40 max-w-[540px] mx-auto bg-[#26231D] dark:bg-[#C8AD7F] text-white rounded-2xl p-3 shadow-xl flex items-center justify-between gap-3 animate-fade-in">
          <p className="text-xs font-bold pl-1">
            Terpilih {selectedTxIds.size} transaksi
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMultiSelectMode(false);
                setSelectedTxIds(new Set());
              }}
              className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={selectedTxIds.size === 0 || bulkDeleting}
              onClick={async () => {
                setBulkDeleting(true);
                try {
                  for (const id of selectedTxIds) {
                    const tx = transactions.find((t) => t.id === id);
                    if (tx && onDeleteTransaction) {
                      await onDeleteTransaction(tx);
                    }
                  }
                  setMultiSelectMode(false);
                  setSelectedTxIds(new Set());
                } finally {
                  setBulkDeleting(false);
                }
              }}
              className="px-3 py-1.5 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {bulkDeleting ? 'Menghapus...' : `Hapus (${selectedTxIds.size})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

