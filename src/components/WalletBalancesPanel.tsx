import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  ArrowUpFromLine,
  Banknote,
  BellRing,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  GripVertical,
  Landmark,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  QrCode,
  ReceiptText,
  Smartphone,
  Sparkles,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import type {
  PaywallFeatureKey,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/kasbon';
import {
  computeNetWorth,
  computeNewBalanceFromOpeningBalance,
  computeWalletLedgerStats,
  formatMonthYearID,
  formatRupiah,
  formatShortDateID,
  formatWalletLabel,
  getMonthlyTransferHistory,
  getTodayIsoDate,
  getWalletCategoryGroup,
  moveWalletInGroup,
  reorderWalletsWithinGroup,
  sortWalletsByGroup,
  type WalletCategoryGroup,
} from '../utils/finance';
import { FREE_PLAN_LIMITS } from '../utils/subscription';
import { resolveWalletCardDesign } from '../utils/walletCardDesigns';
import {
  LOW_BALANCE_PRESET_AMOUNTS,
  loadWalletLowBalanceThresholds,
  resolveWalletLowBalanceStatus,
  saveWalletLowBalanceThreshold,
  type WalletLowBalanceThresholdMap,
} from '../utils/walletLowBalanceAlerts';
import {
  AuthenticBankPriorityBadge,
  CardNetworkMark,
  CardPatternOverlay,
  EmvChipAndContactless,
} from './AuthenticBankCardArtwork';
import { BankLogoBadge } from './BankLogoBadge';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { ProFeatureBadge } from './PlanBadge';
import { WalletPassStackView } from './WalletPassStackView';
import type { TransactionQuickPreset } from './modals/TransactionModal';
import { ACCOUNT_WIPED_EVENT } from '../services/kasbonStore';
import { loadActiveRoleTheme } from '../utils/displayPreferences';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

interface WalletBalancesPanelProps {
  wallets: Wallet[];
  transactions: Transaction[];
  savingsGoals?: SavingsGoal[];
  totalBalance: number;
  selectedYear: number;
  selectedMonth: number;
  masked: boolean;
  isPro?: boolean;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  onToggleMasked: () => void;
  onViewWalletMutasi: (walletId: string) => void;
  onOpenAddWallet: () => void;
  onOpenEditWallet?: (wallet: Wallet) => void;
  onUpdateWallet?: (
    walletId: string,
    updates: { name: string; balance: number; note: string; cardTier?: string }
  ) => Promise<void>;
  onDeleteWallet?: (wallet: Wallet) => Promise<void>;
  onReorderWallets?: (nextWallets: Wallet[]) => Promise<void>;
  onTransferWalletSubmit?: (payload: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    adminFee: number;
    date: string;
    note: string;
  }) => Promise<void>;
  onOpenTransferWallet: () => void;
  onOpenAddTransactionForWallet?: (walletId: string) => void;
  onOpenTransactionPreset?: (preset: TransactionQuickPreset) => void;
  onOpenManageWallets?: () => void;
  onBackToBeranda?: () => void;
}

const GROUP_SEQUENCE: Array<{ key: WalletCategoryGroup; indexLabel: string; title: string }> = [
  { key: 'cash', indexLabel: '1.', title: 'Dana Tunai' },
  { key: 'bank', indexLabel: '2.', title: 'Rekening Bank' },
  { key: 'ewallet', indexLabel: '3.', title: 'E-Wallet' },
];

const DONUT_PALETTE = [
  '#4F738E', // Slate Steel (primary reference tone)
  '#2F6344', // KasBon Forest
  '#7699B4', // Soft Steel Blue
  '#C8AD7F', // KasBon Gold
  '#5E8B94', // Deep Teal
  '#94B2C9', // Mist Blue
  '#7D8C6D', // Sage Olive
  '#A56B5E', // Warm Terracotta
];

