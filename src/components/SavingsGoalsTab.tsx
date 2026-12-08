import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpDown,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  SlidersHorizontal,
  Target,
  Trash2,
  X,
} from 'lucide-react';
import type {
  NetWorthSummary,
  PaywallFeatureKey,
  SavingsGoal,
  Transaction,
  Wallet,
  WalletColorTheme,
} from '../types/kasbon';
import {
  computeSavingsGoalProgress,
  formatMonthYearID,
  formatPaymentChannelLabel,
  formatRupiah,
  formatShortDateID,
  formatUppercaseShortDateID,
  formatWalletLabel,
  getMonthlySavingsHistory,
  isSavingsTransaction,
  validateSavingsNominal,
} from '../utils/finance';
import { FREE_PLAN_LIMITS } from '../utils/subscription';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { ProFeatureBadge, QuotaMeterBar } from './PlanBadge';

export interface SavingsGoalFormPayload {
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string;
  colorTheme: WalletColorTheme;
}

interface SavingsGoalsTabProps {
  goals: SavingsGoal[];
  transactions?: Transaction[];
  wallets?: Wallet[];
  netWorth?: NetWorthSummary;
  selectedYear?: number;
  selectedMonth?: number;
  todayIso: string;
  masked: boolean;
  isPro?: boolean;
  onBackToBeranda?: () => void;
  onChangeMonth?: (delta: number) => void;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  onAddGoal: (payload: SavingsGoalFormPayload) => Promise<void>;
  onUpdateGoal: (goalId: string, payload: SavingsGoalFormPayload) => Promise<void>;
  onReleaseGoal?: (
    goal: SavingsGoal,
    payload: { walletId: string; amount: number; date: string; note: string }
  ) => Promise<void>;
  onDeleteGoal: (
    goal: SavingsGoal,
    options?: { releaseAndDetach?: boolean }
  ) => Promise<void>;
  onContributeGoal: (goal: SavingsGoal) => void;
  onEditTransaction?: (tx: Transaction) => void;
  onDeleteTransaction?: (tx: Transaction) => Promise<void>;
}

const GOAL_TEMPLATES: Array<{
  label: string;
  title: string;
  description: string;
  target: number;
  colorTheme: WalletColorTheme;
}> = [
  {
    label: 'Dana Darurat',
    title: 'Dana Darurat',
    description: 'Cadangan biaya hidup 6 bulan untuk kebutuhan mendesak',
    target: 15_000_000,
    colorTheme: 'forest',
  },
  {
    label: 'Liburan',
    title: 'Tabungan Liburan',
    description: 'Tiket, akomodasi, dan uang saku perjalanan impian',
    target: 7_500_000,
    colorTheme: 'teal',
  },
  {
    label: 'Gadget / Laptop',
    title: 'Upgrade Gadget & Laptop',
    description: 'Tabungan pembelian perangkat kerja atau smartphone baru',
    target: 12_000_000,
    colorTheme: 'gold',
  },
  {
    label: 'Emas / Investasi',
    title: 'Tabungan Emas',
    description: 'Akumulasi tabungan logam mulia rutin setiap bulan',
    target: 10_000_000,
    colorTheme: 'tan',
  },
  {
    label: 'Kendaraan / DP',
    title: 'DP Kendaraan',
    description: 'Uang muka pembelian motor atau mobil pribadi',
    target: 20_000_000,
    colorTheme: 'slate',
  },
];

const THEME_STYLES: Record<
  WalletColorTheme,
  { accent: string; badgeBg: string; cardBg: string }
> = {
  forest: {
    accent: '#102A43',
    badgeBg: 'bg-[#102A43] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#E4E8E2] dark:border-[#2C332D]',
  },
  gold: {
    accent: '#C8AD7F',
    badgeBg: 'bg-[#C8AD7F] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#EBE4D3] dark:border-[#363125]',
  },
  teal: {
    accent: '#5E8B94',
    badgeBg: 'bg-[#5E8B94] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#DFE7E9] dark:border-[#2B373A]',
  },
  tan: {
    accent: '#B88D48',
    badgeBg: 'bg-[#B88D48] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#EAE2D3] dark:border-[#352F25]',
  },
  terracotta: {
    accent: '#9D6159',
    badgeBg: 'bg-[#9D6159] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#ECDDD9] dark:border-[#3D2B29]',
  },
  slate: {
    accent: '#68737A',
    badgeBg: 'bg-[#68737A] text-white',
    cardBg: 'bg-white dark:bg-[#1B1D1A] border-[#E3E5E7] dark:border-[#303336]',
  },
};

const COLOR_OPTIONS: Array<{ id: WalletColorTheme; label: string; hex: string }> = [
  { id: 'forest', label: 'Royal Navy', hex: '#01365D' },
  { id: 'gold', label: 'Champagne Gold', hex: '#DCAD6C' },
  { id: 'teal', label: 'Biru Laut', hex: '#5E8B94' },
  { id: 'tan', label: 'Karamel', hex: '#B88D48' },
  { id: 'terracotta', label: 'Terakota', hex: '#9D6159' },
  { id: 'slate', label: 'Abu Slate', hex: '#68737A' },
];

type GoalFilterStatus = 'all' | 'active' | 'overdue' | 'completed';
type GoalSortMode = 'default' | 'progress_desc' | 'target_nearest' | 'amount_desc';
type JournalKindFilter = 'all' | 'deposit' | 'release' | 'adjust';

