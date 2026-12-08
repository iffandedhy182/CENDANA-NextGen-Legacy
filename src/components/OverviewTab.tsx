import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BellRing,
  Calendar,
  ChartCandlestick,
  ChartPie,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileBarChart2,
  Lock,
  PiggyBank,
  ReceiptText,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Wallet as WalletIcon,
  X,
  CreditCard,
} from 'lucide-react';
import { loadDisplayPreferences, resolveHeaderCardClasses, HEADER_FONT_OPTIONS } from '../utils/displayPreferences';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';
import { CalendarModal } from './modals/CalendarModal';
import type {
  BudgetProgressItem,
  Category,
  MonthlyReportSummary,
  MoreSubView,
  NetWorthSummary,
  OverviewPeriodScope,
  PaywallFeatureKey,
  RecurringBill,
  SavingsGoal,
  TabId,
  Transaction,
  Wallet,
} from '../types/kasbon';
import {
  computeBillCycleStatus,
  computeBudgetProgress,
  computeSavingsGoalProgress,
  formatCompactRupiah,
  formatMonthYearID,
  formatRupiah,
  formatShortDateID,
  getBalanceTrendHexColor,
  getPeriodKey,
  getTimeGreeting,
  sortCategoriesByOrder,
} from '../utils/finance';
import { SorayaAvatar } from './SorayaAvatar';

const MONTHS_PICKER_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function getDashboardBudgetsStorageKey(ownerUid: string): string {
  return `kasbon_dashboard_budget_ids_${ownerUid || 'demo'}`;
}