function formatDotsNumeric(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  return `${sign}${abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function parseNumericDigits(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const num = Number(digits);
  return Number.isFinite(num) ? Math.min(1_000_000_000_000, Math.round(num)) : 0;
}

export const WalletBalancesPanel: React.FC<WalletBalancesPanelProps> = ({
  wallets,
  transactions,
  savingsGoals = [],
  totalBalance,
  selectedYear,
  selectedMonth,
  masked,
  isPro = false,
  onOpenUpgrade,
  onToggleMasked,
  onViewWalletMutasi,
  onOpenAddWallet,
  onOpenEditWallet,
  onUpdateWallet,
  onDeleteWallet,
  onReorderWallets,
  onTransferWalletSubmit,
  onOpenTransferWallet,
  onOpenAddTransactionForWallet,
  onOpenTransactionPreset,
  onBackToBeranda,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const vf = useFounderVisualFoundation(Boolean(loadActiveRoleTheme().isSuperuser));
  const sortedWallets = useMemo(() => sortWalletsByGroup(wallets), [wallets]);
  const isWalletLimitReached = !isPro && sortedWallets.length >= FREE_PLAN_LIMITS.maxWallets;
  const remainingSlots = Math.max(0, FREE_PLAN_LIMITS.maxWallets - sortedWallets.length);

  // Per-wallet ledger stats (Opening Balance + Masuk - Keluar - Tabungan = Saldo Saat Ini)
  const statsByWalletId = useMemo(() => {
    const map = new Map<string, ReturnType<typeof computeWalletLedgerStats>>();
    for (const w of sortedWallets) {
      map.set(w.id, computeWalletLedgerStats(w, transactions, savingsGoals));
    }
    return map;
  }, [sortedWallets, transactions, savingsGoals]);

  // Allocated Savings Ledger breakdown (Total Aset === totalBalance, zero double counting)
  const walletNetWorth = useMemo(
    () => computeNetWorth(sortedWallets, savingsGoals),
    [sortedWallets, savingsGoals]
  );

  // Grouped strictly: 1. Dana Tunai -> 2. Rekening Bank -> 3. E-Wallet
  const groupedWallets = useMemo(() => {
    return GROUP_SEQUENCE.map((g) => {
      const items = sortedWallets.filter((w) => getWalletCategoryGroup(w) === g.key);
      const subtotal = items.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
      return {
        ...g,
        items,
        subtotal,
      };
    });
  }, [sortedWallets]);

  // Donut chart segments (ordered strictly 1. Dana Tunai -> 2. Rekening Bank -> 3. E-Wallet)
  const [hoveredDonutId, setHoveredDonutId] = useState<string | null>(null);
  const donutData = useMemo(() => {
    const positiveSum = sortedWallets.reduce(
      (sum, w) => sum + Math.max(0, Number(w.balance) || 0),
      0
    );
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    const activePalette = vf
      ? [
          '#7EA6C4',
          '#6EE7B7',
          '#93C5FD',
          vf.metallicText || '#E5C78E',
          '#6EE7C8',
          '#B8CDE3',
          '#A8C894',
          '#F29F94',
        ]
      : DONUT_PALETTE;

    const segments = sortedWallets.map((w, idx) => {
      const posVal = Math.max(0, Number(w.balance) || 0);
      const ratio = positiveSum > 0 ? posVal / positiveSum : 0;
      const pct = positiveSum > 0 ? Math.round(ratio * 100) : 0;
      const dashLen = ratio * circumference;
      const dashOffset = -cumulative * circumference;
      cumulative += ratio;
      return {
        wallet: w,
        color: activePalette[idx % activePalette.length],
        positiveValue: posVal,
        ratio,
        pct,
        dashLen,
        dashOffset,
      };
    });

    return { positiveSum, radius, circumference, segments };
  }, [sortedWallets, vf]);

  const hoveredSegment = useMemo(
    () => donutData.segments.find((s) => s.wallet.id === hoveredDonutId) ?? null,
    [donutData.segments, hoveredDonutId]
  );

  // Inline opening balance editing state per wallet card
  const [openingDrafts, setOpeningDrafts] = useState<Record<string, string>>({});
  const [savingOpeningId, setSavingOpeningId] = useState<string | null>(null);
  const [openingErrors, setOpeningErrors] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  // Safe 2-step delete confirmation state
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Drag & Drop state (strictly within same group)
  const [draggedWalletId, setDraggedWalletId] = useState<string | null>(null);
  const [dragOverWalletId, setDragOverWalletId] = useState<string | null>(null);
  const [reorderNotice, setReorderNotice] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  // Smoothly animated open/closed detail drawer per card in Grid Cards mode
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);

  // Per-wallet configurable low-balance threshold alerts (persisted locally per wallet)
  const [lowBalanceThresholds, setLowBalanceThresholds] = useState<WalletLowBalanceThresholdMap>(
    () => loadWalletLowBalanceThresholds()
  );
  const [gridThresholdDrafts, setGridThresholdDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    const handleAccountWiped = () => {
      setLowBalanceThresholds({});
      setGridThresholdDrafts({});
      setExpandedCardId(null);
    };
    window.addEventListener(ACCOUNT_WIPED_EVENT, handleAccountWiped);
    return () => window.removeEventListener(ACCOUNT_WIPED_EVENT, handleAccountWiped);
  }, []);

  const handleChangeLowBalanceThreshold = (walletId: string, nextThreshold: number) => {
    setLowBalanceThresholds((prev) =>
      saveWalletLowBalanceThreshold(prev, walletId, nextThreshold)
    );
    setGridThresholdDrafts((prev) => {
      if (prev[walletId] === undefined) return prev;
      const copy = { ...prev };
      delete copy[walletId];
      return copy;
    });
  };

  const lowBalanceWallets = useMemo(
    () =>
      sortedWallets
        .map((w) => ({
          wallet: w,
          status: resolveWalletLowBalanceStatus(w, lowBalanceThresholds),
        }))
        .filter((entry) => entry.status.isLow),
    [sortedWallets, lowBalanceThresholds]
  );

  const defaultEwalletDestName = useMemo(() => {
    const firstEwallet = sortedWallets.find((w) => getWalletCategoryGroup(w) === 'ewallet');
    return firstEwallet ? formatWalletLabel(firstEwallet.name) : 'GoPay';
  }, [sortedWallets]);

  const quickShortcuts: Array<{
    id: TransactionQuickPreset['id'];
    testId: string;
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    accentClass: string;
    preset: TransactionQuickPreset;
  }> = useMemo(
    () => [
      {
        id: 'qris',
        testId: 'shortcut-bayar-qris-btn',
        label: 'Bayar QRIS',
        subtitle: 'Scan & bayar cepat',
        icon: <QrCode className="w-4 h-4" />,
        accentClass:
          'bg-[#EAF4ED] dark:bg-[#1C2D21] text-[#1E5631] dark:text-[#86EFAC] border-[#CBE3D2] dark:border-[#2F4F39]',
        preset: {
          id: 'qris',
          label: 'Bayar QRIS',
          type: 'expense',
          needOrWant: 'qris',
          categoryKeywords: ['makan', 'minum', 'belanja', 'jajan', 'konsumsi'],
          defaultNote: 'Bayar QRIS',
          preferredWalletGroup: 'ewallet',
        },
      },
      {
        id: 'ewallet_topup',
        testId: 'shortcut-isi-ewallet-btn',
        label: 'Isi E-Wallet',
        subtitle: 'Top up saldo instan',
        icon: <Smartphone className="w-4 h-4" />,
        accentClass:
          'bg-[#EDF3F8] dark:bg-[#1C2730] text-[#275478] dark:text-[#9AC6E8] border-[#CDE0EE] dark:border-[#2D4355]',
        preset: {
          id: 'ewallet_topup',
          label: 'Isi E-Wallet',
          type: 'expense',
          needOrWant: 'virtual_account',
          directTransfer: true,
          categoryKeywords: ['top up', 'ewallet', 'e-wallet', 'transfer'],
          defaultDestBank: defaultEwalletDestName,
          defaultFee: 1000,
          defaultNote: 'Isi E-Wallet',
          preferredWalletGroup: 'bank',
        },
      },
      {
        id: 'bank_transfer',
        testId: 'shortcut-transfer-bank-btn',
        label: 'Transfer Bank',
        subtitle: 'Kirim antar rekening',
        icon: <Landmark className="w-4 h-4" />,
        accentClass:
          'bg-[#FAF3DF] dark:bg-[#102A43] text-[#8E6A14] dark:text-[#E8C563] border-[#E8D6A3] dark:border-[#4B3F1D]',
        preset: {
          id: 'bank_transfer',
          label: 'Transfer Bank',
          type: 'expense',
          needOrWant: 'transfer_bank',
          directTransfer: true,
          categoryKeywords: ['transfer', 'bank', 'kirim'],
          defaultFee: 2500,
          defaultNote: 'Transfer Bank',
          preferredWalletGroup: 'bank',
        },
      },
    ],
    [defaultEwalletDestName]
  );

  // Quick physical cash mutation modal state ('tarik' = Bank/E-Wallet -> Tunai, 'setor' = Tunai -> Bank/E-Wallet)
  const [cashModalMode, setCashModalMode] = useState<'tarik' | 'setor' | null>(null);
  const [cashFromWalletId, setCashFromWalletId] = useState('');
  const [cashToWalletId, setCashToWalletId] = useState('');
  const [cashAmountInput, setCashAmountInput] = useState('');
  const [cashAdminFeeInput, setCashAdminFeeInput] = useState('');
  const [cashDate, setCashDate] = useState(() => getTodayIsoDate());
  const [cashNote, setCashNote] = useState('');
  const [cashError, setCashError] = useState<string | null>(null);
  const [cashSubmitting, setCashSubmitting] = useState(false);
  const [cashSuccessBanner, setCashSuccessBanner] = useState<string | null>(null);

  // Wallet display mode: Pass2Wallet leather stack by default, toggleable to grid cards
  const [walletViewMode, setWalletViewMode] = useState<'cards' | 'pass2wallet'>(() => {
    if (typeof window === 'undefined') return 'pass2wallet';
    try {
      const saved = window.localStorage.getItem('kasbon_wallet_view_mode_v1');
      if (saved === 'cards' || saved === 'pass2wallet') return saved;
      return 'pass2wallet';
    } catch {
      return 'pass2wallet';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('kasbon_wallet_view_mode_v1', walletViewMode);
    } catch {
      // Ignore storage quota errors
    }
  }, [walletViewMode]);

  useEffect(() => {
    if (!reorderNotice) return;
    const t = window.setTimeout(() => setReorderNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [reorderNotice]);

  useEffect(() => {
    if (!savedNoticeId) return;
    const t = window.setTimeout(() => setSavedNoticeId(null), 2200);
    return () => window.clearTimeout(t);
  }, [savedNoticeId]);

  // Inline "Mutasi Antar Akun" transfer form state
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [transferDate, setTransferDate] = useState(todayIso);
  const [transferAmountInput, setTransferAmountInput] = useState('');
  const [transferAdminFeeInput, setTransferAdminFeeInput] = useState('');
  const [transferNote, setTransferNote] = useState('');
  const [transferError, setTransferError] = useState<string | null>(null);
  const [transferSuccess, setTransferSuccess] = useState<string | null>(null);
  const [transferring, setTransferring] = useState(false);

  useEffect(() => {
    if (sortedWallets.length === 0) {
      setFromWalletId('');
      setToWalletId('');
      return;
    }
    setFromWalletId((prev) =>
      sortedWallets.some((w) => w.id === prev) ? prev : sortedWallets[0].id
    );
    setToWalletId((prev) => {
      if (sortedWallets.some((w) => w.id === prev) && prev !== sortedWallets[0].id) {
        return prev;
      }
      return sortedWallets[1]?.id || sortedWallets[0].id;
    });
  }, [sortedWallets]);

  // Monthly transfer history period state (defaults to active selectedYear/selectedMonth)
  const [historyYear, setHistoryYear] = useState(selectedYear);
  const [historyMonth, setHistoryMonth] = useState(selectedMonth);

  useEffect(() => {
    setHistoryYear(selectedYear);
    setHistoryMonth(selectedMonth);
  }, [selectedYear, selectedMonth]);

  const monthlyTransfers = useMemo(
    () => getMonthlyTransferHistory(transactions, historyYear, historyMonth),
    [transactions, historyYear, historyMonth]
  );

  const walletById = useMemo(
    () => new Map<string, Wallet>(sortedWallets.map((w) => [w.id, w])),
    [sortedWallets]
  );

  const handleShiftHistoryMonth = (delta: number) => {
    const dt = new Date(Date.UTC(historyYear, historyMonth + delta, 1));
    setHistoryYear(dt.getUTCFullYear());
    setHistoryMonth(dt.getUTCMonth());
  };

  const handleSaveOpeningBalance = async (wallet: Wallet) => {
    if (!onUpdateWallet) return;
    const rawDraft = openingDrafts[wallet.id];
    if (rawDraft === undefined) return;

    const stats = statsByWalletId.get(wallet.id);
    const currentOpening = stats?.openingBalance ?? wallet.balance;
    const newOpening = parseNumericDigits(rawDraft);

    const calc = computeNewBalanceFromOpeningBalance(
      wallet.balance,
      currentOpening,
      newOpening
    );
    if (!calc.isValid) {
      setOpeningErrors((prev) => ({
        ...prev,
        [wallet.id]: `Minimal ${formatRupiah(calc.minOpeningBalance)} agar saldo saat ini tidak minus.`,
      }));
      return;
    }

    setOpeningErrors((prev) => {
      const next = { ...prev };
      delete next[wallet.id];
      return next;
    });

    if (calc.nextBalance === Math.round(wallet.balance)) {
      setOpeningDrafts((prev) => {
        const next = { ...prev };
        delete next[wallet.id];
        return next;
      });
      return;
    }

    setSavingOpeningId(wallet.id);
    try {
      await onUpdateWallet(wallet.id, {
        name: wallet.name,
        balance: calc.nextBalance,
        note: wallet.note || '',
      });
      setOpeningDrafts((prev) => {
        const next = { ...prev };
        delete next[wallet.id];
        return next;
      });
      setSavedNoticeId(wallet.id);
    } catch (err) {
      setOpeningErrors((prev) => ({
        ...prev,
        [wallet.id]:
          err instanceof Error ? err.message : 'Gagal memperbarui saldo awal.',
      }));
    } finally {
      setSavingOpeningId(null);
    }
  };

  const handleCancelOpeningEdit = (walletId: string) => {
    setOpeningDrafts((prev) => {
      const next = { ...prev };
      delete next[walletId];
      return next;
    });
    setOpeningErrors((prev) => {
      const next = { ...prev };
      delete next[walletId];
      return next;
    });
  };

  const handleQuickSwitchTier = async (wallet: Wallet, nextTierId: string) => {
    if (!onUpdateWallet) return;
    await onUpdateWallet(wallet.id, {
      name: wallet.name,
      balance: wallet.balance,
      note: wallet.note || '',
      cardTier: nextTierId,
    });
    setSavedNoticeId(wallet.id);
  };

  const getReorderCapability = (wallet: Wallet) => {
    if (!onReorderWallets) {
      return { canUp: false, canDown: false, canReorder: false };
    }
    const groupKey = getWalletCategoryGroup(wallet);
    const group = groupedWallets.find((g) => g.key === groupKey);
    if (!group || group.items.length <= 1) {
      return { canUp: false, canDown: false, canReorder: false };
    }
    const idx = group.items.findIndex((item) => item.id === wallet.id);
    return {
      canUp: idx > 0,
      canDown: idx >= 0 && idx < group.items.length - 1,
      canReorder: true,
    };
  };

  const handleConfirmDelete = async (wallet: Wallet) => {
    if (!onDeleteWallet) return;
    setDeletingId(wallet.id);
    try {
      await onDeleteWallet(wallet);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleDropOnCard = async (targetWallet: Wallet) => {
    const sourceId = draggedWalletId;
    setDraggedWalletId(null);
    setDragOverWalletId(null);
    if (!sourceId || sourceId === targetWallet.id || !onReorderWallets) return;

    const sourceWallet = sortedWallets.find((w) => w.id === sourceId);
    if (!sourceWallet) return;

    const sourceGroup = getWalletCategoryGroup(sourceWallet);
    const targetGroup = getWalletCategoryGroup(targetWallet);
    if (sourceGroup !== targetGroup) {
      setReorderNotice(
        'Urutan grup tetap: 1. Dana Tunai → 2. Rekening Bank → 3. E-Wallet. Geser kartu di dalam grup yang sama.'
      );
      return;
    }

    const nextWallets = reorderWalletsWithinGroup(sortedWallets, sourceId, targetWallet.id);
    if (nextWallets === sortedWallets) return;
    setReordering(true);
    try {
      await onReorderWallets(nextWallets);
    } finally {
      setReordering(false);
    }
  };

  const handleMoveCard = async (walletId: string, direction: 'up' | 'down') => {
    if (!onReorderWallets || reordering) return;
    const nextWallets = moveWalletInGroup(sortedWallets, walletId, direction);
    if (nextWallets === sortedWallets) return;
    setReordering(true);
    try {
      await onReorderWallets(nextWallets);
    } finally {
      setReordering(false);
    }
  };

  const handleReorderCardToTarget = async (sourceWalletId: string, targetWalletId: string) => {
    if (!onReorderWallets || reordering || sourceWalletId === targetWalletId) return;
    const nextWallets = reorderWalletsWithinGroup(sortedWallets, sourceWalletId, targetWalletId);
    if (nextWallets === sortedWallets) return;
    setReordering(true);
    try {
      await onReorderWallets(nextWallets);
    } finally {
      setReordering(false);
    }
  };

  const handleInlineTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTransferError(null);
    setTransferSuccess(null);

    if (!onTransferWalletSubmit) {
      onOpenTransferWallet();
      return;
    }

    if (!fromWalletId || !toWalletId || fromWalletId === toWalletId) {
      setTransferError('Pilih dua akun berbeda untuk mencatat perpindahan dana.');
      return;
    }
    const parsedAmount = parseNumericDigits(transferAmountInput);
    const parsedFee = parseNumericDigits(transferAdminFeeInput);
    if (parsedAmount <= 0) {
      setTransferError('Jumlah mutasi harus lebih dari Rp 0.');
      return;
    }

    const sourceWallet = walletById.get(fromWalletId);
    if (sourceWallet && sourceWallet.balance < parsedAmount + parsedFee) {
      setTransferError(
        `Saldo "${formatWalletLabel(sourceWallet.name)}" (${formatRupiah(sourceWallet.balance)}) tidak mencukupi.`
      );
      return;
    }

    setTransferring(true);
    try {
      await onTransferWalletSubmit({
        fromWalletId,
        toWalletId,
        amount: parsedAmount,
        adminFee: parsedFee,
        date: transferDate || todayIso,
        note: transferNote.trim(),
      });
      setTransferAmountInput('');
      setTransferAdminFeeInput('');
      setTransferNote('');
      setTransferSuccess('Mutasi antar akun berhasil dicatat.');
      window.setTimeout(() => setTransferSuccess(null), 3000);
    } catch (err) {
      setTransferError(
        err instanceof Error ? err.message : 'Gagal mencatat perpindahan dana.'
      );
    } finally {
      setTransferring(false);
    }
  };

  const cashWallets = useMemo(
    () => sortedWallets.filter((w) => getWalletCategoryGroup(w) === 'cash'),
    [sortedWallets]
  );
  const nonCashWallets = useMemo(
    () => sortedWallets.filter((w) => getWalletCategoryGroup(w) !== 'cash'),
    [sortedWallets]
  );

  const openQuickCashModal = (mode: 'tarik' | 'setor') => {
    setCashError(null);
    setCashAmountInput('');
    setCashAdminFeeInput('');
    setCashDate(getTodayIsoDate());
    setCashNote(mode === 'tarik' ? 'Tarik Tunai' : 'Setor Tunai');

    const defaultCash = cashWallets[0] ?? null;
    const defaultNonCash =
      nonCashWallets.find((w) => w.isPrimary) ??
      [...nonCashWallets].sort((a, b) => (b.balance || 0) - (a.balance || 0))[0] ??
      null;

    if (mode === 'tarik') {
      const fromW = defaultNonCash ?? sortedWallets[0] ?? null;
      const toW =
        (defaultCash && defaultCash.id !== fromW?.id ? defaultCash : null) ??
        sortedWallets.find((w) => w.id !== fromW?.id) ??
        null;
      setCashFromWalletId(fromW?.id || '');
      setCashToWalletId(toW?.id || '');
    } else {
      const fromW = defaultCash ?? sortedWallets[0] ?? null;
      const toW =
        (defaultNonCash && defaultNonCash.id !== fromW?.id ? defaultNonCash : null) ??
        sortedWallets.find((w) => w.id !== fromW?.id) ??
        null;
      setCashFromWalletId(fromW?.id || '');
      setCashToWalletId(toW?.id || '');
    }
    setCashModalMode(mode);
  };

  const closeQuickCashModal = () => {
    if (cashSubmitting) return;
    setCashModalMode(null);
    setCashError(null);
  };

  useEffect(() => {
    if (!cashModalMode) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !cashSubmitting) {
        setCashModalMode(null);
        setCashError(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [cashModalMode, cashSubmitting]);

  const handleQuickCashSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCashError(null);

    if (!onTransferWalletSubmit) {
      closeQuickCashModal();
      onOpenTransferWallet();
      return;
    }

    if (!cashFromWalletId || !cashToWalletId || cashFromWalletId === cashToWalletId) {
      setCashError('Pilih akun asal dan akun tujuan yang berbeda.');
      return;
    }

    const parsedAmount = parseNumericDigits(cashAmountInput);
    const parsedFee = parseNumericDigits(cashAdminFeeInput);
    if (parsedAmount <= 0) {
      setCashError('Masukkan nominal lebih dari Rp 0.');
      return;
    }

    const sourceWallet = walletById.get(cashFromWalletId);
    if (sourceWallet && sourceWallet.balance < parsedAmount + parsedFee) {
      setCashError(
        `Saldo "${formatWalletLabel(sourceWallet.name)}" (${formatRupiah(sourceWallet.balance)}) tidak mencukupi.`
      );
      return;
    }

    const modeLabel = cashModalMode === 'tarik' ? 'Tarik Tunai' : 'Setor Tunai';
    const cleanNote = cashNote.trim() || modeLabel;

    setCashSubmitting(true);
    try {
      await onTransferWalletSubmit({
        fromWalletId: cashFromWalletId,
        toWalletId: cashToWalletId,
        amount: parsedAmount,
        adminFee: parsedFee,
        date: cashDate || todayIso,
        note: cleanNote,
      });
      setCashModalMode(null);
      setCashSuccessBanner(
        `${modeLabel} sebesar ${formatRupiah(parsedAmount)} berhasil dicatat.`
      );
      window.setTimeout(() => setCashSuccessBanner(null), 3500);
    } catch (err) {
      setCashError(
        err instanceof Error ? err.message : `Gagal mencatat ${modeLabel.toLowerCase()}.`
      );
    } finally {
      setCashSubmitting(false);
    }
  };

  return (
    <div className="space-y-3 sm:space-y-3.5 pb-4">
      {/* Uniform Compact Green Feature Header */}
      <FeatureHeroHeader
        compact
        onBack={onBackToBeranda}
        topRightActions={
          <button
            type="button"
            onClick={onToggleMasked}
            aria-label={masked ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            className="w-9 h-9 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] hover:bg-[#F4F1EA] dark:hover:bg-[#262924] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            {masked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        }
        eyebrow="DOMPET & REKENING AKTIF"
        title="Wallet CENDANA"
        subtitle="Kelola Dana Tunai, Rekening Bank, dan E-Wallet dalam satu pantauan"
        badgeText={`${sortedWallets.length} Akun`}
        badgeTone="positive"
        stats={[]}
        heroClassName="!rounded-2xl sm:!rounded-3xl !p-3.5 sm:!p-4"
      />

      {/* Top Summary Cards (Compact proportional layout: 2-col KPIs on mobile + horizontal Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-3">
        {/* Left column on desktop / 2-col row on mobile: Total Saldo + Slot Tersisa */}
        <div className="lg:col-span-5 grid grid-cols-2 lg:grid-cols-1 gap-2.5">
          {/* Card 1: Total Saldo Semua Akun */}
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl px-3.5 py-3 flex flex-col justify-between min-w-0">
            <p className="text-[10px] font-extrabold tracking-[0.05em] text-[#6B7682] dark:text-[#9AA3AE] truncate">
              TOTAL SALDO
            </p>
            <p
              data-testid="real-wallet-total"
              className={`mt-1 text-base sm:text-xl font-extrabold font-num tabular-nums tracking-tight truncate ${
                totalBalance < 0
                  ? 'text-[#B45349] dark:text-[#F09A90]'
                  : 'text-[#3F637D] dark:text-[#9AC0DA]'
              }`}
            >
              {formatRupiah(totalBalance, masked)}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-[#6B665B] dark:text-[#9A9589] truncate">
              {sortedWallets.length} akun terhubung
            </p>
            {(savingsGoals.length > 0 || walletNetWorth.allocatedSavings > 0) && (
              <div
                data-testid="wallet-allocated-breakdown"
                className="mt-2 pt-2 border-t border-[#EAE6DC] dark:border-[#2C2F2B] space-y-0.5 text-[10px] font-num tabular-nums"
              >
                <div className="flex items-center justify-between gap-1 text-[#6B665B] dark:text-[#9A9589]">
                  <span className="truncate">Teralokasi</span>
                  <span className="font-bold text-[#2E6A40] dark:text-[#7BC48B] shrink-0">
                    {formatRupiah(walletNetWorth.allocatedSavings, masked)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[#6B665B] dark:text-[#9A9589]">
                  <span className="truncate">Dana Bebas</span>
                  <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] shrink-0">
                    {formatRupiah(walletNetWorth.freeWalletBalance, masked)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Card 2: Slot Tersisa */}
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl px-3.5 py-3 flex flex-col justify-between min-w-0">
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-extrabold tracking-[0.05em] text-[#6B7682] dark:text-[#9AA3AE] truncate">
                SLOT TERSISA
              </p>
              {!isPro && isWalletLimitReached && onOpenUpgrade && (
                <button
                  type="button"
                  onClick={() => onOpenUpgrade('multi_wallet')}
                  className="text-[10px] font-bold text-[#102A43] dark:text-[#E2BC59] hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>Pro</span>
                </button>
              )}
            </div>
            {isPro ? (
              <>
                <p className="mt-1 text-base sm:text-xl font-extrabold font-num tabular-nums tracking-tight text-[#3F637D] dark:text-[#9AC0DA] truncate">
                  Tanpa Batas
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6B665B] dark:text-[#9A9589] truncate">
                  {sortedWallets.length} aktif · CENDANA Pro
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-base sm:text-xl font-extrabold font-num tabular-nums tracking-tight text-[#3F637D] dark:text-[#9AC0DA] truncate">
                  {remainingSlots}/{FREE_PLAN_LIMITS.maxWallets}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-[#6B665B] dark:text-[#9A9589] truncate">
                  Maks {FREE_PLAN_LIMITS.maxWallets} akun Starter
                </p>
              </>
            )}
          </div>
        </div>

        {/* Right column on desktop: Distribusi Saldo Antar Akun (Compact Horizontal Donut + Legend) */}
        <div className="lg:col-span-7 bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl px-3.5 py-3 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-bold text-[#374151] dark:text-[#E6E2D8]">
              Distribusi saldo antar akun
            </p>
            <span className="text-[10px] font-medium text-[#7A7468] dark:text-[#9A9589]">
              {donutData.positiveSum > 0 ? 'Proporsi saldo aktif' : 'Belum ada saldo'}
            </span>
          </div>

          <div className="flex flex-row items-center gap-3.5 sm:gap-5 flex-1">
            {/* Compact SVG Donut Chart */}
            <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 flex items-center justify-center">
              <svg
                viewBox="0 0 140 140"
                className="w-full h-full -rotate-90"
                role="img"
                aria-label="Grafik donat distribusi saldo antar akun"
              >
                <circle
                  cx="70"
                  cy="70"
                  r={donutData.radius}
                  fill="none"
                  stroke={vf?.chartTrack ? vf.chartTrack : 'currentColor'}
                  className={vf ? undefined : 'text-[#EAE6DC] dark:text-[#2A2D28]'}
                  strokeWidth="22"
                />
                {donutData.positiveSum > 0 &&
                  donutData.segments.map((seg) => {
                    if (seg.dashLen <= 0) return null;
                    const isHovered = hoveredDonutId === seg.wallet.id;
                    return (
                      <circle
                        key={seg.wallet.id}
                        cx="70"
                        cy="70"
                        r={donutData.radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth={isHovered ? 25 : 22}
                        strokeDasharray={`${seg.dashLen} ${donutData.circumference}`}
                        strokeDashoffset={seg.dashOffset}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredDonutId(seg.wallet.id)}
                        onMouseLeave={() => setHoveredDonutId(null)}
                      />
                    );
                  })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
                {hoveredSegment ? (
                  <>
                    <span className="text-xs sm:text-sm font-extrabold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                      {hoveredSegment.pct}%
                    </span>
                    <span className="text-[9px] font-semibold text-[#6B665B] dark:text-[#A39E93] truncate max-w-[54px]">
                      {formatWalletLabel(hoveredSegment.wallet.name)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-sm font-extrabold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                      {sortedWallets.length}
                    </span>
                    <span className="text-[9px] font-semibold text-[#6B665B] dark:text-[#A39E93]">
                      Akun
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Compact Sorted Legend List */}
            <div className="w-full flex-1 min-w-0 space-y-1 max-h-[118px] overflow-y-auto pr-0.5">
              {donutData.segments.length === 0 ? (
                <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                  Tambahkan akun Dana Tunai, Rekening Bank, atau E-Wallet untuk melihat distribusi saldo.
                </p>
              ) : (
                donutData.segments.map((seg) => (
                  <button
                    key={seg.wallet.id}
                    type="button"
                    onMouseEnter={() => setHoveredDonutId(seg.wallet.id)}
                    onMouseLeave={() => setHoveredDonutId(null)}
                    onClick={() => onViewWalletMutasi(seg.wallet.id)}
                    className={`w-full flex items-center justify-between gap-2 text-left py-0.5 px-1.5 rounded-lg transition-colors cursor-pointer ${
                      hoveredDonutId === seg.wallet.id
                        ? 'bg-[#F4F1EA] dark:bg-[#242723]'
                        : 'hover:bg-[#F8F6F1] dark:hover:bg-[#222521]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="text-[11px] sm:text-xs font-semibold text-[#374151] dark:text-[#DFDCD3] truncate">
                        {formatWalletLabel(seg.wallet.name)}
                      </span>
                    </div>
                    <span
                      className={`text-[11px] sm:text-xs font-extrabold font-num tabular-nums whitespace-nowrap shrink-0 ${
                        seg.wallet.balance < 0
                          ? 'text-[#B45349] dark:text-[#F09A90]'
                          : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                      }`}
                    >
                      {formatRupiah(seg.wallet.balance, masked)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Physical Cash Actions: Tarik Tunai & Setor Tunai */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2.5">
          <motion.button
            type="button"
            data-testid="wallet-quick-tarik-tunai-btn"
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
            onClick={() => openQuickCashModal('tarik')}
            className={
              vf
                ? `${vf.heroCardClasses} min-h-[48px] px-3.5 py-2.5 !rounded-2xl transition-all flex items-center justify-between gap-2 text-left cursor-pointer hover:brightness-110`
                : 'min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#102A43] to-[#1E3B25] dark:from-[#102A43] dark:to-[#102A43] text-white border border-[#102A43]/60 shadow-xs hover:brightness-105 transition-all flex items-center justify-between gap-2 text-left cursor-pointer'
            }
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/15'
                }`}
              >
                <ArrowDownToLine
                  className={`w-4 h-4 ${
                    vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#F2D58A]'
                  }`}
                />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-extrabold leading-tight truncate">
                  Tarik Tunai
                </p>
                <p
                  className={`text-[10px] font-medium truncate ${
                    vf ? 'text-[var(--founder-ivory)]/75' : 'text-white/75'
                  }`}
                >
                  Bank/E-Wallet → Kas Fisik
                </p>
              </div>
            </div>
            <Banknote
              className={`w-4 h-4 shrink-0 hidden sm:block ${
                vf ? 'text-[var(--founder-metallic-text)]/70' : 'text-white/60'
              }`}
            />
          </motion.button>

          <motion.button
            type="button"
            data-testid="wallet-quick-setor-tunai-btn"
            whileHover={prefersReducedMotion ? undefined : { y: -1 }}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
            onClick={() => openQuickCashModal('setor')}
            className="min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#1B1D1A] text-[#1F1D18] dark:text-[#F3F1EB] border border-[#E2DDD2] dark:border-[#2E312C] hover:border-[#C8AD7F] dark:hover:border-[#C8AD7F] shadow-xs transition-all flex items-center justify-between gap-2 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[#FAF3DF] dark:bg-[#102A43] text-[#9A741B] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
                <ArrowUpFromLine className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs sm:text-[13px] font-extrabold leading-tight truncate">
                  Setor Tunai
                </p>
                <p className="text-[10px] font-medium text-[#6B665B] dark:text-[#9A9589] truncate">
                  Kas Fisik → Bank/E-Wallet
                </p>
              </div>
            </div>
            <Banknote className="w-4 h-4 text-[#9A741B]/60 dark:text-[#E2BC59]/60 shrink-0 hidden sm:block" />
          </motion.button>
        </div>

        <AnimatePresence>
          {cashSuccessBanner && (
            <motion.div
              key="cash-success-banner"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              role="status"
              data-testid="cash-mutation-success"
              className="px-3.5 py-2 rounded-xl bg-[#EAF4ED] dark:bg-[#1C2D21] border border-[#CBE3D2] dark:border-[#2E4D37] text-[#102A43] dark:text-[#98D9A8] text-xs font-semibold flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{cashSuccessBanner}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Section Header: Akun Kamu + KasBon Sort Navigation View Switcher */}
      <div className="space-y-3 pt-0.5">
        <div className="flex items-start justify-between gap-2.5 px-0.5">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] tracking-tight">
              Akun Kamu
            </h2>
            <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589]">
              {walletViewMode === 'pass2wallet'
                ? 'Tampilan dompet kulit Pass2Wallet — ketuk kartu untuk detail, klik tahan & geser untuk atur urutan.'
                : 'Klik kartu untuk buka/tutup detail & aksi, edit saldo awal, atau geser urutan.'}
            </p>
          </div>

          {/* KasBon Sort themed navigation icon switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {reordering && (
              <span className="hidden sm:inline text-[11px] font-semibold text-[#102A43] dark:text-[#E2BC59]">
                Menyimpan urutan...
              </span>
            )}
            <div
              role="group"
              aria-label="Ubah tampilan kartu wallet"
              data-testid="wallet-view-mode-switcher"
              className={`inline-flex items-center p-0.5 rounded-full border ${
                vf
                  ? 'founder-flat-data-box'
                  : 'bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border-[#102A43] dark:border-[#102A43] shadow-xs'
              }`}
            >
              <button
                type="button"
                data-testid="wallet-view-mode-cards"
                onClick={() => setWalletViewMode('cards')}
                aria-pressed={walletViewMode === 'cards'}
                title="Tampilan Grid Kartu"
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
                  walletViewMode === 'cards'
                    ? vf
                      ? 'bg-[var(--founder-selected-surface)] text-[var(--founder-metallic-text)] border border-[var(--founder-border-hairline)]'
                      : 'bg-[#081B2C] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-xs'
                    : vf
                      ? 'text-[var(--founder-ivory-muted)] hover:bg-[var(--founder-hover-surface)] hover:text-[var(--founder-ivory)]'
                      : 'text-[#081B2C] dark:text-[#F3F1EB] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Kartu</span>
              </button>
              <button
                type="button"
                data-testid="wallet-view-mode-pass2wallet"
                onClick={() => setWalletViewMode('pass2wallet')}
                aria-pressed={walletViewMode === 'pass2wallet'}
                title="Tampilan Dompet Pass2Wallet"
                className={`h-7 px-2.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 transition-all cursor-pointer active:scale-95 ${
                  walletViewMode === 'pass2wallet'
                    ? vf
                      ? 'bg-[var(--founder-selected-surface)] text-[var(--founder-metallic-text)] border border-[var(--founder-border-hairline)]'
                      : 'bg-[#081B2C] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-xs'
                    : vf
                      ? 'text-[var(--founder-ivory-muted)] hover:bg-[var(--founder-hover-surface)] hover:text-[var(--founder-ivory)]'
                      : 'text-[#081B2C] dark:text-[#F3F1EB] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Dompet</span>
              </button>
            </div>
          </div>
        </div>

        {reorderNotice && (
          <div
            role="status"
            className={
              vf
                ? 'founder-flat-data-box px-3.5 py-2 rounded-xl text-[11px] font-semibold text-[var(--founder-metallic-text)]'
                : 'px-3.5 py-2 rounded-xl bg-[#F4F8F5] dark:bg-[#1D2820] border border-[#D4E6D8] dark:border-[#2E4634] text-[11px] font-semibold text-[#102A43] dark:text-[#A9D9B5]'
            }
          >
            {reorderNotice}
          </div>
        )}

        {/* Shortcut Cepat Row: Bayar QRIS, Isi E-Wallet, Transfer Bank */}
        <div
          data-testid="wallet-quick-shortcuts-row"
          className="rounded-2xl bg-white dark:bg-[#1B1D1A] border border-[#E5E0D5] dark:border-[#2E312C] p-3 space-y-2 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C8AD7F] shrink-0" />
              <span className="text-[11px] font-extrabold uppercase tracking-[0.07em] text-[#4B473F] dark:text-[#C5C0B4]">
                Shortcut Cepat
              </span>
            </div>
            <span className="text-[10px] font-medium text-[#8A8478] dark:text-[#8E897E]">
              Preset transaksi instan
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {quickShortcuts.map((item) => (
              <motion.button
                key={item.id}
                type="button"
                data-testid={item.testId}
                whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                onClick={() => {
                  if (onOpenTransactionPreset) {
                    onOpenTransactionPreset(item.preset);
                  } else if (sortedWallets[0] && onOpenAddTransactionForWallet) {
                    onOpenAddTransactionForWallet(sortedWallets[0].id);
                  }
                }}
                className="min-h-[60px] px-2.5 py-2 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] hover:bg-[#F3EFE6] dark:hover:bg-[#2A2E29] border border-[#EAE4D8] dark:border-[#323630] transition-colors flex flex-col sm:flex-row items-center sm:items-center justify-center sm:justify-start gap-1.5 sm:gap-2.5 text-center sm:text-left cursor-pointer"
              >
                <span
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${item.accentClass}`}
                >
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] sm:text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight truncate">
                    {item.label}
                  </p>
                  <p className="hidden sm:block text-[10px] font-medium text-[#6B665B] dark:text-[#9A9589] truncate">
                    {item.subtitle}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Low-Balance Warning Notification Banner (appears when >= 1 wallet falls below its threshold) */}
        <AnimatePresence initial={false}>
          {lowBalanceWallets.length > 0 && (
            <motion.div
              key="wallet-low-balance-banner"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              role="alert"
              data-testid="wallet-low-balance-banner"
              className="rounded-2xl bg-[#FFF6E5] dark:bg-[#2D2211] border border-[#F2C97D] dark:border-[#6B4E1B] px-3.5 py-2.5 space-y-2 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-xl bg-[#D97706] text-white flex items-center justify-center shrink-0 mt-0.5">
                    <BellRing className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#8A4B08] dark:text-[#F8D082] leading-tight">
                      Peringatan Saldo Rendah ({lowBalanceWallets.length} wallet)
                    </p>
                    <p className="text-[11px] text-[#7D4F19] dark:text-[#DFC18A] leading-snug mt-0.5">
                      {lowBalanceWallets
                        .map(
                          (entry) =>
                            `${formatWalletLabel(entry.wallet.name)} (${formatRupiah(
                              entry.wallet.balance,
                              masked
                            )})`
                        )
                        .join(' · ')}
                    </p>
                  </div>
                </div>
                {onOpenAddTransactionForWallet && lowBalanceWallets[0] && (
                  <button
                    type="button"
                    data-testid="wallet-low-balance-quick-topup"
                    onClick={() => onOpenAddTransactionForWallet(lowBalanceWallets[0].wallet.id)}
                    className="h-7 px-2.5 rounded-lg bg-[#B45309] hover:bg-[#92400E] text-white text-[11px] font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    + Top Up
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {sortedWallets.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl p-6 text-center space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center mx-auto">
              <WalletIcon className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada akun terdaftar
            </p>
            <p className="text-xs text-[#6B665B] dark:text-[#9A9589] max-w-xs mx-auto">
              Mulai dengan menambahkan Dana Tunai, Rekening Bank, atau E-Wallet yang biasa kamu pakai.
            </p>
            <button
              type="button"
              onClick={onOpenAddWallet}
              className="px-4 py-2 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-xs font-bold cursor-pointer"
            >
              + Tambah Akun Pertama
            </button>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {walletViewMode === 'pass2wallet' ? (
              <motion.div
                key="wallet-mode-pass2wallet"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <WalletPassStackView
                  wallets={sortedWallets}
                  transactions={transactions}
                  statsByWalletId={statsByWalletId}
                  masked={masked}
                  totalBalance={totalBalance}
                  isWalletLimitReached={isWalletLimitReached}
                  reordering={reordering}
                  openingDrafts={openingDrafts}
                  openingErrors={openingErrors}
                  savingOpeningId={savingOpeningId}
                  savedNoticeId={savedNoticeId}
                  confirmDeleteId={confirmDeleteId}
                  deletingId={deletingId}
                  formatDotsNumeric={formatDotsNumeric}
                  parseNumericDigits={parseNumericDigits}
                  onChangeOpeningDraft={(walletId, val) => {
                    setOpeningDrafts((prev) => ({ ...prev, [walletId]: val }));
                    if (openingErrors[walletId]) {
                      setOpeningErrors((prev) => {
                        const next = { ...prev };
                        delete next[walletId];
                        return next;
                      });
                    }
                  }}
                  onFocusOpeningDraft={(walletId, currentOpening) => {
                    if (openingDrafts[walletId] === undefined) {
                      setOpeningDrafts((prev) => ({
                        ...prev,
                        [walletId]: formatDotsNumeric(currentOpening),
                      }));
                    }
                  }}
                  onSaveOpeningBalance={handleSaveOpeningBalance}
                  onCancelOpeningEdit={handleCancelOpeningEdit}
                  onQuickSwitchTier={onUpdateWallet ? handleQuickSwitchTier : undefined}
                  onViewWalletMutasi={onViewWalletMutasi}
                  onOpenAddTransactionForWallet={onOpenAddTransactionForWallet}
                  onOpenEditWallet={onOpenEditWallet}
                  onMoveCard={onReorderWallets ? handleMoveCard : undefined}
                  onReorderCardToTarget={onReorderWallets ? handleReorderCardToTarget : undefined}
                  onRequestDelete={(id) => setConfirmDeleteId(id)}
                  onConfirmDelete={handleConfirmDelete}
                  onOpenAddWallet={onOpenAddWallet}
                  onOpenUpgrade={onOpenUpgrade}
                  canReorderWallet={getReorderCapability}
                  lowBalanceThresholds={lowBalanceThresholds}
                  onChangeLowBalanceThreshold={handleChangeLowBalanceThreshold}
                />
              </motion.div>
            ) : (
              <motion.div
                key="wallet-mode-cards"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {groupedWallets
                  .filter((group) => group.items.length > 0)
                  .map((group) => (
                    <div key={group.key} className="space-y-2">
                      {/* Group Subheader (1. Dana Tunai / 2. Rekening Bank / 3. E-Wallet) */}
                      <div className="flex items-center justify-between gap-2 px-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#4B5563] dark:text-[#B5B0A4]">
                          <span className="font-num text-[#3F637D] dark:text-[#9AC0DA]">
                            {group.indexLabel}
                          </span>
                          <span>{group.title}</span>
                          <span className="text-[#8C867A] dark:text-[#7E7A70] font-medium">
                            · {group.items.length} akun
                          </span>
                        </div>
                        <span className="text-xs font-bold font-num tabular-nums text-[#3F637D] dark:text-[#9AC0DA]">
                          {formatRupiah(group.subtotal, masked)}
                        </span>
                      </div>

                      {/* Proportional Debit/Bank-Card Grid — Smooth Framer Motion Open/Close Size Transition */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3 items-start">
                        {group.items.map((w, itemIndex) => {
                          const stats = statsByWalletId.get(w.id) ?? {
                            currentBalance: w.balance,
                            openingBalance: w.balance,
                            inflow: 0,
                            outflow: 0,
                            savings: 0,
                            netFlow: 0,
                          };
                          const cardDesign = resolveWalletCardDesign(w);
                          const isDarkText = cardDesign.textTone === 'dark';
                          const isExpanded = expandedCardId === w.id;
                          const isEditingOpening = openingDrafts[w.id] !== undefined;
                          const displayedOpeningInput = isEditingOpening
                            ? openingDrafts[w.id]
                            : formatDotsNumeric(stats.openingBalance);
                          const openingErr = openingErrors[w.id];
                          const canReorderInGroup = group.items.length > 1 && Boolean(onReorderWallets);
                          const isDragging = draggedWalletId === w.id;
                          const isDragOver = dragOverWalletId === w.id && draggedWalletId !== w.id;
                          const isDeletingConfirm = confirmDeleteId === w.id;
                          const lowBalance = resolveWalletLowBalanceStatus(w, lowBalanceThresholds);
                          const thresholdDraft = gridThresholdDrafts[w.id];
                          const displayedThresholdInput =
                            thresholdDraft !== undefined
                              ? thresholdDraft
                              : formatDotsNumeric(lowBalance.threshold);

                          const subtleBtnClass = isDarkText
                            ? 'bg-[#1D1506]/12 hover:bg-[#1D1506]/20 text-[#1D1506]'
                            : 'bg-white/14 hover:bg-white/24 text-white';
                          const strongBtnClass = isDarkText
                            ? 'bg-[#1D1506]/20 hover:bg-[#1D1506]/30 text-[#1D1506]'
                            : 'bg-white/24 hover:bg-white/34 text-white';

                          return (
                            <motion.div
                              key={w.id}
                              layout={!prefersReducedMotion}
                              transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.85 }}
                              data-bank-card-artwork="true"
                              data-testid={`real-wallet-card-${w.id}`}
                              data-expanded={isExpanded ? 'true' : 'false'}
                              data-low-balance={lowBalance.isLow ? 'true' : 'false'}
                              draggable={canReorderInGroup}
                              onDragStart={(e) => {
                                if (!canReorderInGroup) return;
                                setDraggedWalletId(w.id);
                                const dragEvent = e as unknown as React.DragEvent<HTMLDivElement>;
                                if (dragEvent.dataTransfer) {
                                  dragEvent.dataTransfer.effectAllowed = 'move';
                                  dragEvent.dataTransfer.setData('text/plain', w.id);
                                }
                              }}
                              onDragOver={(e) => {
                                if (!draggedWalletId) return;
                                e.preventDefault();
                                e.dataTransfer.dropEffect = 'move';
                                if (dragOverWalletId !== w.id) {
                                  setDragOverWalletId(w.id);
                                }
                              }}
                              onDragLeave={() => {
                                if (dragOverWalletId === w.id) {
                                  setDragOverWalletId(null);
                                }
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                void handleDropOnCard(w);
                              }}
                              onDragEnd={() => {
                                setDraggedWalletId(null);
                                setDragOverWalletId(null);
                              }}
                              onClick={(e) => {
                                const target = e.target as HTMLElement | null;
                                if (target?.closest('button, input, label, a, [data-no-card-click]')) {
                                  return;
                                }
                                setExpandedCardId((prev) => (prev === w.id ? null : w.id));
                              }}
                              style={{
                                background: cardDesign.bgGradient,
                                borderColor: lowBalance.isLow ? '#F59E0B' : cardDesign.borderColor,
                              }}
                              className={`relative overflow-hidden rounded-[20px] border px-3.5 py-3 sm:px-4 sm:py-3.5 shadow-sm transition-shadow duration-200 cursor-pointer hover:shadow-md ${
                                isDarkText ? 'text-[#1B1406]' : 'text-white'
                              } ${
                                isDragging ? 'opacity-60 scale-[0.98]' : ''
                              } ${
                                isDragOver
                                  ? 'ring-2 ring-[#F2D58A] ring-offset-2 ring-offset-[#F7F5F0] dark:ring-offset-[#121412]'
                                  : lowBalance.isLow
                                    ? 'ring-2 ring-[#F59E0B]/95 shadow-[0_6px_18px_-4px_rgba(245,158,11,0.38)]'
                                    : ''
                              }`}
                            >
                          <CardPatternOverlay
                            pattern={cardDesign.pattern}
                            accentColor={cardDesign.accentColor}
                            textTone={cardDesign.textTone}
                            bankKey={cardDesign.bankKey}
                            tierId={cardDesign.id}
                          />

                          <div className="relative z-10 flex flex-col justify-between space-y-2">
                            {/* Top Row: Drag handle + Bank Logo + Wallet Name + Contactless & EMV Chip */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                {canReorderInGroup && (
                                  <span
                                    data-no-card-click="true"
                                    title="Geser kartu untuk ubah urutan di dalam grup"
                                    className={`w-6 h-6 rounded-md flex items-center justify-center cursor-grab active:cursor-grabbing shrink-0 ${subtleBtnClass}`}
                                  >
                                    <GripVertical className="w-3.5 h-3.5" />
                                  </span>
                                )}
                                <BankLogoBadge
                                  bankType={w.bankType}
                                  walletName={w.name}
                                  size="sm"
                                  className="ring-1 ring-white/40 shrink-0 scale-90 -mx-0.5 shadow-xs"
                                />
                                <div className="min-w-0">
                                  <h3
                                    className={`text-sm sm:text-[15px] font-extrabold tracking-tight truncate leading-tight ${
                                      isDarkText ? 'text-[#1B1406]' : 'text-white'
                                    }`}
                                  >
                                    {formatWalletLabel(w.name)}
                                  </h3>
                                  <p
                                    className="text-[10px] font-bold tracking-[0.06em] uppercase truncate leading-tight"
                                    style={{
                                      color: isDarkText
                                        ? 'rgba(27,20,6,0.72)'
                                        : cardDesign.accentColor,
                                    }}
                                  >
                                    {cardDesign.shortBadge}
                                    {w.isPrimary ? ' · UTAMA' : ''}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {lowBalance.isLow && (
                                  <span
                                    data-testid={`wallet-low-balance-badge-${w.id}`}
                                    title={`Saldo di bawah batas peringatan (${formatRupiah(
                                      lowBalance.threshold,
                                      masked
                                    )})`}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#DC2626] text-white text-[9px] font-extrabold uppercase tracking-[0.04em] shadow-sm border border-[#FCA5A5]/60 animate-pulse"
                                  >
                                    <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                    <span>Saldo Rendah</span>
                                  </span>
                                )}
                                <AuthenticBankPriorityBadge
                                  tierId={cardDesign.id}
                                  bankKey={cardDesign.bankKey}
                                  compact
                                />
                                {cardDesign.chipStyle === 'none' && (
                                  <CardNetworkMark
                                    network={cardDesign.network}
                                    textTone={cardDesign.textTone}
                                    tierId={cardDesign.id}
                                  />
                                )}
                              </div>
                            </div>

                            {/* Balance Row: EMV Chip + SALDO SAAT INI + Network Mark */}
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <EmvChipAndContactless
                                  chipStyle={cardDesign.chipStyle}
                                  textTone={cardDesign.textTone}
                                  compact
                                />
                                <div className="min-w-0">
                                  <p
                                    className={`text-[9px] font-bold tracking-[0.08em] uppercase leading-none ${
                                      isDarkText ? 'text-[#1B1406]/65' : 'text-white/75'
                                    }`}
                                  >
                                    SALDO SAAT INI
                                  </p>
                                  <p
                                    className={`mt-0.5 text-xl sm:text-[22px] font-extrabold font-num tabular-nums tracking-tight whitespace-nowrap leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] ${
                                      w.balance < 0
                                        ? isDarkText
                                          ? 'text-[#8F1D14]'
                                          : 'text-[#FFC7C0]'
                                        : isDarkText
                                          ? 'text-[#1B1406]'
                                          : 'text-white'
                                    }`}
                                  >
                                    {formatRupiah(w.balance, masked)}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                {savedNoticeId === w.id && (
                                  <span
                                    className={`text-[10px] font-bold inline-flex items-center gap-0.5 shrink-0 ${
                                      isDarkText ? 'text-[#164E27]' : 'text-[#D9F9E0]'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                    Tersimpan
                                  </span>
                                )}
                                {cardDesign.chipStyle !== 'none' && (
                                  <CardNetworkMark
                                    network={cardDesign.network}
                                    textTone={cardDesign.textTone}
                                    tierId={cardDesign.id}
                                    showWordmark
                                  />
                                )}
                                <button
                                  type="button"
                                  data-testid={`wallet-card-toggle-${w.id}`}
                                  aria-expanded={isExpanded}
                                  aria-label={
                                    isExpanded
                                      ? `Tutup detail ${formatWalletLabel(w.name)}`
                                      : `Buka detail ${formatWalletLabel(w.name)}`
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setExpandedCardId((prev) => (prev === w.id ? null : w.id));
                                  }}
                                  className={`h-7 px-2 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 ${subtleBtnClass}`}
                                >
                                  <span>{isExpanded ? 'Tutup' : 'Detail'}</span>
                                  <motion.span
                                    animate={{ rotate: isExpanded ? 180 : 0 }}
                                    transition={{ duration: 0.2 }}
                                    className="inline-flex"
                                  >
                                    <ChevronDown className="w-3 h-3" />
                                  </motion.span>
                                </button>
                              </div>
                            </div>

                            {/* Collapsible Detail Section with Smooth Framer Motion Height/Size Animation */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  key={`card-detail-${w.id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  initial={
                                    prefersReducedMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, height: 0 }
                                  }
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={
                                    prefersReducedMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, height: 0 }
                                  }
                                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                                  className="overflow-hidden space-y-2 pt-1"
                                >
                                  {/* Compact Inline Editable Opening Balance: Saldo Awal (manual) */}
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <label
                                  htmlFor={`opening-balance-${w.id}`}
                                  className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                                    isDarkText ? 'text-[#1B1406]/80' : 'text-white/85'
                                  }`}
                                >
                                  Saldo Awal
                                </label>
                                <div className="relative flex-1 min-w-0">
                                  <input
                                    id={`opening-balance-${w.id}`}
                                    type="text"
                                    inputMode="numeric"
                                    disabled={!onUpdateWallet || savingOpeningId === w.id}
                                    value={masked && !isEditingOpening ? '••••••' : displayedOpeningInput}
                                    onFocus={() => {
                                      if (openingDrafts[w.id] === undefined) {
                                        setOpeningDrafts((prev) => ({
                                          ...prev,
                                          [w.id]: formatDotsNumeric(Math.max(0, stats.openingBalance)),
                                        }));
                                      }
                                    }}
                                    onChange={(e) => {
                                      const parsed = parseNumericDigits(e.target.value);
                                      setOpeningDrafts((prev) => ({
                                        ...prev,
                                        [w.id]: e.target.value.trim() === '' ? '' : formatDotsNumeric(parsed),
                                      }));
                                      if (openingErrors[w.id]) {
                                        setOpeningErrors((prev) => {
                                          const next = { ...prev };
                                          delete next[w.id];
                                          return next;
                                        });
                                      }
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void handleSaveOpeningBalance(w);
                                      } else if (e.key === 'Escape') {
                                        handleCancelOpeningEdit(w.id);
                                      }
                                    }}
                                    aria-label={`Edit saldo awal manual ${formatWalletLabel(w.name)}`}
                                    className={`w-full h-8 px-2.5 rounded-lg text-xs sm:text-[13px] font-bold font-num tabular-nums focus:outline-none transition-colors ${
                                      isDarkText
                                        ? 'bg-white/45 hover:bg-white/60 focus:bg-white/75 border border-[#1B1406]/20 focus:border-[#1B1406]/50 text-[#1B1406] placeholder:text-[#1B1406]/50'
                                        : 'bg-white/16 hover:bg-white/22 focus:bg-white/26 border border-white/25 focus:border-white/60 text-white placeholder:text-white/60'
                                    }`}
                                  />
                                </div>

                                {isEditingOpening && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={savingOpeningId === w.id}
                                      onClick={() => void handleSaveOpeningBalance(w)}
                                      aria-label="Simpan saldo awal"
                                      className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 transition-colors ${
                                        isDarkText
                                          ? 'bg-[#1B1406] text-white hover:bg-[#33260C]'
                                          : 'bg-white text-[#23402A] hover:bg-white/90'
                                      }`}
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>{savingOpeningId === w.id ? '...' : 'Simpan'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingOpeningId === w.id}
                                      onClick={() => handleCancelOpeningEdit(w.id)}
                                      aria-label="Batal edit saldo awal"
                                      className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                                        isDarkText
                                          ? 'bg-[#1B1406]/15 hover:bg-[#1B1406]/25 text-[#1B1406]'
                                          : 'bg-black/22 hover:bg-black/32 text-white'
                                      }`}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              {openingErr && (
                                <p
                                  role="alert"
                                  className={`text-[10px] font-semibold rounded-lg px-2 py-1 ${
                                    isDarkText
                                      ? 'text-[#8F1D14] bg-white/70'
                                      : 'text-[#FFE0DC] bg-black/25'
                                  }`}
                                >
                                  {openingErr}
                                </p>
                              )}
                            </div>

                            {/* Low-Balance Threshold Alert Control */}
                            <div
                              className={`pt-2 border-t space-y-1.5 ${
                                isDarkText ? 'border-[#1B1406]/15' : 'border-white/18'
                              }`}
                            >
                              {lowBalance.isLow && (
                                <div
                                  data-testid={`wallet-card-low-alert-${w.id}`}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#991B1B]/90 text-white text-[10px] font-bold flex items-center gap-1.5"
                                >
                                  <AlertTriangle className="w-3.5 h-3.5 text-[#FDE68A] shrink-0" />
                                  <span>
                                    Saldo di bawah batas {formatRupiah(lowBalance.threshold, masked)}.
                                    Segera isi saldo!
                                  </span>
                                </div>
                              )}
                              <div className="flex items-center gap-2">
                                <label
                                  htmlFor={`low-threshold-${w.id}`}
                                  className={`text-[11px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                                    isDarkText ? 'text-[#1B1406]/80' : 'text-white/85'
                                  }`}
                                >
                                  <BellRing className="w-3 h-3" />
                                  <span>Batas Saldo</span>
                                </label>
                                <input
                                  id={`low-threshold-${w.id}`}
                                  data-testid={`wallet-threshold-input-${w.id}`}
                                  type="text"
                                  inputMode="numeric"
                                  value={displayedThresholdInput}
                                  onChange={(e) => {
                                    const parsed = parseNumericDigits(e.target.value);
                                    setGridThresholdDrafts((prev) => ({
                                      ...prev,
                                      [w.id]:
                                        e.target.value.trim() === ''
                                          ? ''
                                          : formatDotsNumeric(parsed),
                                    }));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = parseNumericDigits(displayedThresholdInput);
                                      handleChangeLowBalanceThreshold(w.id, val);
                                    }
                                  }}
                                  aria-label={`Batas peringatan saldo rendah ${formatWalletLabel(w.name)}`}
                                  className={`flex-1 min-w-0 h-8 px-2.5 rounded-lg text-xs font-bold font-num tabular-nums focus:outline-none transition-colors ${
                                    isDarkText
                                      ? 'bg-white/45 hover:bg-white/60 focus:bg-white/75 border border-[#1B1406]/20 focus:border-[#1B1406]/50 text-[#1B1406]'
                                      : 'bg-white/16 hover:bg-white/22 focus:bg-white/26 border border-white/25 focus:border-white/60 text-white'
                                  }`}
                                />
                                {thresholdDraft !== undefined && (
                                  <button
                                    type="button"
                                    data-testid={`wallet-threshold-save-${w.id}`}
                                    onClick={() =>
                                      handleChangeLowBalanceThreshold(
                                        w.id,
                                        parseNumericDigits(thresholdDraft)
                                      )
                                    }
                                    className={`h-8 px-2.5 rounded-lg text-[11px] font-extrabold cursor-pointer shrink-0 ${
                                      isDarkText
                                        ? 'bg-[#1B1406] text-white'
                                        : 'bg-white text-[#23402A]'
                                    }`}
                                  >
                                    Simpan
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1">
                                {LOW_BALANCE_PRESET_AMOUNTS.map((preset) => {
                                  const active = lowBalance.threshold === preset.value;
                                  return (
                                    <button
                                      key={preset.value}
                                      type="button"
                                      onClick={() =>
                                        handleChangeLowBalanceThreshold(w.id, preset.value)
                                      }
                                      className={`h-6 px-2 rounded-md text-[10px] font-bold transition-colors cursor-pointer ${
                                        active
                                          ? isDarkText
                                            ? 'bg-[#1B1406] text-white'
                                            : 'bg-white text-[#1E3B25]'
                                          : subtleBtnClass
                                      }`}
                                    >
                                      {preset.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Bottom Flow Stats: Masuk / Keluar + Compact Controls */}
                            <div
                              className={`pt-2 border-t space-y-2 ${
                                isDarkText ? 'border-[#1B1406]/15' : 'border-white/18'
                              }`}
                            >
                              <div className="grid grid-cols-2 gap-2">
                                <div className="min-w-0">
                                  <p
                                    className={`text-[10px] font-medium leading-tight ${
                                      isDarkText ? 'text-[#1B1406]/70' : 'text-white/75'
                                    }`}
                                  >
                                    Masuk
                                  </p>
                                  <p
                                    className={`text-[11px] sm:text-xs font-extrabold font-num tabular-nums truncate ${
                                      isDarkText ? 'text-[#1B1406]' : 'text-white'
                                    }`}
                                  >
                                    {formatRupiah(stats.inflow, masked)}
                                  </p>
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className={`text-[10px] font-medium leading-tight ${
                                      isDarkText ? 'text-[#1B1406]/70' : 'text-white/75'
                                    }`}
                                  >
                                    Keluar
                                  </p>
                                  <p
                                    className={`text-[11px] sm:text-xs font-extrabold font-num tabular-nums truncate ${
                                      isDarkText ? 'text-[#1B1406]' : 'text-white'
                                    }`}
                                  >
                                    {formatRupiah(stats.outflow, masked)}
                                  </p>
                                </div>
                              </div>
                              {(stats.virtualAllocated ?? 0) > 0 && (
                                <div
                                  className={`flex items-center justify-between gap-2 text-[10px] font-num tabular-nums px-2 py-1 rounded-lg ${
                                    isDarkText ? 'bg-[#1B1406]/10 text-[#1B1406]' : 'bg-white/12 text-white/95'
                                  }`}
                                >
                                  <span>Alokasi NabungYuk!! (Virtual)</span>
                                  <span className="font-extrabold shrink-0">
                                    {formatRupiah(stats.virtualAllocated ?? 0, masked)}
                                  </span>
                                </div>
                              )}

                              {/* Card Action Footer: Mutasi, Reorder Arrows, Edit, Delete */}
                              <div className="flex items-center justify-between gap-1.5 flex-wrap">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onViewWalletMutasi(w.id);
                                    }}
                                    className={`h-7 px-2.5 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${subtleBtnClass}`}
                                  >
                                    <ReceiptText className="w-3 h-3" />
                                    <span>Mutasi</span>
                                  </button>
                                  <button
                                    type="button"
                                    data-testid={`wallet-topup-btn-${w.id}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenAddTransactionForWallet?.(w.id);
                                    }}
                                    className={`h-7 px-2.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shadow-xs ${strongBtnClass}`}
                                    title="Tambah transaksi atau top up wallet ini"
                                  >
                                    <Plus className="w-3 h-3" />
                                    <span>Top Up / Catat</span>
                                  </button>
                                </div>

                                <div className="flex items-center gap-1">
                                  {canReorderInGroup && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={itemIndex === 0 || reordering}
                                        onClick={() => void handleMoveCard(w.id, 'up')}
                                        aria-label={`Geser ${formatWalletLabel(w.name)} ke atas`}
                                        title="Geser ke atas"
                                        className={`w-7 h-7 rounded-lg disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${subtleBtnClass}`}
                                      >
                                        <ArrowUp className="w-3 h-3" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={itemIndex === group.items.length - 1 || reordering}
                                        onClick={() => void handleMoveCard(w.id, 'down')}
                                        aria-label={`Geser ${formatWalletLabel(w.name)} ke bawah`}
                                        title="Geser ke bawah"
                                        className={`w-7 h-7 rounded-lg disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer disabled:cursor-not-allowed ${subtleBtnClass}`}
                                      >
                                        <ArrowDown className="w-3 h-3" />
                                      </button>
                                    </>
                                  )}

                                  {onOpenEditWallet && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenEditWallet(w)}
                                      aria-label={`Edit detail ${formatWalletLabel(w.name)}`}
                                      title="Edit nama, desain kartu & catatan akun"
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${subtleBtnClass}`}
                                    >
                                      <Pencil className="w-3 h-3" />
                                    </button>
                                  )}

                                  {onDeleteWallet && sortedWallets.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteId((prev) => (prev === w.id ? null : w.id))
                                      }
                                      aria-label={`Hapus akun ${formatWalletLabel(w.name)}`}
                                      title="Hapus akun"
                                      className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                                        isDarkText
                                          ? 'bg-[#1D1506]/12 hover:bg-[#B45349] hover:text-white text-[#1D1506]'
                                          : 'bg-white/14 hover:bg-[#B45349]/80 text-white'
                                      }`}
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {/* Inline 2-step Delete Confirmation */}
                              {isDeletingConfirm && (
                                <div className="rounded-lg bg-black/35 p-2.5 flex items-center justify-between gap-2 text-[11px]">
                                  <span className="font-semibold text-white">
                                    Hapus akun ini?
                                  </span>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={deletingId === w.id}
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-white font-semibold cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                    <button
                                      type="button"
                                      disabled={deletingId === w.id}
                                      onClick={() => void handleConfirmDelete(w)}
                                      className="px-2 py-1 rounded-md bg-[#D9534F] hover:bg-[#C64541] text-white font-bold cursor-pointer disabled:opacity-60"
                                    >
                                      {deletingId === w.id ? '...' : 'Ya, Hapus'}
                                    </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* "+ Tambah Akun" Button & Security Note */}
        <div className="space-y-2 pt-0.5">
          <button
            type="button"
            onClick={() => {
              if (isWalletLimitReached) {
                onOpenUpgrade?.('multi_wallet');
                return;
              }
              onOpenAddWallet();
            }}
            className="h-9 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] hover:opacity-95 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tambah Akun Bank / E-Wallet</span>
            {isWalletLimitReached && <ProFeatureBadge locked label="PRO" />}
          </button>

          <p className="text-[11px] leading-relaxed text-[#6B7280] dark:text-[#9A9589]">
            Catatan: aplikasi ini tidak terhubung langsung ke rekening kamu. Saldo dihitung dari
            saldo awal + semua transaksi yang kamu tandai ke akun ini, jadi 100% aman &amp; manual.
          </p>
        </div>
      </div>

      {/* Section: Mutasi Antar Akun (Compact Inline Form) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center gap-1.5 px-0.5">
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#3F637D] dark:text-[#9AC0DA]" />
          <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] tracking-tight">
            Mutasi Antar Akun
          </h2>
        </div>

        <form
          onSubmit={handleInlineTransferSubmit}
          className="bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl p-3.5 sm:p-4 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
            + Catat Perpindahan Dana
          </h3>

          {transferError && (
            <div
              role="alert"
              className="p-2.5 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] border border-[#E8CEC9] dark:border-[#59332F] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
            >
              {transferError}
            </div>
          )}

          {transferSuccess && (
            <div
              role="status"
              className="p-2.5 rounded-xl bg-[#EAF4ED] dark:bg-[#1C2D21] border border-[#CBE3D2] dark:border-[#2E4D37] text-[#102A43] dark:text-[#98D9A8] text-xs font-semibold flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{transferSuccess}</span>
            </div>
          )}

          {sortedWallets.length < 2 ? (
            <p className="text-xs text-[#6B665B] dark:text-[#9A9589]">
              Tambahkan minimal 2 akun untuk mencatat mutasi perpindahan dana antar akun.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="inline-mutasi-from"
                    className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                  >
                    Dari Akun
                  </label>
                  <select
                    id="inline-mutasi-from"
                    value={fromWalletId}
                    onChange={(e) => setFromWalletId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                  >
                    {groupedWallets
                      .filter((g) => g.items.length > 0)
                      .map((g) => (
                        <optgroup key={g.key} label={`${g.indexLabel} ${g.title}`}>
                          {g.items.map((w) => (
                            <option key={w.id} value={w.id}>
                              {formatWalletLabel(w.name)} ({formatRupiah(w.balance, masked)})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                  </select>
                </div>

                <div className="space-y-1 min-w-0">
                  <label
                    htmlFor="inline-mutasi-to"
                    className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                  >
                    Ke Akun
                  </label>
                  <select
                    id="inline-mutasi-to"
                    value={toWalletId}
                    onChange={(e) => setToWalletId(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                  >
                    {groupedWallets
                      .filter((g) => g.items.length > 0)
                      .map((g) => (
                        <optgroup key={g.key} label={`${g.indexLabel} ${g.title}`}>
                          {g.items.map((w) => (
                            <option key={w.id} value={w.id}>
                              {formatWalletLabel(w.name)} ({formatRupiah(w.balance, masked)})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1">
                  <label
                    htmlFor="inline-mutasi-date"
                    className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                  >
                    Tanggal
                  </label>
                  <input
                    id="inline-mutasi-date"
                    type="date"
                    value={transferDate}
                    onChange={(e) => setTransferDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="inline-mutasi-amount"
                    className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                  >
                    Jumlah (Rp)
                  </label>
                  <input
                    id="inline-mutasi-amount"
                    type="text"
                    inputMode="numeric"
                    value={transferAmountInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setTransferAmountInput(
                        digits ? formatDotsNumeric(Number(digits)) : ''
                      );
                    }}
                    placeholder="0"
                    className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-bold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#9E988C] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                  />
                </div>

                <div className="space-y-1 col-span-2 sm:col-span-1">
                  <label
                    htmlFor="inline-mutasi-fee"
                    className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                  >
                    Biaya Admin (opsional)
                  </label>
                  <input
                    id="inline-mutasi-fee"
                    type="text"
                    inputMode="numeric"
                    value={transferAdminFeeInput}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/[^\d]/g, '');
                      setTransferAdminFeeInput(
                        digits ? formatDotsNumeric(Number(digits)) : ''
                      );
                    }}
                    placeholder="0"
                    className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#9E988C] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="inline-mutasi-note"
                  className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                >
                  Catatan (opsional)
                </label>
                <input
                  id="inline-mutasi-note"
                  type="text"
                  maxLength={200}
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="Misal: mindahin buat bayar tagihan"
                  className="w-full h-9 px-3 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#9E988C] focus:outline-none focus:border-[#3F637D] dark:focus:border-[#C8AD7F]"
                />
              </div>

              <button
                type="submit"
                disabled={transferring}
                className="w-full h-10 rounded-xl bg-[#557B97] hover:bg-[#466882] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55"
              >
                <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                <span>{transferring ? 'Mencatat Mutasi...' : 'Catat Mutasi'}</span>
              </button>
            </>
          )}
        </form>
      </div>

      {/* Section: Riwayat Mutasi Bulan Ini */}
      <div className="space-y-2 pt-0.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5">
            <ReceiptText className="w-3.5 h-3.5 text-[#3F637D] dark:text-[#9AC0DA]" />
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] tracking-tight">
              Riwayat Mutasi Bulan Ini
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-xl p-0.5">
            <button
              type="button"
              onClick={() => handleShiftHistoryMonth(-1)}
              aria-label="Bulan sebelumnya"
              className="w-7 h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262924] text-[#5E594F] dark:text-[#B5B0A4] flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1.5 text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
              {formatMonthYearID(historyYear, historyMonth)}
            </span>
            <button
              type="button"
              onClick={() => handleShiftHistoryMonth(1)}
              aria-label="Bulan berikutnya"
              className="w-7 h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262924] text-[#5E594F] dark:text-[#B5B0A4] flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-2xl overflow-hidden">
          {monthlyTransfers.length === 0 ? (
            <div className="p-4 text-center space-y-1">
              <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                Belum ada mutasi antar akun di {formatMonthYearID(historyYear, historyMonth)}
              </p>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                Catat perpindahan dana di atas untuk melihat riwayatnya secara otomatis di sini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFECE4] dark:divide-[#282B27]">
              {monthlyTransfers.map((tx) => {
                const fromW = walletById.get(tx.walletId);
                const toW = walletById.get(tx.toWalletId);
                const fromLabel = fromW ? formatWalletLabel(fromW.name) : 'Akun Asal';
                const toLabel = toW ? formatWalletLabel(toW.name) : 'Akun Tujuan';
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => onViewWalletMutasi(tx.walletId)}
                    className="w-full px-3.5 py-2.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222521] flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] flex-wrap">
                        <span className="truncate">{fromLabel}</span>
                        <ArrowRight className="w-3 h-3 text-[#557B97] dark:text-[#9AC0DA] shrink-0" />
                        <span className="truncate">{toLabel}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#7A7468] dark:text-[#9A9589] flex-wrap">
                        <span>{formatShortDateID(tx.date)}</span>
                        {tx.note && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[200px]">{tx.note}</span>
                          </>
                        )}
                        {tx.adminFee > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-num tabular-nums">
                              Admin {formatRupiah(tx.adminFee, masked)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="text-xs sm:text-[13px] font-extrabold font-num tabular-nums text-[#3F637D] dark:text-[#9AC0DA] whitespace-nowrap shrink-0">
                      {formatRupiah(tx.amount, masked)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Quick Physical Cash Mutation Modal: Tarik Tunai / Setor Tunai */}
      <AnimatePresence>
        {cashModalMode && (
          <motion.div
            key="cash-mutation-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeQuickCashModal}
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              key="cash-mutation-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="cash-mutation-title"
              data-testid="cash-mutation-modal"
              initial={
                prefersReducedMotion
                  ? { opacity: 0, scale: 0.96 }
                  : { opacity: 0, y: 40, scale: 0.95 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, scale: 0.96 }
                  : { opacity: 0, y: 28, scale: 0.96 }
              }
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-[460px] max-h-[90vh] bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-t-[28px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-[#EFECE4] dark:border-[#2A2D28]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      cashModalMode === 'tarik'
                        ? 'bg-[#EAF5ED] dark:bg-[#1C2F22] text-[#102A43] dark:text-[#86CF96]'
                        : 'bg-[#FAF3DF] dark:bg-[#102A43] text-[#9A741B] dark:text-[#E2BC59]'
                    }`}
                  >
                    {cashModalMode === 'tarik' ? (
                      <ArrowDownToLine className="w-5 h-5" />
                    ) : (
                      <ArrowUpFromLine className="w-5 h-5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <h3
                      id="cash-mutation-title"
                      className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight"
                    >
                      {cashModalMode === 'tarik' ? 'Tarik Tunai' : 'Setor Tunai'}
                    </h3>
                    <p className="text-[11px] font-medium text-[#6B665B] dark:text-[#9A9589]">
                      {cashModalMode === 'tarik'
                        ? 'Pindahkan dana dari Bank/E-Wallet ke Kas Fisik'
                        : 'Setor uang tunai dari Kas Fisik ke Bank/E-Wallet'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeQuickCashModal}
                  aria-label="Tutup modal mutasi tunai"
                  className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleQuickCashSubmit}
                className="flex-1 overflow-y-auto px-5 py-4 space-y-3.5"
              >
                {cashError && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] border border-[#E8CEC9] dark:border-[#59332F] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
                  >
                    {cashError}
                  </div>
                )}

                {sortedWallets.length < 2 ? (
                  <div className="rounded-2xl bg-[#F7F4ED] dark:bg-[#222521] p-4 text-center space-y-2.5">
                    <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                      Perlu minimal 2 akun wallet
                    </p>
                    <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589]">
                      Tambahkan akun Dana Tunai dan Rekening Bank/E-Wallet agar bisa mencatat tarik atau setor tunai.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCashModalMode(null);
                        onOpenAddWallet();
                      }}
                      className="h-9 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-xs font-extrabold cursor-pointer"
                    >
                      + Tambah Akun Wallet
                    </button>
                  </div>
                ) : (
                  <>
                    {cashWallets.length === 0 && (
                      <div className="px-3 py-2 rounded-xl bg-[#FAF3DF] dark:bg-[#2A2416] border border-[#EBDAA8] dark:border-[#493D22] text-[11px] text-[#785A14] dark:text-[#E8C872] flex items-center justify-between gap-2">
                        <span>Belum ada akun bertipe Dana Tunai. Kamu tetap bisa pilih akun manual di bawah.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setCashModalMode(null);
                            onOpenAddWallet();
                          }}
                          className="font-extrabold underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          + Tambah
                        </button>
                      </div>
                    )}

                    {/* Account selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="cash-modal-from"
                          className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                        >
                          {cashModalMode === 'tarik' ? 'Sumber Dana (Bank/E-Wallet)' : 'Sumber Kas Fisik'}
                        </label>
                        <select
                          id="cash-modal-from"
                          value={cashFromWalletId}
                          onChange={(e) => setCashFromWalletId(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                        >
                          {groupedWallets
                            .filter((g) => g.items.length > 0)
                            .map((g) => (
                              <optgroup key={g.key} label={`${g.indexLabel} ${g.title}`}>
                                {g.items.map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {formatWalletLabel(w.name)} ({formatRupiah(w.balance, masked)})
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="cash-modal-to"
                          className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                        >
                          {cashModalMode === 'tarik' ? 'Tujuan (Kas Fisik)' : 'Tujuan (Bank/E-Wallet)'}
                        </label>
                        <select
                          id="cash-modal-to"
                          value={cashToWalletId}
                          onChange={(e) => setCashToWalletId(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                        >
                          {groupedWallets
                            .filter((g) => g.items.length > 0)
                            .map((g) => (
                              <optgroup key={g.key} label={`${g.indexLabel} ${g.title}`}>
                                {g.items.map((w) => (
                                  <option key={w.id} value={w.id}>
                                    {formatWalletLabel(w.name)} ({formatRupiah(w.balance, masked)})
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                        </select>
                      </div>
                    </div>

                    {/* Nominal + Quick Presets */}
                    <div className="space-y-1.5">
                      <label
                        htmlFor="cash-modal-amount"
                        className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                      >
                        Nominal {cashModalMode === 'tarik' ? 'Tarik Tunai' : 'Setor Tunai'} (Rp)
                      </label>
                      <input
                        id="cash-modal-amount"
                        data-testid="cash-mutation-amount-input"
                        type="text"
                        inputMode="numeric"
                        autoFocus
                        value={cashAmountInput}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/[^\d]/g, '');
                          setCashAmountInput(digits ? formatDotsNumeric(Number(digits)) : '');
                        }}
                        placeholder="Contoh: 200.000"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-base font-extrabold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#9E988C] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                      />
                      <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                        {[50_000, 100_000, 200_000, 500_000, 1_000_000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCashAmountInput(formatDotsNumeric(preset))}
                            className="h-7 px-2.5 rounded-lg bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#E8E3D8] dark:hover:bg-[#31352F] text-[11px] font-bold font-num tabular-nums text-[#3E3A32] dark:text-[#DFDCD3] cursor-pointer transition-colors"
                          >
                            {preset >= 1_000_000 ? `${preset / 1_000_000} jt` : `${preset / 1000} rb`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Date & Admin Fee */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="cash-modal-date"
                          className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                        >
                          Tanggal
                        </label>
                        <input
                          id="cash-modal-date"
                          type="date"
                          value={cashDate}
                          onChange={(e) => setCashDate(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label
                          htmlFor="cash-modal-fee"
                          className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                        >
                          Biaya Admin (opsional)
                        </label>
                        <input
                          id="cash-modal-fee"
                          type="text"
                          inputMode="numeric"
                          value={cashAdminFeeInput}
                          onChange={(e) => {
                            const digits = e.target.value.replace(/[^\d]/g, '');
                            setCashAdminFeeInput(digits ? formatDotsNumeric(Number(digits)) : '');
                          }}
                          placeholder="0"
                          className="w-full h-9 px-2.5 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs font-semibold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                        />
                      </div>
                    </div>

                    {/* Note */}
                    <div className="space-y-1">
                      <label
                        htmlFor="cash-modal-note"
                        className="block text-[11px] font-bold text-[#5E6570] dark:text-[#A39E93]"
                      >
                        Catatan
                      </label>
                      <input
                        id="cash-modal-note"
                        type="text"
                        maxLength={200}
                        value={cashNote}
                        onChange={(e) => setCashNote(e.target.value)}
                        placeholder={
                          cashModalMode === 'tarik'
                            ? 'Contoh: Tarik Tunai ATM BCA'
                            : 'Contoh: Setor Tunai ke Rekening'
                        }
                        className="w-full h-9 px-3 rounded-xl bg-[#F7F6F2] dark:bg-[#232622] border border-[#E3DFD5] dark:border-[#343832] text-xs text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={cashSubmitting}
                        onClick={closeQuickCashModal}
                        className="h-10 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-[#4C473E] dark:text-[#DFDCD3] text-xs font-bold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="submit"
                        data-testid="cash-mutation-submit-btn"
                        disabled={cashSubmitting}
                        className="flex-1 h-10 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-55"
                      >
                        {cashModalMode === 'tarik' ? (
                          <ArrowDownToLine className="w-4 h-4 shrink-0" />
                        ) : (
                          <ArrowUpFromLine className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {cashSubmitting
                            ? 'Menyimpan...'
                            : cashModalMode === 'tarik'
                              ? 'Simpan Tarik Tunai'
                              : 'Simpan Setor Tunai'}
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