function formatDotsNumeric(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function addMonthsToIso(baseIso: string, monthsToAdd: number): string {
  const parts = baseIso.split('-').map(Number);
  const year = parts[0] || new Date().getFullYear();
  const monthIdx = (parts[1] || new Date().getMonth() + 1) - 1;
  const day = parts[2] || 1;
  const target = new Date(Date.UTC(year, monthIdx + monthsToAdd, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, lastDay);
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(
    2,
    '0'
  )}-${String(clampedDay).padStart(2, '0')}`;
}

export const SavingsGoalsTab: React.FC<SavingsGoalsTabProps> = ({
  goals,
  transactions = [],
  wallets = [],
  netWorth,
  selectedYear,
  selectedMonth,
  todayIso,
  masked,
  isPro = false,
  onBackToBeranda,
  onChangeMonth,
  onOpenUpgrade,
  onAddGoal,
  onUpdateGoal,
  onReleaseGoal,
  onDeleteGoal,
  onContributeGoal,
  onEditTransaction,
  onDeleteTransaction,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);
  const [goalDeleteError, setGoalDeleteError] = useState<string | null>(null);
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);
  const [deletingTxId, setDeletingTxId] = useState<string | null>(null);
  const [txDeleteError, setTxDeleteError] = useState<string | null>(null);

  // Release / withdraw allocated funds modal state
  const [releaseGoal, setReleaseGoal] = useState<SavingsGoal | null>(null);
  const [releaseAmountInput, setReleaseAmountInput] = useState('');
  const [releaseWalletId, setReleaseWalletId] = useState('');
  const [releaseDate, setReleaseDate] = useState(todayIso);
  const [releaseNote, setReleaseNote] = useState('');
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [releasing, setReleasing] = useState(false);

  // Filter, sort & search states (NabungYuk!! experience)
  const [goalFilter, setGoalFilter] = useState<GoalFilterStatus>('all');
  const [goalSort, setGoalSort] = useState<GoalSortMode>('default');
  const [goalSearch, setGoalSearch] = useState('');
  const [journalGoalFilter, setJournalGoalFilter] = useState<string>('all');
  const [journalKindFilter, setJournalKindFilter] = useState<JournalKindFilter>('all');

  const fallbackDateParts = useMemo(() => {
    const parts = todayIso.split('-').map(Number);
    return {
      year: parts[0] || new Date().getFullYear(),
      month: (parts[1] || new Date().getMonth() + 1) - 1,
    };
  }, [todayIso]);

  const activeYear = typeof selectedYear === 'number' ? selectedYear : fallbackDateParts.year;
  const activeMonth = typeof selectedMonth === 'number' ? selectedMonth : fallbackDateParts.month;

  const walletMap = useMemo(
    () => new Map<string, Wallet>(wallets.map((w) => [w.id, w])),
    [wallets]
  );

  const monthlySavingsHistory = useMemo(
    () => getMonthlySavingsHistory(transactions, goals, activeYear, activeMonth),
    [transactions, goals, activeYear, activeMonth]
  );

  const filteredSavingsHistory = useMemo(() => {
    return monthlySavingsHistory.filter((item) => {
      if (journalGoalFilter !== 'all' && item.tx.categoryId !== journalGoalFilter) {
        return false;
      }
      if (journalKindFilter === 'deposit' && item.entryKind !== 'deposit') {
        return false;
      }
      if (journalKindFilter === 'release' && item.entryKind !== 'release') {
        return false;
      }
      if (
        journalKindFilter === 'adjust' &&
        item.entryKind !== 'adjust_up' &&
        item.entryKind !== 'adjust_down'
      ) {
        return false;
      }
      return true;
    });
  }, [monthlySavingsHistory, journalGoalFilter, journalKindFilter]);

  const monthlySavingsTotal = useMemo(
    () =>
      filteredSavingsHistory.reduce((sum, item) => sum + (Number(item.signedAmount) || 0), 0),
    [filteredSavingsHistory]
  );

  const linkedTxCountByGoal = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tx of transactions) {
      if (isSavingsTransaction(tx, goals) && tx.categoryId) {
        counts.set(tx.categoryId, (counts.get(tx.categoryId) ?? 0) + 1);
      }
    }
    return counts;
  }, [transactions, goals]);

  const groupedSavingsHistory = useMemo(() => {
    const groups: Array<{ date: string; items: typeof filteredSavingsHistory }> = [];
    for (const item of filteredSavingsHistory) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.tx.date) {
        last.items.push(item);
      } else {
        groups.push({ date: item.tx.date, items: [item] });
      }
    }
    return groups;
  }, [filteredSavingsHistory]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [currentInput, setCurrentInput] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [colorTheme, setColorTheme] = useState<WalletColorTheme>('forest');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const goalProgressEntries = useMemo(
    () =>
      goals.map((goal) => ({
        goal,
        prog: computeSavingsGoalProgress(goal, todayIso),
      })),
    [goals, todayIso]
  );

  const summary = useMemo(() => {
    const totalSaved = goals.reduce(
      (sum, g) => sum + Math.max(0, Number(g.currentAmount) || 0),
      0
    );
    const totalTarget = goals.reduce(
      (sum, g) => sum + Math.max(0, Number(g.targetAmount) || 0),
      0
    );
    const completedCount = goalProgressEntries.filter((e) => e.prog.isCompleted).length;
    const overdueCount = goalProgressEntries.filter((e) => e.prog.isOverdue).length;
    const activeCount = goals.filter(
      (g) =>
        g.status === 'active' ||
        (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 1)
    ).length;
    const overallPct =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalSaved, totalTarget, completedCount, overdueCount, activeCount, overallPct };
  }, [goals, goalProgressEntries]);

  const displayedGoals = useMemo(() => {
    const q = goalSearch.trim().toLowerCase();
    const filtered = goalProgressEntries.filter(({ goal, prog }) => {
      if (goalFilter === 'completed' && !prog.isCompleted) return false;
      if (goalFilter === 'overdue' && !prog.isOverdue) return false;
      if (goalFilter === 'active' && prog.isCompleted) return false;
      if (q) {
        const hit =
          goal.title.toLowerCase().includes(q) ||
          (goal.description || '').toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });

    if (goalSort === 'default') return filtered;

    return [...filtered].sort((a, b) => {
      if (goalSort === 'progress_desc') {
        return b.prog.percent - a.prog.percent || b.goal.currentAmount - a.goal.currentAmount;
      }
      if (goalSort === 'amount_desc') {
        return b.goal.currentAmount - a.goal.currentAmount;
      }
      // target_nearest: prioritize active goals with nearest targetDate
      const dateA = a.goal.targetDate || '9999-12-31';
      const dateB = b.goal.targetDate || '9999-12-31';
      return dateA.localeCompare(dateB);
    });
  }, [goalProgressEntries, goalFilter, goalSort, goalSearch]);

  const isGoalLimitReached = !isPro && summary.activeCount >= FREE_PLAN_LIMITS.maxActiveSavingsGoals;

  const openCreateModal = () => {
    if (isGoalLimitReached) {
      onOpenUpgrade?.('savings_goal');
      return;
    }
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setTargetInput('');
    setCurrentInput('0');
    setTargetDate('');
    setColorTheme('forest');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description || '');
    setTargetInput(String(Math.round(goal.targetAmount || 0)));
    setCurrentInput(String(Math.round(goal.currentAmount || 0)));
    setTargetDate(goal.targetDate || '');
    setColorTheme(goal.colorTheme || 'forest');
    setFormError(null);
    setModalOpen(true);
  };

  const openReleaseModal = (goal: SavingsGoal) => {
    setReleaseGoal(goal);
    setReleaseAmountInput(String(Math.max(0, Math.round(goal.currentAmount || 0))));
    setReleaseWalletId(wallets[0]?.id || '');
    setReleaseDate(todayIso);
    setReleaseNote('');
    setReleaseError(null);
  };

  const handleConfirmRelease = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!releaseGoal || !onReleaseGoal) return;
    setReleaseError(null);
    const parsedAmt = Number(releaseAmountInput.replace(/[^\d]/g, '')) || 0;
    const check = validateSavingsNominal(parsedAmt, { label: 'Nominal penarikan' });
    if (!check.valid) {
      setReleaseError(check.error || 'Nominal penarikan tidak valid.');
      return;
    }
    const maxAvail = Math.max(0, Math.round(Number(releaseGoal.currentAmount) || 0));
    if (check.sanitized > maxAvail) {
      setReleaseError(
        `Nominal melebihi saldo alokasi tersedia (${formatRupiah(maxAvail)}).`
      );
      return;
    }
    setReleasing(true);
    try {
      await onReleaseGoal(releaseGoal, {
        walletId: releaseWalletId || wallets[0]?.id || '',
        amount: check.sanitized,
        date: releaseDate || todayIso,
        note: releaseNote.trim(),
      });
      setReleaseGoal(null);
    } catch (err) {
      setReleaseError(
        err instanceof Error ? err.message : 'Gagal melepas alokasi tabungan.'
      );
    } finally {
      setReleasing(false);
    }
  };

  const applyTemplate = (tpl: (typeof GOAL_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setDescription(tpl.description);
    setTargetInput(String(tpl.target));
    setColorTheme(tpl.colorTheme);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanTitle = title.trim();
    const targetAmt = Number(targetInput.replace(/[^\d]/g, '')) || 0;
    const currentAmt = Number(currentInput.replace(/[^\d]/g, '')) || 0;

    if (!cleanTitle) {
      setFormError('Nama tujuan tabungan wajib diisi.');
      return;
    }
    const targetCheck = validateSavingsNominal(targetAmt, { label: 'Target nominal' });
    if (!targetCheck.valid) {
      setFormError(targetCheck.error || 'Target nominal tidak valid.');
      return;
    }
    const currentCheck = validateSavingsNominal(currentAmt, {
      allowZero: true,
      label: 'Saldo terkumpul',
    });
    if (!currentCheck.valid) {
      setFormError(currentCheck.error || 'Saldo terkumpul tidak valid.');
      return;
    }
    const cleanTargetDate = targetDate.trim();
    if (cleanTargetDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanTargetDate)) {
      setFormError('Format tanggal target harus YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      const payload: SavingsGoalFormPayload = {
        title: cleanTitle.slice(0, 80),
        description: description.trim().slice(0, 300),
        targetAmount: targetCheck.sanitized,
        currentAmount: currentCheck.sanitized,
        targetDate: cleanTargetDate,
        colorTheme,
      };
      if (editingGoal) {
        await onUpdateGoal(editingGoal.id, payload);
      } else {
        await onAddGoal(payload);
      }
      setModalOpen(false);
      setEditingGoal(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan target tabungan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={onBackToBeranda}
        topRightActions={
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 rounded-xl bg-[#FEF7F3] dark:bg-[#0B2239] border border-[#01365D]/35 dark:border-[#DCAD6C]/45 text-[#01365D] dark:text-[#FEF7F3] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Buat Goal</span>
            {isGoalLimitReached && <ProFeatureBadge locked label="PRO" />}
          </button>
        }
        eyebrow="ALLOCATED SAVINGS LEDGER"
        title="NabungYuk!!"
        subtitle="Alokasi tabungan virtual di dalam wallet — total aset Anda tidak dikurangi"
        badgeText={`${summary.overallPct}% Tercapai`}
        badgeTone="positive"
        heroAriaLabel="Ringkasan NabungYuk!!"
        stats={
          netWorth
            ? [
                {
                  label: 'Total Aset Wallet',
                  value: formatRupiah(netWorth.totalWalletBalance, masked),
                },
                {
                  label: 'Dana Dialokasikan',
                  value: formatRupiah(summary.totalSaved, masked),
                  valueTone: 'positive',
                },
                {
                  label: 'Dana Tersedia (Bebas)',
                  value: formatRupiah(netWorth.freeWalletBalance, masked),
                  valueTone: netWorth.freeWalletBalance >= 0 ? 'gold' : 'negative',
                },
              ]
            : [
                {
                  label: 'Dana Dialokasikan',
                  value: formatRupiah(summary.totalSaved, masked),
                  valueTone: 'positive',
                },
                {
                  label: 'Total Target Goal',
                  value: formatRupiah(summary.totalTarget, masked),
                },
                {
                  label: 'Status Goal',
                  value: `${summary.completedCount}/${goals.length} Tercapai`,
                  valueTone: 'gold',
                },
              ]
        }
      >
        <div className="space-y-2 bg-white/10 rounded-2xl p-3 sm:p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-white/90">
              Progres Target ({summary.completedCount}/{goals.length} Tercapai · Target{' '}
              <span className="font-num">{formatRupiah(summary.totalTarget, masked)}</span>)
            </span>
            <span className="font-extrabold font-num tabular-nums text-[#E8D59B]">
              {summary.overallPct}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#DCAD6C] transition-all duration-300"
              style={{ width: `${summary.overallPct}%` }}
            />
          </div>
          {netWorth && (
            <p className="text-[11px] text-white/75 leading-snug">
              Total Aset Wallet sudah mencakup Dana Dialokasikan &amp; Dana Tersedia (tanpa hitung ganda).
            </p>
          )}
        </div>
      </FeatureHeroHeader>

      {/* Starter Plan Quota Usage Meter */}
      {!isPro && (
        <QuotaMeterBar
          label="Paket Starter"
          used={summary.activeCount}
          limit={FREE_PLAN_LIMITS.maxActiveSavingsGoals}
          unitLabel="Target Tabungan"
          onUpgrade={() => onOpenUpgrade?.('savings_goal')}
        />
      )}

      {/* Goal Filters & Sorting (only when goals exist) */}
      {goals.length > 0 && (
        <div
          aria-label="Filter dan urutkan target tabungan"
          className="bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-2xl p-2.5 sm:p-3 space-y-2.5"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll-x">
            {(
              [
                { id: 'all' as const, label: `Semua (${goals.length})` },
                { id: 'active' as const, label: `Aktif (${Math.max(0, goals.length - summary.completedCount)})` },
                ...(summary.overdueCount > 0
                  ? [{ id: 'overdue' as const, label: `Terlewat (${summary.overdueCount})` }]
                  : []),
                { id: 'completed' as const, label: `Tercapai (${summary.completedCount})` },
              ] as Array<{ id: GoalFilterStatus; label: string }>
            ).map((tab) => {
              const active = goalFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setGoalFilter(tab.id)}
                  className={`min-h-[40px] sm:min-h-[34px] px-3 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer font-num ${
                    active
                      ? 'bg-[var(--kb-forest)] text-white'
                      : 'bg-[var(--kb-bg)] text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {goals.length >= 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <div className="sm:col-span-7 relative">
                <Search className="w-3.5 h-3.5 text-[var(--kb-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={goalSearch}
                  onChange={(e) => setGoalSearch(e.target.value)}
                  placeholder="Cari nama atau deskripsi goal..."
                  aria-label="Cari target tabungan"
                  className="w-full min-h-[40px] sm:min-h-[36px] pl-8 pr-3 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-xs text-[var(--kb-text)] placeholder:text-[var(--kb-muted)] focus:outline-none focus:ring-2 focus:ring-[#01365D]/30"
                />
              </div>
              <div className="sm:col-span-5 relative flex items-center">
                <ArrowUpDown className="w-3.5 h-3.5 text-[var(--kb-muted)] absolute left-3 pointer-events-none" />
                <select
                  value={goalSort}
                  onChange={(e) => setGoalSort(e.target.value as GoalSortMode)}
                  aria-label="Urutkan target tabungan"
                  className="w-full min-h-[40px] sm:min-h-[36px] pl-8 pr-3 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-xs font-semibold text-[var(--kb-text)] focus:outline-none focus:ring-2 focus:ring-[#01365D]/30 cursor-pointer"
                >
                  <option value="default">Urutan Default</option>
                  <option value="progress_desc">Progress Tertinggi</option>
                  <option value="target_nearest">Jatuh Tempo Terdekat</option>
                  <option value="amount_desc">Alokasi Terbesar</option>
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-3xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF3DF] dark:bg-[#292316] text-[#DCAD6C] flex items-center justify-center mx-auto">
            <PiggyBank className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[var(--kb-text)]">
              Mulai Target Tabungan Pertamamu
            </h2>
            <p className="text-xs text-[var(--kb-muted)] max-w-sm mx-auto leading-relaxed">
              Buat goal untuk menabung apa saja — dana darurat, liburan, gadget, atau impian lainnya.
              Setiap goal otomatis tersedia sebagai kategori saat mencatat transaksi baru.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[var(--kb-forest)] text-white text-xs font-bold cursor-pointer"
          >
            + Rancang Goal Pertama
          </button>
        </div>
      ) : displayedGoals.length === 0 ? (
        <div className="bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-3xl p-6 text-center space-y-2.5">
          <p className="text-sm font-bold text-[var(--kb-text)]">
            Tidak ada target tabungan yang cocok dengan filter ini
          </p>
          <button
            type="button"
            onClick={() => {
              setGoalFilter('all');
              setGoalSearch('');
              setGoalSort('default');
            }}
            className="min-h-[40px] px-4 rounded-xl bg-[var(--kb-forest)] text-white text-xs font-bold cursor-pointer"
          >
            Tampilkan Semua Goal
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedGoals.map(({ goal, prog }) => {
            const style = THEME_STYLES[goal.colorTheme] ?? THEME_STYLES.forest;
            const isDeleting = confirmDeleteId === goal.id;

            return (
              <article
                key={goal.id}
                data-testid={`savings-goal-card-${goal.id}`}
                className={`${style.cardBg} border rounded-3xl p-5 flex flex-col justify-between space-y-4`}
              >
                <div className="space-y-3">
                  {/* Top row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl ${style.badgeBg} flex items-center justify-center shrink-0`}
                      >
                        {prog.isCompleted ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <PiggyBank className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold">
                          <span
                            className={
                              prog.isCompleted
                                ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                                : prog.isOverdue
                                  ? 'text-[#C94A38] dark:text-[#F09A90]'
                                  : 'text-[#8C6D1F] dark:text-[#DCAD6C]'
                            }
                          >
                            {prog.isCompleted
                              ? 'Tercapai'
                              : prog.isOverdue
                                ? `Terlewat ${Math.abs(prog.daysRemaining ?? 0)} hr`
                                : prog.daysRemaining !== null && prog.daysRemaining <= 30
                                  ? `H-${prog.daysRemaining} · Mendekati Target`
                                  : 'Aktif'}
                          </span>
                          {(linkedTxCountByGoal.get(goal.id) ?? 0) > 0 && (
                            <span className="text-[var(--kb-muted)] font-medium font-num">
                              · {linkedTxCountByGoal.get(goal.id)} riwayat
                            </span>
                          )}
                        </div>
                        <h3 className="text-base font-extrabold text-[var(--kb-text)] leading-snug break-words mt-0.5">
                          {goal.title}
                        </h3>
                        <p className="text-xs text-[var(--kb-muted)] mt-0.5 leading-relaxed break-words">
                          {goal.description || 'Belum ada deskripsi — ketuk Edit untuk menambahkan rencana tabungan.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit goal ${goal.title}`}
                        className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGoalDeleteError(null);
                          setConfirmDeleteId(isDeleting ? null : goal.id);
                        }}
                        aria-label={`Hapus goal ${goal.title}`}
                        className="w-10 h-10 sm:w-9 sm:h-9 rounded-xl bg-[#FAF2F1] dark:bg-[#2E1E1D] hover:bg-[#F2DFDC] dark:hover:bg-[#3D2725] text-[#8B4F47] dark:text-[#F09A90] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Inline delete confirmation with Allocated Balance Protection */}
                  {isDeleting && (
                    <div className="p-3 rounded-2xl bg-[#F6E9E7] dark:bg-[#33201E] border border-[#E8CEC9] dark:border-[#52312E] space-y-2 text-xs">
                      {goalDeleteError && (
                        <p className="font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                          {goalDeleteError}
                        </p>
                      )}
                      <p className="font-semibold text-[#8B4F47] dark:text-[#F2B5AD] leading-snug">
                        {goal.currentAmount > 0
                          ? `Goal ini masih menyimpan alokasi ${formatRupiah(goal.currentAmount, masked)}. Hapus goal akan otomatis melepas saldo ke dana bebas & mencatat riwayat pelepasan.`
                          : (linkedTxCountByGoal.get(goal.id) ?? 0) > 0
                            ? `Hapus goal ini? (${linkedTxCountByGoal.get(goal.id)} riwayat transaksi lama tetap tersimpan aman).`
                            : 'Hapus goal ini?'}
                      </p>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={deletingGoalId === goal.id}
                          onClick={() => {
                            setGoalDeleteError(null);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#232622] text-[#5E594F] dark:text-[#C8C3B8] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          disabled={deletingGoalId === goal.id}
                          onClick={async () => {
                            setGoalDeleteError(null);
                            setDeletingGoalId(goal.id);
                            try {
                              await onDeleteGoal(goal, {
                                releaseAndDetach: goal.currentAmount > 0,
                              });
                              setConfirmDeleteId(null);
                            } catch (err) {
                              setGoalDeleteError(
                                err instanceof Error ? err.message : 'Gagal menghapus goal.'
                              );
                            } finally {
                              setDeletingGoalId(null);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#8B4F47] text-white font-bold cursor-pointer disabled:opacity-50"
                        >
                          {deletingGoalId === goal.id
                            ? 'Memproses...'
                            : goal.currentAmount > 0
                              ? 'Lepas Saldo & Hapus'
                              : 'Ya, Hapus'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Progress & Numbers — Symmetrical Single-Line Alignment */}
                  <div className="bg-[#FAF8F4] dark:bg-[#222521] rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs font-semibold text-[#7A7468] dark:text-[#9A9589]">
                        Terkumpul
                      </span>
                      <span className="text-base font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap shrink-0 text-right">
                        {formatRupiah(goal.currentAmount, masked)}
                      </span>
                    </div>

                    <div className="h-2.5 rounded-full bg-[#E9E4D8] dark:bg-[#31352F] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${prog.percent}%`,
                          backgroundColor: prog.isCompleted ? '#2E6A40' : style.accent,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3 text-xs font-num">
                      <span className="text-[#7A7468] dark:text-[#9A9589] whitespace-nowrap">
                        Target:{' '}
                        <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">
                          {formatRupiah(goal.targetAmount, masked)}
                        </strong>
                      </span>
                      <span
                        className={`font-extrabold whitespace-nowrap shrink-0 ${
                          prog.isCompleted
                            ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                            : prog.isOverdue
                              ? 'text-[#C94A38] dark:text-[#F09A90]'
                              : 'text-[#8C6D1F] dark:text-[#E2BC59]'
                        }`}
                      >
                        {prog.isCompleted ? 'Tercapai 100%' : `${prog.percent}%`}
                      </span>
                    </div>

                    {!prog.isCompleted && (
                      <div className="pt-1.5 border-t border-[#EFECE4] dark:border-[#2E322C] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                        <span className="font-num whitespace-nowrap">
                          Kurang {formatRupiah(prog.remaining, masked)}
                        </span>
                        {goal.targetDate && (
                          <span
                            className={`inline-flex items-center gap-1 font-num whitespace-nowrap ${
                              prog.isOverdue
                                ? 'text-[#C94A38] dark:text-[#F09A90] font-bold'
                                : ''
                            }`}
                          >
                            {prog.isOverdue ? (
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                            ) : (
                              <Calendar className="w-3 h-3 shrink-0" />
                            )}
                            {formatShortDateID(goal.targetDate)}
                            {prog.isOverdue
                              ? ` · Lewat ${Math.abs(prog.daysRemaining ?? 0)} hr`
                              : prog.suggestedMonthly
                                ? ` · ~${formatRupiah(prog.suggestedMonthly, masked)}/bln`
                                : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Buttons: Alokasi Nabung & Tarik/Lepas Dana */}
                <div
                  className={
                    onReleaseGoal && goal.currentAmount > 0
                      ? 'grid grid-cols-2 gap-2'
                      : ''
                  }
                >
                  <button
                    type="button"
                    onClick={() => onContributeGoal(goal)}
                    className="w-full h-11 rounded-2xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#223F28] dark:hover:bg-[#B28922] active:scale-[0.99] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer px-2"
                  >
                    <PiggyBank className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {prog.isCompleted ? 'Tambah Lagi' : 'NabungYuk!!'}
                    </span>
                  </button>
                  {onReleaseGoal && goal.currentAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => openReleaseModal(goal)}
                      className="w-full h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] border border-[#E4DFD3] dark:border-[#343832] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer px-2"
                    >
                      <ArrowDownLeft className="w-4 h-4 shrink-0 text-[#2E6A40] dark:text-[#7BC48B]" />
                      <span className="truncate">Tarik / Lepas</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* RIWAYAT TABUNGAN BULAN INI */}
      <section aria-label="Riwayat Tabungan Bulan Ini" className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#01365D]/12 dark:bg-[#DCAD6C]/20 text-[#01365D] dark:text-[#DCAD6C] flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[var(--kb-text)] leading-tight">
                Riwayat Tabungan Bulan Ini
              </h2>
              <p className="text-[11px] text-[var(--kb-muted)] font-num tabular-nums">
                {filteredSavingsHistory.length > 0
                  ? `${filteredSavingsHistory.length} aktivitas · Net ${monthlySavingsTotal >= 0 ? '+' : ''}${formatRupiah(monthlySavingsTotal, masked)}`
                  : `Belum ada aktivitas di ${formatMonthYearID(activeYear, activeMonth)}`}
              </p>
            </div>
          </div>

          {onChangeMonth && (
            <div className="inline-flex items-center gap-1 bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => onChangeMonth(-1)}
                aria-label="Bulan sebelumnya"
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262A25] text-[var(--kb-muted)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold text-[var(--kb-text)] whitespace-nowrap">
                {formatMonthYearID(activeYear, activeMonth)}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(1)}
                aria-label="Bulan berikutnya"
                className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262A25] text-[var(--kb-muted)] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {(monthlySavingsHistory.length > 0 || goals.length > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-2xl p-2">
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-scroll-x">
              {(
                [
                  { id: 'all' as const, label: 'Semua Jenis' },
                  { id: 'deposit' as const, label: 'Alokasi' },
                  { id: 'release' as const, label: 'Pelepasan' },
                  { id: 'adjust' as const, label: 'Penyesuaian' },
                ] as Array<{ id: JournalKindFilter; label: string }>
              ).map((kind) => (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => setJournalKindFilter(kind.id)}
                  className={`min-h-[36px] sm:min-h-[30px] px-2.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    journalKindFilter === kind.id
                      ? 'bg-[var(--kb-forest)] text-white'
                      : 'text-[var(--kb-muted)] hover:text-[var(--kb-text)]'
                  }`}
                >
                  {kind.label}
                </button>
              ))}
            </div>

            {goals.length > 0 && (
              <select
                value={journalGoalFilter}
                onChange={(e) => setJournalGoalFilter(e.target.value)}
                aria-label="Filter riwayat berdasarkan goal"
                className="min-h-[36px] sm:min-h-[30px] px-2.5 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-[11px] font-semibold text-[var(--kb-text)] cursor-pointer max-w-full sm:max-w-[200px]"
              >
                <option value="all">Semua Goal</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {txDeleteError && (
          <div
            role="alert"
            className="p-3 rounded-2xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold flex items-center justify-between gap-2"
          >
            <span>{txDeleteError}</span>
            <button
              type="button"
              onClick={() => setTxDeleteError(null)}
              className="text-[11px] font-bold underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}

        {groupedSavingsHistory.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-6 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] text-[#8C867A] dark:text-[#9A9589] flex items-center justify-center mx-auto">
              <PiggyBank className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada riwayat menabung di {formatMonthYearID(activeYear, activeMonth)}
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589] max-w-sm mx-auto leading-relaxed">
              Tekan tombol <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">Nabung ke Goal Ini</strong> pada salah satu target di atas untuk mencatat setoran pertamamu bulan ini.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedSavingsHistory.map((group) => (
              <div key={group.date} className="space-y-2.5">
                <p className="text-[11px] font-extrabold tracking-wider text-[#7A7468] dark:text-[#9A9589] px-1">
                  {formatUppercaseShortDateID(group.date)}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {group.items.map((entry) => {
                    const { tx, entryKind, goalTitle, headline, detailNote } = entry;
                    const matchedWallet = walletMap.get(tx.walletId);
                    const walletLabel = matchedWallet
                      ? formatWalletLabel(matchedWallet.name)
                      : 'Wallet';
                    const channelLabel = formatPaymentChannelLabel(tx.needOrWant);
                    const methodDisplay = channelLabel
                      ? `${walletLabel} · ${channelLabel}`
                      : walletLabel;
                    const isConfirmingDelete = confirmDeleteTxId === tx.id;
                    const isBusyDeleting = deletingTxId === tx.id;
                    const isReleaseEntry = entryKind === 'release';
                    const isAdjustEntry = entryKind === 'adjust_up' || entryKind === 'adjust_down';
                    const isSystemJournal = isReleaseEntry || isAdjustEntry;
                    const kindLabel = isReleaseEntry
                      ? 'Pelepasan Dana'
                      : entryKind === 'adjust_up'
                        ? 'Penyesuaian (+)'
                        : entryKind === 'adjust_down'
                          ? 'Penyesuaian (-)'
                          : tx.type === 'savings_allocate'
                            ? 'Alokasi Virtual'
                            : 'Setoran';

                    return (
                      <article
                        key={tx.id}
                        data-testid={`savings-history-card-${tx.id}`}
                        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-4 sm:p-4.5 space-y-3 shadow-xs"
                      >
                        {/* Top Header Row: Target badge + Title + Goal pill + Amount */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                                isReleaseEntry
                                  ? 'bg-[#EAF5ED] dark:bg-[#1E3324] text-[#2E6A40] dark:text-[#7BC48B]'
                                  : isAdjustEntry
                                    ? 'bg-[#FAF3DF] dark:bg-[#2F2715] text-[#8C6D1F] dark:text-[#E2BC59]'
                                    : 'bg-[#EEF4F0] dark:bg-[#1F3126] text-[#102A43] dark:text-[#8BE0A2]'
                              }`}
                            >
                              {isReleaseEntry ? (
                                <ArrowDownLeft className="w-5 h-5" />
                              ) : isAdjustEntry ? (
                                <SlidersHorizontal className="w-5 h-5" />
                              ) : (
                                <Target className="w-5 h-5" />
                              )}
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <h3 className="text-sm font-extrabold text-[var(--kb-text)] leading-snug truncate">
                                {headline}
                              </h3>
                              <p className="text-[11px] font-semibold text-[var(--kb-muted)] truncate">
                                {goalTitle} · {formatShortDateID(tx.date)}
                              </p>
                            </div>
                          </div>

                          <p
                            className={`text-sm sm:text-base font-extrabold font-num tabular-nums whitespace-nowrap shrink-0 pt-0.5 ${
                              isReleaseEntry
                                ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                                : isAdjustEntry
                                  ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
                                  : 'text-[#102A43] dark:text-[#82B6C0]'
                            }`}
                          >
                            {isReleaseEntry
                              ? '⇄ '
                              : entryKind === 'adjust_down'
                                ? '- '
                                : '+ '}
                            {formatRupiah(tx.amount, masked)}
                          </p>
                        </div>

                        {/* Subtle Divider + 4 Structured Rows */}
                        <div className="pt-2.5 border-t border-dashed border-[#E8E4DA] dark:border-[#2E322C] space-y-1.5 text-xs">
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#7A7468] dark:text-[#9A9589] shrink-0">
                              Tujuan
                            </span>
                            <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right truncate">
                              {goalTitle}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#7A7468] dark:text-[#9A9589] shrink-0">
                              Jenis
                            </span>
                            <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right">
                              {kindLabel}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#7A7468] dark:text-[#9A9589] shrink-0">
                              Bank / Metode
                            </span>
                            <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right truncate">
                              {isAdjustEntry ? 'Penyesuaian Sistem' : methodDisplay}
                            </span>
                          </div>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="text-[#7A7468] dark:text-[#9A9589] shrink-0">
                              Catatan (opsional)
                            </span>
                            <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB] text-right break-words max-w-[65%]">
                              {detailNote || '-'}
                            </span>
                          </div>
                        </div>

                        {/* Inline Delete Confirmation or Action Row */}
                        {isConfirmingDelete ? (
                          <div className="p-2.5 rounded-2xl bg-[#F6E9E7] dark:bg-[#33201E] border border-[#E8CEC9] dark:border-[#52312E] flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#8B4F47] dark:text-[#F2B5AD] leading-snug">
                              Hapus catatan ini? Saldo goal akan disesuaikan kembali.
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isBusyDeleting}
                                onClick={() => setConfirmDeleteTxId(null)}
                                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#232622] text-[#5E594F] dark:text-[#C8C3B8] font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                disabled={isBusyDeleting}
                                onClick={async () => {
                                  if (!onDeleteTransaction) return;
                                  setTxDeleteError(null);
                                  setDeletingTxId(tx.id);
                                  try {
                                    await onDeleteTransaction(tx);
                                    setConfirmDeleteTxId(null);
                                  } catch (err) {
                                    setTxDeleteError(
                                      err instanceof Error
                                        ? err.message
                                        : 'Gagal menghapus catatan tabungan.'
                                    );
                                  } finally {
                                    setDeletingTxId(null);
                                  }
                                }}
                                className="px-2.5 py-1.5 rounded-lg bg-[#C94A38] text-white font-bold cursor-pointer disabled:opacity-50"
                              >
                                {isBusyDeleting ? 'Menghapus...' : 'Ya, Hapus'}
                              </button>
                            </div>
                          </div>
                        ) : (
                          (onEditTransaction || onDeleteTransaction) && (
                            <div
                              className={
                                onEditTransaction && !isSystemJournal && onDeleteTransaction
                                  ? 'grid grid-cols-2 gap-2 pt-0.5'
                                  : 'pt-0.5'
                              }
                            >
                              {onEditTransaction && !isSystemJournal && (
                                <button
                                  type="button"
                                  onClick={() => onEditTransaction(tx)}
                                  className="w-full h-9 rounded-xl bg-[#EEF4F0] dark:bg-[#1F2E24] hover:bg-[#E1ECE5] dark:hover:bg-[#273B2E] text-[#102A43] dark:text-[#9AD0B0] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>
                              )}
                              {onDeleteTransaction && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTxDeleteError(null);
                                    setConfirmDeleteTxId(tx.id);
                                  }}
                                  className="w-full h-9 rounded-xl bg-[#FAF0EE] dark:bg-[#2E1E1D] hover:bg-[#F3DFDC] dark:hover:bg-[#3C2624] text-[#C94A38] dark:text-[#F09A90] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus Catatan</span>
                                </button>
                              )}
                            </div>
                          )
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CREATE / EDIT GOAL MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="savings-goal-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[520px] max-h-[92vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[#EFECE4] dark:border-[#282B27]">
              <div className="min-w-0">
                <h2
                  id="savings-goal-modal-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center gap-2"
                >
                  <Target className="w-5 h-5 text-[#C8AD7F]" />
                  <span>{editingGoal ? 'Edit Target NabungYuk!!' : 'Rancang Goal NabungYuk!!'}</span>
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                  Otomatis tersedia sebagai kategori di form Catat Transaksi Baru
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Tutup form target tabungan"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex-1 overflow-y-auto px-5 py-4 space-y-4"
            >
              {formError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
                >
                  {formError}
                </div>
              )}

              {/* Quick Inspiration Templates (Create only) */}
              {!editingGoal && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    INSPIRASI CEPAT (BISA DIUBAH BEBAS)
                  </p>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar touch-scroll-x pb-1">
                    {GOAL_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className="px-3 py-1.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {tpl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="goal-title"
                  className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Nama Goal Tabungan
                </label>
                <input
                  id="goal-title"
                  type="text"
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Dana Darurat, Beli Laptop, Liburan Bali"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:font-normal placeholder:text-[#A39E93] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="goal-desc"
                  className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Deskripsi yang Akan Ditabung
                </label>
                <textarea
                  id="goal-desc"
                  rows={3}
                  maxLength={300}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tulis detail barang, rencana, atau strategi menabung Anda (bisa diedit kapan saja)..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#A39E93] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-target"
                    className="block text-xs font-semibold text-[var(--kb-muted)]"
                  >
                    Target Nominal (Rp)
                  </label>
                  <input
                    id="goal-target"
                    type="text"
                    inputMode="numeric"
                    value={targetInput ? formatDotsNumeric(Number(targetInput)) : ''}
                    onChange={(e) => setTargetInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Contoh: 10.000.000"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-sm font-bold font-num tabular-nums text-[var(--kb-text)] focus:outline-none focus:ring-2 focus:ring-[#DCAD6C]/50"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: '+1jt', amount: 1_000_000 },
                      { label: '+5jt', amount: 5_000_000 },
                      { label: '+10jt', amount: 10_000_000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setTargetInput(String((Number(targetInput) || 0) + preset.amount))
                        }
                        className="min-h-[30px] px-2 rounded-lg bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[11px] font-bold font-num text-[var(--kb-text)] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-current"
                    className="block text-xs font-semibold text-[var(--kb-muted)]"
                  >
                    {editingGoal ? 'Saldo Terkumpul Saat Ini (Rp)' : 'Saldo Terkumpul Awal (Rp)'}
                  </label>
                  <input
                    id="goal-current"
                    type="text"
                    inputMode="numeric"
                    value={currentInput ? formatDotsNumeric(Number(currentInput)) : ''}
                    onChange={(e) => setCurrentInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-sm font-bold font-num tabular-nums text-[var(--kb-text)] focus:outline-none focus:ring-2 focus:ring-[#DCAD6C]/50"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: '+100rb', amount: 100_000 },
                      { label: '+500rb', amount: 500_000 },
                      { label: '+1jt', amount: 1_000_000 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          setCurrentInput(String((Number(currentInput) || 0) + preset.amount))
                        }
                        className="min-h-[30px] px-2 rounded-lg bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[11px] font-bold font-num text-[var(--kb-text)] cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  {editingGoal &&
                    Math.round(Number(currentInput) || 0) !==
                      Math.round(editingGoal.currentAmount || 0) && (
                      <p className="text-[11px] font-medium text-[#8C6D1F] dark:text-[#E2BC59]">
                        Perubahan saldo otomatis dicatat sebagai Jurnal Penyesuaian.
                      </p>
                    )}
                </div>
              </div>

              {(Number(targetInput) || 0) > 0 && (
                <div className="rounded-2xl bg-[var(--kb-bg)] border border-[var(--kb-border)] px-3.5 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[var(--kb-muted)]">Estimasi Progres Awal</span>
                    <span className="font-extrabold font-num tabular-nums text-[var(--kb-text)]">
                      {Math.min(
                        100,
                        Math.round(((Number(currentInput) || 0) / Number(targetInput)) * 100)
                      )}
                      % ({formatRupiah(Number(currentInput) || 0)} /{' '}
                      {formatRupiah(Number(targetInput))})
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E6E0D4] dark:bg-[#30342E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--kb-forest)] dark:bg-[#DCAD6C] transition-all"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(((Number(currentInput) || 0) / Number(targetInput)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-date"
                    className="block text-xs font-semibold text-[var(--kb-muted)]"
                  >
                    Target Tercapai (Opsional)
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-sm font-num text-[var(--kb-text)]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: '+3 Bln', months: 3 },
                      { label: '+6 Bln', months: 6 },
                      { label: '+1 Thn', months: 12 },
                    ].map((d) => (
                      <button
                        key={d.label}
                        type="button"
                        onClick={() => setTargetDate(addMonthsToIso(todayIso, d.months))}
                        className="min-h-[28px] px-2 rounded-lg bg-[#F4F1EA] dark:bg-[#242722] text-[10px] font-bold text-[var(--kb-text)] cursor-pointer"
                      >
                        {d.label}
                      </button>
                    ))}
                    {targetDate && (
                      <button
                        type="button"
                        onClick={() => setTargetDate('')}
                        className="min-h-[28px] px-2 rounded-lg text-[10px] font-bold text-[#9A3A31] dark:text-[#F5B0A8] cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                    Warna Tema Goal
                  </span>
                  <div className="flex items-center gap-2 pt-1.5">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColorTheme(c.id)}
                        aria-label={`Warna ${c.label}`}
                        aria-pressed={colorTheme === c.id}
                        className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                          colorTheme === c.id
                            ? 'ring-2 ring-offset-2 ring-[#1F1D18] dark:ring-white dark:ring-offset-[#171917] scale-110'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#E6E2D8] text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#223F28] dark:hover:bg-[#B28922] text-white text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {saving ? 'Menyimpan...' : editingGoal ? 'Simpan Perubahan' : 'Simpan Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RELEASE / WITHDRAW ALLOCATED SAVINGS MODAL */}
      {releaseGoal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="release-goal-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !releasing) setReleaseGoal(null);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[460px] rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl">
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[#EFECE4] dark:border-[#282B27]">
              <div className="min-w-0">
                <h2
                  id="release-goal-modal-title"
                  className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center gap-2"
                >
                  <ArrowDownLeft className="w-5 h-5 text-[#2E6A40] dark:text-[#7BC48B]" />
                  <span>Tarik / Lepas Dana Tabungan</span>
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5 truncate">
                  {releaseGoal.title} · Tersedia {formatRupiah(releaseGoal.currentAmount, masked)}
                </p>
              </div>
              <button
                type="button"
                disabled={releasing}
                onClick={() => setReleaseGoal(null)}
                aria-label="Tutup form pelepasan dana"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmRelease} className="px-5 py-4 space-y-4">
              {releaseError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
                >
                  {releaseError}
                </div>
              )}

              <div className="rounded-xl bg-[#EEF4F0] dark:bg-[#1E2E23] border border-[#CFE0D5] dark:border-[#2C4735] px-3 py-2 text-[11px] text-[#1D3B28] dark:text-[#9FD6B0] leading-snug">
                Dana yang dilepas kembali berstatus <strong>saldo bebas</strong> di wallet tanpa mengubah total aset aktual Anda.
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="release-amount"
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Nominal Pelepasan (Rp)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setReleaseAmountInput(
                        String(Math.max(0, Math.round(releaseGoal.currentAmount || 0)))
                      )
                    }
                    className="text-[11px] font-bold text-[#102A43] dark:text-[#C8AD7F] hover:underline cursor-pointer"
                  >
                    Lepas Semua
                  </button>
                </div>
                <input
                  id="release-amount"
                  type="text"
                  inputMode="numeric"
                  value={releaseAmountInput ? formatDotsNumeric(Number(releaseAmountInput)) : ''}
                  onChange={(e) => setReleaseAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Contoh: 500.000"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[var(--kb-bg)] border border-[var(--kb-border)] text-sm font-bold font-num tabular-nums text-[var(--kb-text)] focus:outline-none focus:ring-2 focus:ring-[#2E6A40]/40"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {[0.25, 0.5, 1].map((ratio) => {
                      const val = Math.round((releaseGoal.currentAmount || 0) * ratio);
                      if (val <= 0) return null;
                      return (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setReleaseAmountInput(String(val))}
                          className="min-h-[28px] px-2 rounded-lg bg-[#F4F1EA] dark:bg-[#242722] text-[10px] font-bold font-num text-[var(--kb-text)] cursor-pointer"
                        >
                          {ratio === 1 ? '100%' : `${ratio * 100}%`}
                        </button>
                      );
                    })}
                  </div>
                  {Number(releaseAmountInput) > 0 && (
                    <p className="text-[11px] font-semibold font-num text-[#2E6A40] dark:text-[#7BC48B]">
                      Sisa goal:{' '}
                      {formatRupiah(
                        Math.max(0, (releaseGoal.currentAmount || 0) - Number(releaseAmountInput))
                      )}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="release-wallet"
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Wallet Tujuan Bebas
                  </label>
                  <select
                    id="release-wallet"
                    value={releaseWalletId}
                    onChange={(e) => setReleaseWalletId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                  >
                    {wallets.length === 0 ? (
                      <option value="">Wallet Utama</option>
                    ) : (
                      wallets.map((w) => (
                        <option key={w.id} value={w.id}>
                          {formatWalletLabel(w.name)}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="release-date"
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Tanggal
                  </label>
                  <input
                    id="release-date"
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="release-note"
                  className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Catatan (Opsional)
                </label>
                <input
                  id="release-note"
                  type="text"
                  maxLength={300}
                  value={releaseNote}
                  onChange={(e) => setReleaseNote(e.target.value)}
                  placeholder="Contoh: Digunakan untuk realisasi pembelian"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              <div className="pt-2 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={releasing}
                  onClick={() => setReleaseGoal(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#E6E2D8] text-xs font-semibold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={releasing}
                  className="px-5 py-2.5 rounded-xl bg-[#2E6A40] hover:bg-[#245533] text-white text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {releasing ? 'Memproses...' : 'Lepas Dana Sekarang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