function loadSavedBudgetIds(ownerUid: string): string[] {
  try {
    const raw = localStorage.getItem(getDashboardBudgetsStorageKey(ownerUid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function getMainMenuStorageKey(ownerUid: string): string {
  return `kasbon_main_menu_v1_${ownerUid || 'demo'}`;
}

interface MainMenuPrefs {
  order: string[];
  hidden: string[];
}

const DEFAULT_MAIN_MENU_IDS = [
  'anggaran',
  'calendar',
  'investments',
  'debts',
  'nabung',
  'transaksi',
  'laporan',
  'bills',
  'pro',
  'reviews',
  'display_settings',
];

function loadSavedMainMenuPrefs(ownerUid: string): MainMenuPrefs {
  try {
    const raw = localStorage.getItem(getMainMenuStorageKey(ownerUid));
    if (!raw) return { order: DEFAULT_MAIN_MENU_IDS, hidden: [] };
    const parsed = JSON.parse(raw) as Partial<MainMenuPrefs>;
    const validSet = new Set(DEFAULT_MAIN_MENU_IDS);
    const savedOrder = Array.isArray(parsed.order)
      ? parsed.order.filter((id): id is string => typeof id === 'string' && validSet.has(id))
      : [];
    const mergedOrder = [
      ...savedOrder,
      ...DEFAULT_MAIN_MENU_IDS.filter((id) => !savedOrder.includes(id)),
    ];
    const savedHidden = Array.isArray(parsed.hidden)
      ? parsed.hidden.filter((id): id is string => typeof id === 'string' && validSet.has(id))
      : [];
    // Never allow all items to be hidden
    const safeHidden =
      savedHidden.length >= mergedOrder.length ? [] : savedHidden;
    return { order: mergedOrder, hidden: safeHidden };
  } catch {
    return { order: DEFAULT_MAIN_MENU_IDS, hidden: [] };
  }
}

interface OverviewTabProps {
  ownerUid: string;
  displayName: string;
  todayIso: string;
  selectedYear: number;
  selectedMonth: number;
  periodScope: OverviewPeriodScope;
  netWorth: NetWorthSummary;
  periodReport: MonthlyReportSummary;
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  bills: RecurringBill[];
  savingsGoals?: SavingsGoal[];
  budgetProgress: BudgetProgressItem[];
  masked: boolean;
  isPro: boolean;
  isSuperuser?: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime?: boolean;
  onToggleMasked: () => void;
  onChangeScope: (scope: OverviewPeriodScope) => void;
  onSelectYearMonth: (year: number, monthIndex: number) => void;
  onChangeMonth: (delta: number) => void;
  onNavigateTab: (tab: TabId, moreSub?: MoreSubView) => void;
  onOpenWalletBalances: () => void;
  onOpenUpgrade: (feature?: PaywallFeatureKey) => void;
}

export const OverviewTab: React.FC<OverviewTabProps> = ({
  ownerUid,
  displayName,
  todayIso,
  selectedYear,
  selectedMonth,
  periodScope,
  netWorth,
  periodReport,
  transactions,
  wallets,
  categories,
  bills,
  savingsGoals = [],
  masked,
  isPro,
  isSuperuser = false,
  isFounder = false,
  isConcierge = false,
  isLifetime = false,
  onToggleMasked,
  onChangeScope,
  onSelectYearMonth,
  onChangeMonth,
  onNavigateTab,
  onOpenWalletBalances,
  onOpenUpgrade,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  const effectiveFounder = Boolean(isFounder || (isSuperuser && !isConcierge));
  const effectiveConcierge = Boolean(isConcierge);

  const displayPrefs = loadDisplayPreferences(ownerUid, {
    isFounder: effectiveFounder,
    isConcierge: effectiveConcierge,
    isSuperuser: effectiveFounder,
  });
  const vf = useFounderVisualFoundation(effectiveFounder);
  const isFounderSuiteActive = Boolean(
    effectiveFounder && vf && displayPrefs.headerCardTheme === 'role_default'
  );
  const heroGradientClasses = isFounderSuiteActive && vf
    ? vf.heroCardClasses
    : resolveHeaderCardClasses(displayPrefs.headerCardTheme, {
        isFounder: effectiveFounder,
        isConcierge: effectiveConcierge,
        isSuperuser: effectiveFounder,
        isLifetime,
        isPro,
      });
  const heroFontClass = HEADER_FONT_OPTIONS.find((f) => f.id === displayPrefs.headerFontFamily)?.fontClass ?? '';

  // Independent Pemantauan Anggaran controls (period + visible categories)
  const [monitorScope, setMonitorScope] = useState<'monthly' | 'yearly'>('monthly');
  const [monitorYear, setMonitorYear] = useState<number>(selectedYear);
  const [monitorMonth, setMonitorMonth] = useState<number>(selectedMonth);
  const [monitorPickerOpen, setMonitorPickerOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [menuCustomizeOpen, setMenuCustomizeOpen] = useState(false);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [mainMenuPrefs, setMainMenuPrefs] = useState<MainMenuPrefs>(() =>
    loadSavedMainMenuPrefs(ownerUid)
  );
  const [pinnedBudgetIds, setPinnedBudgetIds] = useState<string[]>(() =>
    loadSavedBudgetIds(ownerUid)
  );

  useEffect(() => {
    setPinnedBudgetIds(loadSavedBudgetIds(ownerUid));
    setMainMenuPrefs(loadSavedMainMenuPrefs(ownerUid));
  }, [ownerUid]);

  const persistMainMenuPrefs = (next: MainMenuPrefs) => {
    setMainMenuPrefs(next);
    try {
      localStorage.setItem(getMainMenuStorageKey(ownerUid), JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const persistPinnedBudgetIds = (nextIds: string[]) => {
    setPinnedBudgetIds(nextIds);
    try {
      localStorage.setItem(getDashboardBudgetsStorageKey(ownerUid), JSON.stringify(nextIds));
    } catch {
      // ignore storage errors
    }
  };

  const todayParts = useMemo(() => {
    const p = todayIso.split('-').map(Number);
    return { year: p[0] || 2026, month: (p[1] || 11) - 1 };
  }, [todayIso]);

  const yearOptions = useMemo(() => {
    const base = todayParts.year;
    const set = new Set<number>([
      base - 2,
      base - 1,
      base,
      base + 1,
      base + 2,
      selectedYear,
      monitorYear,
    ]);
    return Array.from(set).sort((a, b) => a - b);
  }, [todayParts.year, selectedYear, monitorYear]);

  const orderedExpenseCategories = useMemo(
    () => sortCategoriesByOrder(categories.filter((c) => c.type === 'expense')),
    [categories]
  );

  const monitorBudgetProgress = useMemo(
    () =>
      computeBudgetProgress(
        transactions,
        categories,
        monitorYear,
        monitorMonth,
        monitorScope,
        savingsGoals
      ),
    [transactions, categories, monitorYear, monitorMonth, monitorScope, savingsGoals]
  );

  const validPinnedIds = useMemo(() => {
    const existingSet = new Set(orderedExpenseCategories.map((c) => c.id));
    return pinnedBudgetIds.filter((id) => existingSet.has(id));
  }, [pinnedBudgetIds, orderedExpenseCategories]);

  const displayedBudgets = useMemo(() => {
    if (validPinnedIds.length > 0) {
      const progressById = new Map(monitorBudgetProgress.map((item) => [item.category.id, item]));
      const pinnedSet = new Set(validPinnedIds);
      return orderedExpenseCategories
        .filter((cat) => pinnedSet.has(cat.id))
        .map((cat) => progressById.get(cat.id))
        .filter((item): item is BudgetProgressItem => Boolean(item));
    }
    const withActivity = monitorBudgetProgress.filter((b) => b.budget > 0 || b.spent > 0);
    return (withActivity.length > 0 ? withActivity : monitorBudgetProgress).slice(0, 3);
  }, [validPinnedIds, monitorBudgetProgress, orderedExpenseCategories]);

  const togglePinnedCategory = (categoryId: string) => {
    const next = validPinnedIds.includes(categoryId)
      ? validPinnedIds.filter((id) => id !== categoryId)
      : [...validPinnedIds, categoryId];
    persistPinnedBudgetIds(next);
  };

  const monthlyBudgetSum = categories
    .filter((c) => c.type === 'expense')
    .reduce((sum, c) => sum + (c.monthlyBudget || 0), 0);

  const activePeriodBudget =
    periodScope === 'yearly'
      ? monthlyBudgetSum * 12
      : periodScope === 'monthly'
        ? monthlyBudgetSum
        : 0;

  const budgetUsedPercent =
    activePeriodBudget > 0
      ? Math.min(100, Math.round((periodReport.regularExpense / activePeriodBudget) * 100))
      : 0;
  const remainingBudget = Math.max(0, activePeriodBudget - periodReport.regularExpense);

  const isAllTimeScope = periodScope === 'all';
  const chartTotalBudget = isAllTimeScope ? monthlyBudgetSum * 12 : activePeriodBudget;
  const chartSpentAmount = isAllTimeScope ? periodReport.totalOutflow : periodReport.regularExpense;
  const chartIsOverBudget = chartTotalBudget > 0 && chartSpentAmount > chartTotalBudget;
  const chartRemainingAmount = Math.max(0, chartTotalBudget - chartSpentAmount);
  const chartRemainingPct =
    chartTotalBudget > 0
      ? chartIsOverBudget
        ? 0
        : Math.max(0, Math.min(100, Math.round((chartRemainingAmount / chartTotalBudget) * 100)))
      : 0;
  const chartUsedPct =
    chartTotalBudget > 0
      ? chartIsOverBudget
        ? 100
        : Math.max(0, Math.min(100, Math.round((chartSpentAmount / chartTotalBudget) * 100)))
      : 0;
  const chartCircumference = 2 * Math.PI * 36;
  const chartRemainingArc = (chartRemainingPct / 100) * chartCircumference;
  const chartUsedArc = (chartUsedPct / 100) * chartCircumference;

  const periodHeading =
    periodScope === 'all'
      ? 'AKUMULASI REAL-TIME'
      : periodScope === 'yearly'
        ? 'RINGKASAN TAHUNAN'
        : 'RINGKASAN BULANAN';

  const periodDisplayLabel =
    periodScope === 'all'
      ? 'Semua Periode'
      : periodScope === 'yearly'
        ? `Tahun ${selectedYear}`
        : formatMonthYearID(selectedYear, selectedMonth);

  const periodSubLabel =
    periodScope === 'all'
      ? 'akumulasi semua waktu'
      : periodScope === 'yearly'
        ? `sepanjang ${selectedYear}`
        : formatMonthYearID(selectedYear, selectedMonth);

  const monitorPeriodLabel =
    monitorScope === 'yearly'
      ? `Tahun ${monitorYear}`
      : formatMonthYearID(monitorYear, monitorMonth);

  const allQuickMenus: Array<{
    id: string;
    label: string;
    iconColor: string;
    icon: React.ReactNode;
    lockedPro?: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'anggaran',
      label: 'Budget',
      iconColor: 'text-[#C8AD7F] dark:text-[#E2BC59]',
      icon: <ChartPie className="w-5 h-5" />,
      onClick: () => onNavigateTab('anggaran'),
    },
    {
      id: 'calendar',
      label: 'Kalender',
      iconColor: 'text-[#5E8B94] dark:text-[#82B6C0]',
      icon: <Calendar className="w-5 h-5" />,
      onClick: () => setCalendarModalOpen(true),
    },
    {
      id: 'investments',
      label: 'Investasi',
      iconColor: 'text-[#081B2C] dark:text-[#86EFAC]',
      icon: <ChartCandlestick className="w-5 h-5" />,
      onClick: () => onNavigateTab('lainnya', 'investments'),
    },
    {
      id: 'debts',
      label: 'Pinjaman',
      iconColor: 'text-[#9D6159] dark:text-[#F0A49B]',
      icon: <CreditCard className="w-5 h-5" />,
      onClick: () => onNavigateTab('lainnya', 'debts'),
    },
    {
      id: 'nabung',
      label: 'NabungYuk!!',
      iconColor: 'text-[#9D6159] dark:text-[#F0A49B]',
      icon: <PiggyBank className="w-5 h-5" />,
      onClick: () => onNavigateTab('nabung'),
    },
    {
      id: 'wallets',
      label: 'Wallet',
      iconColor: 'text-[#102A43] dark:text-[#7BC48B]',
      icon: <WalletIcon className="w-5 h-5" />,
      onClick: onOpenWalletBalances,
    },
    {
      id: 'transaksi',
      label: 'Transaksi',
      iconColor: 'text-[#26231D] dark:text-[#F3F1EB]',
      icon: <ReceiptText className="w-5 h-5" />,
      onClick: () => onNavigateTab('transaksi'),
    },
    {
      id: 'laporan',
      label: 'Laporan',
      iconColor: 'text-[#5E8B94] dark:text-[#82B6C0]',
      icon: <FileBarChart2 className="w-5 h-5" />,
      onClick: () => onNavigateTab('laporan'),
    },
    {
      id: 'bills',
      label: 'Tagihan',
      iconColor: 'text-[#B87D28] dark:text-[#E8BC73]',
      icon: <BellRing className="w-5 h-5" />,
      onClick: () => onNavigateTab('lainnya', 'bills'),
    },
    {
      id: 'pro',
      label: 'CENDANA Pro',
      iconColor: 'text-[#C8AD7F] dark:text-[#E2BC59]',
      icon: <Sparkles className="w-5 h-5" />,
      lockedPro: false,
      onClick: () => onOpenUpgrade('general'),
    },
    {
      id: 'ai_advisor',
      label: 'Soraya · AI',
      iconColor: 'text-[#102A43] dark:text-[#E2BC59]',
      icon: <SorayaAvatar size="md" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full" />,
      lockedPro: !isPro,
      onClick: () =>
        isPro ? onNavigateTab('lainnya', 'ai_advisor') : onOpenUpgrade('ai_advisor'),
    },
    {
      id: 'reviews',
      label: 'Rating & Reviews',
      iconColor: 'text-[#C8AD7F] dark:text-[#E2BC59]',
      icon: <Star className="w-5 h-5" />,
      onClick: () => onNavigateTab('lainnya', 'reviews'),
    },
    {
      id: 'display_settings',
      label: 'Tampilan',
      iconColor: 'text-[#1A6B5C] dark:text-[#5EEAD4]',
      icon: <SlidersHorizontal className="w-5 h-5" />,
      onClick: () => onNavigateTab('lainnya', 'display_settings'),
    },
  ];

  const orderedQuickMenus = useMemo(() => {
    const byId = new Map(allQuickMenus.map((item) => [item.id, item]));
    return mainMenuPrefs.order
      .map((id) => byId.get(id))
      .filter((item): item is (typeof allQuickMenus)[number] => Boolean(item));
  }, [mainMenuPrefs.order, isPro, onNavigateTab, onOpenWalletBalances, onOpenUpgrade]);

  const visibleQuickMenus = useMemo(() => {
    const hiddenSet = new Set(mainMenuPrefs.hidden);
    const filtered = orderedQuickMenus.filter((item) => !hiddenSet.has(item.id));
    return filtered.length > 0 ? filtered : orderedQuickMenus;
  }, [orderedQuickMenus, mainMenuPrefs.hidden]);

  const toggleMenuVisibility = (id: string) => {
    const isHidden = mainMenuPrefs.hidden.includes(id);
    if (!isHidden && visibleQuickMenus.length <= 1) return;
    const nextHidden = isHidden
      ? mainMenuPrefs.hidden.filter((x) => x !== id)
      : [...mainMenuPrefs.hidden, id];
    persistMainMenuPrefs({ ...mainMenuPrefs, hidden: nextHidden });
  };

  const moveMenuOrder = (id: string, delta: -1 | 1) => {
    const idx = mainMenuPrefs.order.indexOf(id);
    if (idx < 0) return;
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= mainMenuPrefs.order.length) return;
    const nextOrder = [...mainMenuPrefs.order];
    const [removed] = nextOrder.splice(idx, 1);
    nextOrder.splice(targetIdx, 0, removed);
    persistMainMenuPrefs({ ...mainMenuPrefs, order: nextOrder });
  };

  const billAlert = useMemo(() => {
    const evals = bills.map((bill) => ({
      bill,
      ev: computeBillCycleStatus(bill, todayParts.year, todayParts.month, todayIso),
    }));
    const urgent = evals.filter((x) => x.ev.status === 'overdue' || x.ev.status === 'due_today');
    const unpaid = evals.filter((x) => !x.ev.isPaid);
    const totalUnpaid = unpaid.reduce((sum, x) => sum + x.ev.totalPayable, 0);
    return {
      periodKey: getPeriodKey(todayParts.year, todayParts.month),
      urgent,
      unpaid,
      totalUnpaid,
    };
  }, [bills, todayParts.year, todayParts.month, todayIso]);

  const topExpenseCategory = useMemo(() => {
    const expenses = periodReport.categoryBreakdown.filter((item) => item.type === 'expense');
    if (expenses.length === 0) return null;
    const sorted = [...expenses].sort((a, b) => b.total - a.total);
    return sorted[0];
  }, [periodReport.categoryBreakdown]);

  return (
    <div className="space-y-5">
      {/* Mobile-only Dashboard Greeting Header */}
      <div className="md:hidden space-y-0.5 px-0.5">
        <h1 className="text-[26px] font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
          Dashboard
        </h1>
        <p className="text-sm font-medium text-[#7A7468] dark:text-[#A39E93]">
          Halo, selamat {getTimeGreeting()} {displayName || 'Pengguna'} 👋
        </p>
      </div>

      {/* 1. HERO NERACA CENDANA CARD */}
      <section
        aria-label="Neraca CENDANA"
        className={`${heroGradientClasses} ${heroFontClass} rounded-[28px] p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-sm`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <p
              className={`text-[11px] font-semibold tracking-wider ${
                isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
              }`}
            >
              NERACA CENDANA · {formatShortDateID(todayIso).toUpperCase()}
            </p>
            {isFounderSuiteActive && vf && (
              <div
                data-testid="founder-neraca-tagline"
                className="flex items-center gap-1.5 pt-0.5"
              >
                {vf.emblemSymbolUrl && (
                  <img
                    src={vf.emblemSymbolUrl}
                    alt={vf.emblemTitle || 'CENDANA THE FOUNDER'}
                    data-testid="founder-neraca-emblem"
                    className="w-4 h-4 sm:w-[18px] sm:h-[18px] object-contain shrink-0 select-none"
                  />
                )}
                <p className="founder-tagline-typography text-[10px] leading-snug truncate">
                  {vf.tagline}
                </p>
              </div>
            )}
            <p
              className={`text-sm font-medium pt-0.5 ${
                isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white/90'
              }`}
            >
              Saldo &amp; Aset real-time
            </p>
            <h2 className="text-[28px] sm:text-[34px] font-extrabold tracking-tight font-num leading-tight whitespace-nowrap">
              {formatRupiah(netWorth.totalWalletBalance, masked)}
            </h2>
            <p
              className={`text-xs ${
                isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
              }`}
            >
              akumulasi dana aktif saat ini di {wallets.length} wallet
            </p>
            {(savingsGoals.length > 0 || (netWorth.allocatedSavings ?? 0) > 0) && (
              <div
                data-testid="neraca-allocated-breakdown"
                className={`mt-2.5 grid grid-cols-2 gap-2 rounded-2xl p-2.5 text-[11px] ${
                  isFounderSuiteActive ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <div className="min-w-0">
                  <p
                    className={`truncate ${
                      isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
                    }`}
                  >
                    Teralokasi NabungYuk!!
                  </p>
                  <p
                    className={`font-extrabold font-num tabular-nums truncate ${
                      isFounderSuiteActive ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8D59B]'
                    }`}
                  >
                    {formatRupiah(netWorth.allocatedSavings ?? 0, masked)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p
                    className={`truncate ${
                      isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
                    }`}
                  >
                    Dana Tersedia (Bebas)
                  </p>
                  <p
                    className={`font-extrabold font-num tabular-nums truncate ${
                      isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white'
                    }`}
                  >
                    {formatRupiah(
                      netWorth.freeWalletBalance ?? netWorth.totalWalletBalance,
                      masked
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleMasked}
            aria-label={masked ? 'Tampilkan nominal saldo' : 'Sembunyikan nominal saldo'}
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isFounderSuiteActive
                ? 'founder-icon-btn'
                : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            {masked ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>

        {/* Synchronized Period Switcher inside Neraca CENDANA */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl p-1.5 ${
            isFounderSuiteActive ? 'founder-period-bar' : 'bg-white/10'
          }`}
        >
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'monthly', label: 'Bulanan' },
                { id: 'yearly', label: 'Tahunan' },
                { id: 'all', label: 'Akumulasi' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeScope(tab.id)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer ${
                  periodScope === tab.id
                    ? isFounderSuiteActive
                      ? 'founder-period-tab-active'
                      : 'bg-white text-[#102A43] shadow-xs'
                    : isFounderSuiteActive
                      ? 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/60'
                      : 'text-white/80 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {periodScope !== 'all' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onChangeMonth(periodScope === 'yearly' ? -12 : -1)}
                aria-label="Periode sebelumnya"
                className={`h-7 w-7 rounded-xl flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                  isFounderSuiteActive
                    ? 'founder-icon-btn'
                    : 'bg-white/12 hover:bg-white/22 text-white'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className={`h-7 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  isFounderSuiteActive
                    ? 'founder-flat-data-box hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)]'
                    : 'bg-white/12 hover:bg-white/22 text-white'
                }`}
              >
                <span>{periodDisplayLabel}</span>
                <ChevronDown className="w-3 h-3 opacity-90" />
              </button>
              <button
                type="button"
                onClick={() => onChangeMonth(periodScope === 'yearly' ? 12 : 1)}
                aria-label="Periode berikutnya"
                className={`h-7 w-7 rounded-xl flex items-center justify-center cursor-pointer shrink-0 transition-colors ${
                  isFounderSuiteActive
                    ? 'founder-icon-btn'
                    : 'bg-white/12 hover:bg-white/22 text-white'
                }`}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <span
              className={`px-2.5 py-1 text-[11px] font-semibold ${
                isFounderSuiteActive ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8D59B]'
              }`}
            >
              Semua transaksi
            </span>
          )}
        </div>

        {/* Two inner financial metric boxes — flat surfaces in Founder Imperial Suite */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div
            className={`${
              isFounderSuiteActive ? 'founder-flat-data-box' : 'bg-white/10'
            } rounded-2xl p-3 sm:p-3.5 space-y-0.5 min-w-0`}
          >
            <p className={`text-xs font-semibold ${isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white'}`}>
              Pemasukan
            </p>
            <p className={`text-[11px] leading-snug break-words ${isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'}`}>
              {periodSubLabel}
            </p>
            <p
              data-testid="neraca-pemasukan-val"
              className={`text-[12px] min-[375px]:text-[13.5px] sm:text-base font-bold font-num tracking-tight leading-tight pt-1 break-words ${
                isFounderSuiteActive ? 'text-[#7BE09C]' : 'text-[#CBEAD0]'
              }`}
            >
              +{formatRupiah(periodReport.totalInflow, masked)}
            </p>
          </div>
          <div
            className={`${
              isFounderSuiteActive ? 'founder-flat-data-box' : 'bg-white/10'
            } rounded-2xl p-3 sm:p-3.5 space-y-0.5 min-w-0`}
          >
            <p className={`text-xs font-semibold ${isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white'}`}>
              Pengeluaran
            </p>
            <p className={`text-[11px] leading-snug break-words ${isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'}`}>
              {periodSubLabel}
            </p>
            <p
              data-testid="neraca-pengeluaran-val"
              className={`text-[12px] min-[375px]:text-[13.5px] sm:text-base font-bold font-num tracking-tight leading-tight pt-1 break-words ${
                isFounderSuiteActive ? 'text-[#F5ACA2]' : 'text-[#F4C7C3]'
              }`}
            >
              -{formatRupiah(periodReport.totalOutflow, masked)}
            </p>
          </div>
        </div>

        {/* Bottom row: Period net cashflow chip + Lihat laporan */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl ${
              isFounderSuiteActive ? 'founder-net-chip' : 'bg-white/12 text-white'
            } text-xs font-semibold font-num whitespace-nowrap shrink-0`}
          >
            <span>{periodReport.netCashflow >= 0 ? '▲' : '▼'}</span>
            <span>
              {formatCompactRupiah(Math.abs(periodReport.netCashflow), masked)}{' '}
              {periodScope === 'all'
                ? 'total'
                : periodScope === 'yearly'
                  ? `thn ${selectedYear}`
                  : 'bln ini'}
            </span>
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('laporan')}
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              isFounderSuiteActive ? 'founder-report-link' : 'text-white hover:text-[#E8D59B]'
            } transition-colors cursor-pointer whitespace-nowrap shrink-0`}
          >
            <span>Lihat laporan</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* 2. MENU UTAMA — White rounded card with Ubah customization & 4-column circular icon grid */}
      <section
        aria-label="Menu Utama"
        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-[26px] p-4 sm:p-5 space-y-4 shadow-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Menu Utama
          </h3>
          <button
            type="button"
            onClick={() => setMenuCustomizeOpen(true)}
            data-testid="edit-main-menu-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB] hover:bg-[#F4F1EA] dark:hover:bg-[#252823] transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Ubah</span>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-x-2 gap-y-4 sm:gap-4">
          {visibleQuickMenus.map((item) => {
            const isLockedPro = 'lockedPro' in item && Boolean(item.lockedPro);
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                data-testid={`overview-menu-${item.id}`}
                aria-label={isLockedPro ? `${item.label} (Khusus CENDANA Pro)` : undefined}
                className="group flex flex-col items-center gap-2 py-1 active:scale-95 transition-transform cursor-pointer"
              >
                <span
                  className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full founder-menu-icon-tile bg-[#F4F1EA] dark:bg-[#252823] group-hover:bg-[#EAE5D9] dark:group-hover:bg-[#30342E] ${item.iconColor} flex items-center justify-center transition-colors`}
                >
                  {item.icon}
                  {isLockedPro && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1.5 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#C8AD7F] text-white text-[8px] font-extrabold tracking-wide leading-none shadow-xs border border-white dark:border-[#1B1D1A]"
                    >
                      <Lock className="w-2 h-2 shrink-0" />
                      <span>PRO</span>
                    </span>
                  )}
                </span>
                <span className="text-[11px] sm:text-xs font-semibold text-[#3C382F] dark:text-[#D5D0C5] text-center leading-tight break-words">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Tips Penghematan Harian dari Soraya AI */}
      <div
        className={`${
          isFounderSuiteActive && vf
            ? 'founder-soraya-card'
            : 'bg-gradient-to-br from-[#102A43] via-[#102A43] to-[#102A43] text-white border border-[#C8AD7F]/40 shadow-md'
        } rounded-[26px] p-4 sm:p-5 flex items-start gap-4 relative overflow-hidden no-print`}
      >
        {!isFounderSuiteActive && (
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#C8AD7F]/10 rounded-full blur-2xl pointer-events-none" />
        )}
        <div
          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            isFounderSuiteActive
              ? 'founder-flat-data-box'
              : 'bg-white/12 border border-[#C8AD7F]/40 shadow-sm'
          }`}
        >
          <SorayaAvatar size="md" className="w-10 h-10 rounded-full" />
        </div>
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                isFounderSuiteActive
                  ? 'founder-flat-data-box text-[var(--founder-metallic-text)]'
                  : 'bg-[#C8AD7F]/20 text-[#E8C568] border border-[#C8AD7F]/30'
              }`}
            >
              <Sparkles
                className={`w-3 h-3 ${isFounderSuiteActive ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8C568]'}`}
              />
              Tips Penghematan Harian
            </span>
              <span
                className={`text-[10px] ${
                  isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/60'
                }`}
              >
                Soraya AI
              </span>
            </div>
            <p
              className={`text-xs sm:text-sm font-medium leading-relaxed ${
                isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white/95'
              }`}
            >
              {topExpenseCategory ? (
                <>
                  Wah, pengeluaran kategori{' '}
                  <strong className={isFounderSuiteActive ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8C568]'}>
                    {topExpenseCategory.categoryName}
                  </strong>{' '}
                  kamu bulan ini jadi yang tertinggi (<strong>{formatRupiah(topExpenseCategory.total, masked)}</strong>). Yuk, coba rem dikit atau alokasikan target harian biar tabunganmu makin aman!
                </>
              ) : (
                <>
                  Keuangan kamu bulan ini terpantau aman dan terkendali. Tetap pertahankan pencatatan rutin setiap hari ya!
                </>
              )}
            </p>
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab('anggaran')}
                className={`text-[11px] font-bold hover:underline cursor-pointer inline-flex items-center gap-1 ${
                  isFounderSuiteActive ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8C568]'
                }`}
              >
                <span>Atur Budget Kategori ›</span>
              </button>
              <span className={isFounderSuiteActive ? 'text-[var(--founder-border-hairline)]' : 'text-white/30'}>•</span>
              <button
                type="button"
                onClick={() => onNavigateTab('lainnya', 'ai_advisor')}
                className={`text-[11px] font-bold cursor-pointer transition-colors ${
                  isFounderSuiteActive
                    ? 'text-[var(--founder-ivory)] hover:text-[var(--founder-metallic-text)]'
                    : 'text-white/90 hover:text-white'
                }`}
              >
                Konsultasi Soraya AI
              </button>
            </div>
        </div>
      </div>

      {/* 4. RINGKASAN BULANAN / PERIODE Card */}
      <section
        aria-label="Ringkasan Periode"
        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-[28px] p-5 flex flex-col justify-between space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wider text-[#8C867A] dark:text-[#9A9589]">
              {periodHeading}
            </p>
            <h3 className="text-sm sm:text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5 leading-snug truncate whitespace-nowrap">
              {periodDisplayLabel}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Ganti Periode (bulan, tahun, atau akumulasi)"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] hover:bg-[#3A352C] dark:hover:bg-[#B28922] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Ganti Periode</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Box 1: Grafik Chart Sisa Budget & Budget Terpakai */}
          <div className="bg-[#F4F1EA] dark:bg-[#242722] rounded-2xl p-4 space-y-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs sm:text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                Grafik Budget
              </p>
              <span
                className={`text-[11px] font-bold font-num px-2.5 py-0.5 rounded-lg whitespace-nowrap shrink-0 ${
                  chartIsOverBudget
                    ? 'bg-[#FDECEB] text-[#9A3A31] dark:bg-[#3A201E] dark:text-[#F5B0A8]'
                    : 'bg-[#2E6A40]/12 text-[#2E6A40] dark:text-[#7BC48B]'
                }`}
              >
                {chartIsOverBudget ? 'Melebihi Budget' : `${chartRemainingPct}% Sisa`}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Circular Donut Chart */}
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0">
                <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="36"
                    fill="transparent"
                    stroke={isFounderSuiteActive && vf?.chartTrack ? vf.chartTrack : 'currentColor'}
                    strokeWidth="9"
                    className={isFounderSuiteActive ? undefined : 'text-[#E0DACE] dark:text-[#323630]'}
                  />
                  {chartTotalBudget > 0 ? (
                    <>
                      <circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="transparent"
                        stroke={isFounderSuiteActive ? (vf?.chartInflowColor || '#7BE09C') : '#2E6A40'}
                        strokeWidth="9"
                        strokeDasharray={`${chartRemainingArc} ${chartCircumference}`}
                        strokeDashoffset="0"
                        strokeLinecap="round"
                        className={isFounderSuiteActive ? 'transition-all duration-500' : 'dark:stroke-[#7BC48B] transition-all duration-500'}
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="36"
                        fill="transparent"
                        stroke={
                          chartIsOverBudget
                            ? isFounderSuiteActive
                              ? '#F5ACA2'
                              : '#9D6159'
                            : isFounderSuiteActive
                              ? vf?.metallicText || '#C8AD7F'
                              : '#C8AD7F'
                        }
                        strokeWidth="9"
                        strokeDasharray={`${chartUsedArc} ${chartCircumference}`}
                        strokeDashoffset={-chartRemainingArc}
                        strokeLinecap="round"
                        className="transition-all duration-500"
                      />
                    </>
                  ) : null}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span
                    className={`text-sm sm:text-base font-extrabold font-num leading-none ${
                      chartIsOverBudget
                        ? 'text-[#9D6159] dark:text-[#F09A90]'
                        : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                    }`}
                  >
                    {chartTotalBudget > 0 ? `${chartRemainingPct}%` : '0%'}
                  </span>
                  <span className="text-[10px] font-semibold text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                    {chartIsOverBudget ? 'Over' : 'Sisa'}
                  </span>
                </div>
              </div>

              {/* Legend & Full Unclipped Nominals */}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="space-y-1.5 text-xs font-num">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span className="inline-flex items-center gap-1.5 text-[#2E6A40] dark:text-[#7BC48B] font-semibold whitespace-nowrap">
                      <span className="w-2 h-2 rounded-full bg-[#2E6A40] dark:bg-[#7BC48B] shrink-0" />
                      <span>Sisa</span>
                    </span>
                    <span className="font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                      {formatRupiah(chartRemainingAmount, masked)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                        chartIsOverBudget
                          ? 'text-[#9D6159] dark:text-[#F09A90]'
                          : 'text-[#8C6D1F] dark:text-[#E2BC59]'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          chartIsOverBudget ? 'bg-[#9D6159]' : 'bg-[#C8AD7F]'
                        }`}
                      />
                      <span>Terpakai</span>
                    </span>
                    <span className="font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                      {formatRupiah(chartSpentAmount, masked)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab('anggaran')}
                  className="inline-flex items-center justify-center gap-1 w-full py-1.5 px-3 rounded-full border border-[#2E6A40]/30 dark:border-[#7BC48B]/30 bg-white dark:bg-[#181A17] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] hover:bg-[#EBF3EC] dark:hover:bg-[#1E2E21] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Rincian Budget</span>
                  <ChevronRight className="w-3.5 h-3.5 text-[#2E6A40] dark:text-[#7BC48B]" />
                </button>
              </div>
            </div>
          </div>

          {/* Box 2: Terpakai / Budget */}
          <div className="bg-[#F4F1EA] dark:bg-[#242722] rounded-2xl p-4 flex flex-col justify-between space-y-2.5 min-w-0">
            {periodScope === 'all' ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Total pengeluaran
                  </p>
                  <p className="text-lg sm:text-xl font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                    {formatCompactRupiah(periodReport.totalOutflow, masked)}
                  </p>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs text-[#6B665B] dark:text-[#A39E93] font-num">
                  <p className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    {formatRupiah(periodReport.totalOutflow, masked)}
                  </p>
                  <p>akumulasi seluruh bulan</p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-[#6B665B] dark:text-[#A39E93]">
                    Terpakai / Budget
                  </p>
                  <p className="text-xl font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB]">
                    {budgetUsedPercent}%
                  </p>
                </div>
                <div className="w-full h-2 bg-[#E3DDD1] dark:bg-[#32352F] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${budgetUsedPercent}%`,
                      backgroundColor: budgetUsedPercent > 85 ? '#9D6159' : '#C8AD7F',
                    }}
                  />
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 text-xs text-[#6B665B] dark:text-[#A39E93] font-num">
                  <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    {formatRupiah(periodReport.regularExpense, masked)}
                  </span>
                  <span>
                    dari {formatRupiah(activePeriodBudget, masked)}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1 text-xs">
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#EBF3EC] dark:bg-[#1C2C1F] flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1">
            <span className="text-[#2E6A40] dark:text-[#7BC48B] font-semibold">Uang Masuk</span>
            <span className="font-bold font-num text-[#2E6A40] dark:text-[#7BC48B] whitespace-nowrap">
              {formatCompactRupiah(periodReport.totalInflow, masked)}
            </span>
          </div>
          <div className="px-3.5 py-2.5 rounded-2xl bg-[#F6E9E7] dark:bg-[#2E1E1D] flex flex-col min-[380px]:flex-row min-[380px]:items-center justify-between gap-1">
            <span className="text-[#8B4F47] dark:text-[#F09A90] font-semibold">Uang Keluar</span>
            <span className="font-bold font-num text-[#8B4F47] dark:text-[#F09A90] whitespace-nowrap">
              {formatCompactRupiah(periodReport.totalOutflow, masked)}
            </span>
          </div>
        </div>
      </section>

      {/* 5. PEMANTAUAN BUDGET — Customizable Categories + Independent Month/Year Picker */}
      <section aria-label="Pemantauan Budget" className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h3 className="text-xs font-bold tracking-wider text-[#6B665B] dark:text-[#A39E93]">
              PEMANTAUAN BUDGET · {monitorPeriodLabel.toUpperCase()}
            </h3>
            <p className="text-xs text-[#8C867A] dark:text-[#8E897E] mt-0.5">
              {validPinnedIds.length > 0
                ? `Menampilkan ${validPinnedIds.length} kategori pilihan Anda`
                : 'Menampilkan 3 pos Budget pengeluaran utama'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMonitorPickerOpen(true)}
              aria-label={`Pilih Periode Pemantauan Budget (${monitorPeriodLabel})`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F4F1EA] dark:bg-[#232622] hover:bg-[#EAE5D9] dark:hover:bg-[#2E322C] border border-[#E6E0D3] dark:border-[#323630] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5 text-[#8C6D1F] dark:text-[#E2BC59]" />
              <span>{monitorPeriodLabel}</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              aria-label="Atur Panel Pemantauan Budget"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                validPinnedIds.length > 0
                  ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white'
                  : 'bg-[#F4F1EA] dark:bg-[#232622] hover:bg-[#EAE5D9] dark:hover:bg-[#2E322C] border border-[#E6E0D3] dark:border-[#323630] text-[#1F1D18] dark:text-[#F3F1EB]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Atur Panel</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('anggaran')}
              className="text-xs font-semibold text-[#8C6D1F] dark:text-[#E2BC59] hover:text-[#5E420E] dark:hover:text-[#F0CE70] flex items-center gap-0.5 cursor-pointer whitespace-nowrap ml-auto sm:ml-0"
            >
              <span>Kelola</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {displayedBudgets.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada pos Budget ditampilkan
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#A39E93]">
              Klik &ldquo;Atur Panel&rdquo; untuk memilih kategori Budget yang ingin dipantau di beranda.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {displayedBudgets.map((item) => {
              const warning = item.isOverBudget || item.percentUsed > 85;
              const surfaceClass = item.isOverBudget
                ? 'bg-[#F6E9E7] dark:bg-[#2B1D1C] border-[#E8CEC9] dark:border-[#4A2E2B]'
                : warning
                  ? 'bg-[#FAF3DF] dark:bg-[#292316] border-[#EAD9A4] dark:border-[#473B21]'
                  : 'bg-white dark:bg-[#1B1D1A] border-[#EAE6DC] dark:border-[#2E312C]';

              return (
                <div
                  key={item.category.id}
                  className={`${surfaceClass} border rounded-3xl p-4 flex flex-col justify-between space-y-3`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={`text-xs font-bold ${
                          item.isOverBudget
                            ? 'text-[#8B4F47] dark:text-[#F09A90]'
                            : warning
                              ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
                              : 'text-[#2E6A40] dark:text-[#7BC48B]'
                        }`}
                      >
                        {item.isOverBudget
                          ? 'Melebihi Budget'
                          : warning
                            ? 'Mendekati batas'
                            : 'Terkendali'}
                      </p>
                      <h4 className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5 leading-snug break-words">
                        {item.category.name}
                      </h4>
                    </div>
                    <span className="text-xs font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] shrink-0">
                      {item.percentUsed}%
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 rounded-full bg-[#ECE7DC] dark:bg-[#2E312C] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${item.percentUsed}%`,
                          backgroundColor: warning ? '#9D6159' : '#52835B',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs font-num">
                      <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                        {formatRupiah(item.spent, masked)}
                      </span>
                      <span className="text-[#7A7468] dark:text-[#A39E93] whitespace-nowrap">
                        / {formatRupiah(item.budget, masked)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Compact NabungYuk!! Allocated Savings Spotlight (Zero AI) */}
      {savingsGoals.length > 0 && (
        <section
          aria-label="Ringkasan NabungYuk!!"
          className="bg-[var(--kb-surface)] border border-[var(--kb-border)] rounded-[28px] p-4 sm:p-5 space-y-3"
        >
          {(() => {
            const totalTarget = savingsGoals.reduce(
              (sum, g) => sum + Math.max(0, Number(g.targetAmount) || 0),
              0
            );
            const totalSaved = savingsGoals.reduce(
              (sum, g) => sum + Math.max(0, Number(g.currentAmount) || 0),
              0
            );
            const overallPct =
              totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
            const goalProgs = savingsGoals.map((g) => ({
              goal: g,
              prog: computeSavingsGoalProgress(g, todayIso),
            }));
            const completedCount = goalProgs.filter((x) => x.prog.isCompleted).length;
            const overdueCount = goalProgs.filter((x) => x.prog.isOverdue).length;
            const topSpotlight = [...goalProgs]
              .sort((a, b) => Number(a.prog.isCompleted) - Number(b.prog.isCompleted) || b.prog.percent - a.prog.percent)
              .slice(0, 2);

            return (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-[#01365D]/10 dark:bg-[#DCAD6C]/15 text-[#01365D] dark:text-[#DCAD6C] flex items-center justify-center shrink-0">
                      <PiggyBank className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[var(--kb-text)] truncate">
                        NabungYuk!! · Alokasi Virtual
                      </h3>
                      <p className="text-[11px] text-[var(--kb-muted)] font-num tabular-nums truncate">
                        {completedCount}/{savingsGoals.length} tercapai ·{' '}
                        {formatRupiah(totalSaved, masked)} ({overallPct}%)
                        {overdueCount > 0 ? ` · ${overdueCount} terlewat` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('nabung')}
                    className="min-h-[38px] px-2.5 rounded-xl text-xs font-bold text-[#8C6D1F] dark:text-[#DCAD6C] hover:bg-[#F4F1EA] dark:hover:bg-[#252823] inline-flex items-center gap-0.5 cursor-pointer shrink-0"
                  >
                    <span>Kelola</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {topSpotlight.map(({ goal, prog }) => (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => onNavigateTab('nabung')}
                      className="text-left rounded-2xl bg-[var(--kb-bg)] hover:bg-[#EFECE4] dark:hover:bg-[#272A25] border border-[var(--kb-border)] p-3 space-y-1.5 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--kb-text)] truncate">
                          {goal.title}
                        </span>
                        <span
                          className={`text-[11px] font-extrabold font-num tabular-nums shrink-0 ${
                            prog.isCompleted
                              ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                              : prog.isOverdue
                                ? 'text-[#C94A38] dark:text-[#F09A90]'
                                : 'text-[#8C6D1F] dark:text-[#DCAD6C]'
                          }`}
                        >
                          {prog.percent}%
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#E6E0D4] dark:bg-[#31352F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${prog.percent}%`,
                            backgroundColor: prog.isCompleted
                              ? '#2E6A40'
                              : prog.isOverdue
                                ? '#C94A38'
                                : '#01365D',
                          }}
                        />
                      </div>
                      <p className="text-[11px] font-num tabular-nums text-[var(--kb-muted)] truncate">
                        {formatRupiah(goal.currentAmount, masked)} /{' '}
                        {formatRupiah(goal.targetAmount, masked)}
                      </p>
                    </button>
                  ))}
                </div>
              </>
            );
          })()}
        </section>
      )}

      {/* Compact Clickable Pengingat Tagihan Banner (when unpaid/overdue bills exist) */}
      {billAlert.unpaid.length > 0 && (
        <button
          type="button"
          onClick={() => onNavigateTab('lainnya', 'bills')}
          data-testid="overview-bills-alert"
          className={`w-full text-left rounded-2xl p-3.5 sm:p-4 border flex items-center justify-between gap-3 transition-all active:scale-[0.99] cursor-pointer ${
            billAlert.urgent.length > 0
              ? 'bg-[#FFF6E5] dark:bg-[#2B2012] border-[#E7B75F] dark:border-[#8C5E1F]'
              : 'bg-[#FAF7EE] dark:bg-[#222018] border-[#E6D9B5] dark:border-[#493E22]'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <span
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                billAlert.urgent.length > 0
                  ? 'bg-[#D9821E] text-white'
                  : 'bg-[#C8AD7F] text-white'
              }`}
            >
              {billAlert.urgent.length > 0 ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <BellRing className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-sm font-extrabold text-[#8A500A] dark:text-[#F3C15F] leading-snug">
                {billAlert.urgent.length > 0
                  ? `Perhatian: ${billAlert.urgent.length} Tagihan Perlu Segera Dibayar (${billAlert.periodKey})`
                  : `${billAlert.unpaid.length} Tagihan Bulanan Menunggu Dibayar (${billAlert.periodKey})`}
              </p>
              <p className="text-[11px] sm:text-xs text-[#7D4F12] dark:text-[#E5BD72] leading-relaxed break-words">
                {(billAlert.urgent.length > 0 ? billAlert.urgent : billAlert.unpaid)
                  .map((x) => x.bill.title)
                  .join(' · ')}{' '}
                — <strong className="font-num">{formatRupiah(billAlert.totalUnpaid, masked)}</strong>
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[#8A500A] dark:text-[#F3C15F] shrink-0" />
        </button>
      )}

      {/* Native-Style Period Picker Modal (Neraca & Ringkasan Periode) */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="period-picker-title"
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[440px] rounded-t-3xl sm:rounded-3xl p-5 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="period-picker-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  Pilih Periode Ringkasan
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Berlaku untuk Neraca CENDANA &amp; Ringkasan Pengeluaran
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Tutup pemilih periode"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 bg-[#F4F1EA] dark:bg-[#20231F] p-1.5 rounded-2xl">
              {(
                [
                  { id: 'monthly', label: 'Bulanan' },
                  { id: 'yearly', label: 'Tahunan' },
                  { id: 'all', label: 'Akumulasi' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onChangeScope(mode.id)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    periodScope === mode.id
                      ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white shadow-xs'
                      : 'text-[#6B665B] dark:text-[#9A9589]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            {periodScope === 'all' ? (
              <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#EAE6DC] dark:border-[#32352F] p-4 text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed">
                Mode <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">Akumulasi Real-Time</strong>{' '}
                menampilkan total keseluruhan pemasukan dan pengeluaran dari seluruh bulan yang
                pernah dicatat, berdampingan dengan saldo wallet aktual Anda saat ini.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    TAHUN
                  </p>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-scroll-x pb-1">
                    {yearOptions.map((y) => (
                      <button
                        key={y}
                        type="button"
                        onClick={() => onSelectYearMonth(y, selectedMonth)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold font-num shrink-0 transition-colors cursor-pointer ${
                          selectedYear === y
                            ? 'bg-[#102A43] text-white'
                            : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#B5B0A4]'
                        }`}
                      >
                        {y}
                      </button>
                    ))}
                  </div>
                </div>

                {periodScope === 'monthly' && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                      BULAN
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {MONTHS_PICKER_ID.map((label, idx) => {
                        const active = selectedMonth === idx;
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => {
                              onSelectYearMonth(selectedYear, idx);
                              setPickerOpen(false);
                            }}
                            className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                              active
                                ? 'bg-[#C8AD7F] text-white font-bold shadow-xs'
                                : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#1F1D18] dark:text-[#E6E2D8] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onChangeScope('monthly');
                  onSelectYearMonth(todayParts.year, todayParts.month);
                  setPickerOpen(false);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Independent Period Picker Modal for PEMANTAUAN ANGGARAN */}
      {monitorPickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="monitor-period-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMonitorPickerOpen(false);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[440px] rounded-t-3xl sm:rounded-3xl p-5 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="monitor-period-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  Periode Pemantauan Budget
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Bebas pilih bulan atau tahun Budget yang ingin dipantau di dashboard
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMonitorPickerOpen(false)}
                aria-label="Tutup pemilih periode pemantauan"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-[#F4F1EA] dark:bg-[#20231F] p-1.5 rounded-2xl">
              {(
                [
                  { id: 'monthly', label: 'Bulanan' },
                  { id: 'yearly', label: 'Tahunan' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setMonitorScope(mode.id)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    monitorScope === mode.id
                      ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white shadow-xs'
                      : 'text-[#6B665B] dark:text-[#9A9589]'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                  TAHUN
                </p>
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-scroll-x pb-1">
                  {yearOptions.map((y) => (
                    <button
                      key={y}
                      type="button"
                      onClick={() => setMonitorYear(y)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold font-num shrink-0 transition-colors cursor-pointer ${
                        monitorYear === y
                          ? 'bg-[#102A43] text-white'
                          : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#B5B0A4]'
                      }`}
                    >
                      {y}
                    </button>
                  ))}
                </div>
              </div>

              {monitorScope === 'monthly' && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    BULAN
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {MONTHS_PICKER_ID.map((label, idx) => {
                      const active = monitorMonth === idx;
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => {
                            setMonitorMonth(idx);
                            setMonitorPickerOpen(false);
                          }}
                          className={`py-2.5 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#C8AD7F] text-white font-bold shadow-xs'
                              : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#1F1D18] dark:text-[#E6E2D8] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setMonitorScope('monthly');
                  setMonitorYear(todayParts.year);
                  setMonitorMonth(todayParts.month);
                  setMonitorPickerOpen(false);
                }}
                className="px-3.5 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
              >
                Bulan Ini
              </button>
              <button
                type="button"
                onClick={() => setMonitorPickerOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customize Visible Categories Modal for PEMANTAUAN ANGGARAN */}
      {customizeOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customize-budgets-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCustomizeOpen(false);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[460px] max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#EFECE4] dark:border-[#282B27]">
              <div>
                <h2
                  id="customize-budgets-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  Atur Panel Pemantauan Budget
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Pilih kategori mana saja yang ingin ditampilkan di beranda
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                aria-label="Tutup pengatur panel Budget"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 flex items-center gap-2 border-b border-[#F3EFE6] dark:border-[#242723]">
              <button
                type="button"
                onClick={() => persistPinnedBudgetIds([])}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  validPinnedIds.length === 0
                    ? 'bg-[#102A43] text-white'
                    : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#C8C3B8]'
                }`}
              >
                Otomatis (Top 3)
              </button>
              <button
                type="button"
                onClick={() =>
                  persistPinnedBudgetIds(orderedExpenseCategories.map((c) => c.id))
                }
                className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  validPinnedIds.length === orderedExpenseCategories.length &&
                  orderedExpenseCategories.length > 0
                    ? 'bg-[#C8AD7F] text-white'
                    : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#C8C3B8]'
                }`}
              >
                Pilih Semua ({orderedExpenseCategories.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
              {orderedExpenseCategories.map((cat) => {
                const checked = validPinnedIds.includes(cat.id);
                const stat = monitorBudgetProgress.find((b) => b.category.id === cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => togglePinnedCategory(cat.id)}
                    aria-pressed={checked}
                    className={`w-full text-left px-4 py-3 rounded-2xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      checked
                        ? 'bg-[#EBF3EC] dark:bg-[#1C2C1F] border-[#52835B] dark:border-[#3E6B47]'
                        : 'bg-[#FAF8F4] dark:bg-[#21241F] border-[#EAE6DC] dark:border-[#2F332D]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                        {cat.name}
                      </p>
                      <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] font-num">
                        Terpakai {formatRupiah(stat?.spent ?? 0, masked)} /{' '}
                        {formatRupiah(stat?.budget ?? cat.monthlyBudget, masked)}
                      </p>
                    </div>
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                        checked
                          ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-transparent text-white'
                          : 'bg-white dark:bg-[#171917] border-[#D4CCB8] dark:border-[#3E423C]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="px-5 py-4 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-between gap-2">
              <span className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                {validPinnedIds.length === 0
                  ? 'Mode Otomatis (Top 3)'
                  : `${validPinnedIds.length} kategori dipilih`}
              </span>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Customize Main Menu Shortcuts Modal */}
      {menuCustomizeOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customize-main-menu-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMenuCustomizeOpen(false);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[440px] max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-[#EFECE4] dark:border-[#282B27]">
              <div>
                <h2
                  id="customize-main-menu-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  Ubah Menu Utama
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Atur urutan dan pintasan fitur yang tampil di dashboard
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMenuCustomizeOpen(false)}
                aria-label="Tutup pengaturan menu utama"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2">
              {orderedQuickMenus.map((item, idx) => {
                const isVisible = !mainMenuPrefs.hidden.includes(item.id);
                const disableHide = isVisible && visibleQuickMenus.length <= 1;
                return (
                  <div
                    key={item.id}
                    className={`px-3.5 py-2.5 rounded-2xl border flex items-center justify-between gap-2.5 transition-colors ${
                      isVisible
                        ? 'bg-[#FAF8F4] dark:bg-[#21241F] border-[#EAE6DC] dark:border-[#2F332D]'
                        : 'bg-[#F4F1EA]/50 dark:bg-[#191B18] border-[#EFECE4] dark:border-[#262924] opacity-65'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-full bg-[#F4F1EA] dark:bg-[#2A2D28] ${item.iconColor} flex items-center justify-center shrink-0`}
                      >
                        {item.icon}
                      </span>
                      <span className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                        {item.label}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveMenuOrder(item.id, -1)}
                        aria-label={`Geser ${item.label} ke atas`}
                        className="w-8 h-8 rounded-xl bg-white dark:bg-[#282B26] border border-[#E6E0D3] dark:border-[#363A34] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedQuickMenus.length - 1}
                        onClick={() => moveMenuOrder(item.id, 1)}
                        aria-label={`Geser ${item.label} ke bawah`}
                        className="w-8 h-8 rounded-xl bg-white dark:bg-[#282B26] border border-[#E6E0D3] dark:border-[#363A34] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={disableHide}
                        onClick={() => toggleMenuVisibility(item.id)}
                        aria-pressed={isVisible}
                        aria-label={`${isVisible ? 'Sembunyikan' : 'Tampilkan'} ${item.label}`}
                        className={`w-8 h-8 rounded-xl flex items-center justify-center border transition-colors cursor-pointer disabled:opacity-40 ${
                          isVisible
                            ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-transparent text-white'
                            : 'bg-white dark:bg-[#171917] border-[#D4CCB8] dark:border-[#3E423C] text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-4 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  persistMainMenuPrefs({ order: DEFAULT_MAIN_MENU_IDS, hidden: [] })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={() => setMenuCustomizeOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      <CalendarModal
        isOpen={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        transactions={transactions}
        bills={bills}
        wallets={wallets}
        savingsGoals={savingsGoals}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        todayIso={todayIso}
        masked={masked}
        onChangeMonth={onChangeMonth}
      />
    </div>
  );
};

