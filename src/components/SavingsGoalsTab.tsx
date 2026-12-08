import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Pencil,
  PiggyBank,
  Plus,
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
  { id: 'forest', label: 'Hijau', hex: '#102A43' },
  { id: 'gold', label: 'Emas', hex: '#C8AD7F' },
  { id: 'teal', label: 'Biru Laut', hex: '#5E8B94' },
  { id: 'tan', label: 'Karamel', hex: '#B88D48' },
  { id: 'terracotta', label: 'Terakota', hex: '#9D6159' },
  { id: 'slate', label: 'Abu Slate', hex: '#68737A' },
];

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

  const monthlySavingsTotal = useMemo(
    () =>
      monthlySavingsHistory.reduce((sum, item) => sum + (Number(item.signedAmount) || 0), 0),
    [monthlySavingsHistory]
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
    const groups: Array<{ date: string; items: typeof monthlySavingsHistory }> = [];
    for (const item of monthlySavingsHistory) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.tx.date) {
        last.items.push(item);
      } else {
        groups.push({ date: item.tx.date, items: [item] });
      }
    }
    return groups;
  }, [monthlySavingsHistory]);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [currentInput, setCurrentInput] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [colorTheme, setColorTheme] = useState<WalletColorTheme>('forest');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => {
    const totalSaved = goals.reduce(
      (sum, g) => sum + Math.max(0, Number(g.currentAmount) || 0),
      0
    );
    const totalTarget = goals.reduce(
      (sum, g) => sum + Math.max(0, Number(g.targetAmount) || 0),
      0
    );
    const completedCount = goals.filter(
      (g) => (Number(g.currentAmount) || 0) >= (Number(g.targetAmount) || 1)
    ).length;
    const activeCount = goals.filter(
      (g) =>
        g.status === 'active' ||
        (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 1)
    ).length;
    const overallPct =
      totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
    return { totalSaved, totalTarget, completedCount, activeCount, overallPct };
  }, [goals]);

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
            className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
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
        stats={[
          {
            label: 'Dana Teralokasi',
            value: formatRupiah(summary.totalSaved, masked),
          },
          {
            label: 'Total Target Goal',
            value: formatRupiah(summary.totalTarget, masked),
          },
          netWorth
            ? {
                label: 'Saldo Bebas Kas',
                value: formatRupiah(netWorth.freeWalletBalance, masked),
                valueTone: netWorth.freeWalletBalance >= 0 ? 'gold' : 'negative',
              }
            : {
                label: 'Status Goal',
                value: `${summary.completedCount}/${goals.length} Tercapai`,
                valueTone: 'gold',
              },
        ]}
      >
        <div className="space-y-1.5 bg-white/10 rounded-2xl p-3 sm:p-3.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-white/85">
              Progres Keseluruhan ({summary.completedCount}/{goals.length} Tercapai)
            </span>
            <span className="font-extrabold font-num text-[#E8D59B]">{summary.overallPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#E2BC59] transition-all"
              style={{ width: `${summary.overallPct}%` }}
            />
          </div>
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

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF3DF] dark:bg-[#292316] text-[#C8AD7F] flex items-center justify-center mx-auto">
            <PiggyBank className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Mulai Target Tabungan Pertamamu
            </h2>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589] max-w-sm mx-auto leading-relaxed">
              Buat goal untuk menabung apa saja — dana darurat, liburan, gadget, atau impian lainnya.
              Setiap goal otomatis tersedia sebagai kategori saat mencatat transaksi baru.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="px-5 py-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
          >
            + Rancang Goal Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {goals.map((goal) => {
            const prog = computeSavingsGoalProgress(goal, todayIso);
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
                        <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                          {goal.title}
                        </h3>
                        <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5 leading-relaxed break-words">
                          {goal.description || 'Belum ada deskripsi — ketuk Edit untuk menambahkan rencana tabungan.'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit goal ${goal.title}`}
                        className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer"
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
                        className="w-9 h-9 rounded-xl bg-[#FAF2F1] dark:bg-[#2E1E1D] hover:bg-[#F2DFDC] dark:hover:bg-[#3D2725] text-[#8B4F47] dark:text-[#F09A90] flex items-center justify-center cursor-pointer"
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
            <div className="w-8 h-8 rounded-xl bg-[#102A43]/12 dark:bg-[#C8AD7F]/20 text-[#102A43] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                Riwayat Tabungan Bulan Ini
              </h2>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] font-num">
                {monthlySavingsHistory.length > 0
                  ? `${monthlySavingsHistory.length} aktivitas · Net ${monthlySavingsTotal >= 0 ? '+' : ''}${formatRupiah(monthlySavingsTotal, masked)}`
                  : `Belum ada aktivitas di ${formatMonthYearID(activeYear, activeMonth)}`}
              </p>
            </div>
          </div>

          {onChangeMonth && (
            <div className="inline-flex items-center gap-1 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => onChangeMonth(-1)}
                aria-label="Bulan sebelumnya"
                className="w-7 h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262A25] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                {formatMonthYearID(activeYear, activeMonth)}
              </span>
              <button
                type="button"
                onClick={() => onChangeMonth(1)}
                aria-label="Bulan berikutnya"
                className="w-7 h-7 rounded-lg hover:bg-[#F4F1EA] dark:hover:bg-[#262A25] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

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
                            <div className="min-w-0 space-y-1">
                              <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug truncate">
                                {headline}
                              </h3>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] border border-[#E8E4DA] dark:border-[#32362F] text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8] max-w-full">
                                <Target className="w-3 h-3 text-[#C8AD7F] shrink-0" />
                                <span className="truncate">{goalTitle}</span>
                              </span>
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
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Target Nominal (Rp)
                  </label>
                  <input
                    id="goal-target"
                    type="text"
                    inputMode="numeric"
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="Contoh: 10000000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                  {Number(targetInput) > 0 && (
                    <p className="text-[11px] font-semibold font-num text-[#8C6D1F] dark:text-[#D4A938]">
                      {formatRupiah(Number(targetInput))}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-current"
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    {editingGoal ? 'Saldo Terkumpul Saat Ini (Rp)' : 'Saldo Terkumpul Awal (Rp)'}
                  </label>
                  <input
                    id="goal-current"
                    type="text"
                    inputMode="numeric"
                    value={currentInput}
                    onChange={(e) => setCurrentInput(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                  {Number(currentInput) > 0 && (
                    <p className="text-[11px] font-semibold font-num text-[#2E6A40] dark:text-[#7BC48B]">
                      {formatRupiah(Number(currentInput))}
                    </p>
                  )}
                  {editingGoal &&
                    Math.round(Number(currentInput) || 0) !==
                      Math.round(editingGoal.currentAmount || 0) && (
                      <p className="text-[11px] font-medium text-[#8C6D1F] dark:text-[#E2BC59]">
                        Perubahan saldo otomatis dicatat sebagai Jurnal Penyesuaian.
                      </p>
                    )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="goal-date"
                    className="block text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Target Tercapai (Opsional)
                  </label>
                  <input
                    id="goal-date"
                    type="date"
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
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
                  value={releaseAmountInput}
                  onChange={(e) => setReleaseAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Contoh: 500000"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#2E6A40]/40"
                />
                {Number(releaseAmountInput) > 0 && (
                  <p className="text-[11px] font-semibold font-num text-[#2E6A40] dark:text-[#7BC48B]">
                    {formatRupiah(Number(releaseAmountInput))}
                  </p>
                )}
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
