import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileDown,
  Info,
  Layers,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type {
  Category,
  CategoryReportItem,
  MoreSubView,
  NetWorthSummary,
  PaywallFeatureKey,
  SavingsGoal,
  TabId,
  Transaction,
  Wallet,
} from '../types/kasbon';
import {
  computeMonthlyReport,
  filterTransactionsForReportCategory,
  formatCompactRupiah,
  formatMonthYearID,
  formatPaymentChannelLabel,
  formatRupiah,
  formatShortDateID,
  formatWalletLabel,
  getTransactionDetailNote,
  getTransactionHeaderLabel,
} from '../utils/finance';
import {
  exportFinancialReportPdf,
  resolveScopedFinancialPdfData,
  type FinancialPdfScope,
} from '../utils/pdfExport';
import {
  requestAiFinancialAnalysis,
  type AiFinancialAnalysisResponse,
} from '../services/billingApi';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { ProFeatureBadge } from './PlanBadge';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

interface ReportsTabProps {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  savingsGoals?: SavingsGoal[];
  netWorth: NetWorthSummary;
  selectedYear: number;
  selectedMonth: number;
  masked: boolean;
  isPro?: boolean;
  isSuperuser?: boolean;
  isDemoMode?: boolean;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  onToggleMasked: () => void;
  onChangeMonth: (delta: number) => void;
  onNavigateTab: (tab: TabId, moreSub?: MoreSubView) => void;
  onSelectTransaction?: (tx: Transaction) => void;
}

type ReportSubTab = 'arus_kas' | 'kekayaan' | 'rincian';

export const ReportsTab: React.FC<ReportsTabProps> = ({
  transactions,
  wallets,
  categories,
  savingsGoals = [],
  netWorth,
  selectedYear,
  selectedMonth,
  masked,
  isPro = false,
  isSuperuser = false,
  isDemoMode = false,
  onOpenUpgrade,
  onToggleMasked,
  onChangeMonth,
  onNavigateTab,
  onSelectTransaction,
}) => {
  const vf = useFounderVisualFoundation(Boolean(isSuperuser));
  const [selectedWalletIds, setSelectedWalletIds] = useState<string[]>([]);
  const [periodMode, setPeriodMode] = useState<'monthly' | 'yearly'>('monthly');
  const [subTab, setSubTab] = useState<ReportSubTab>('arus_kas');
  const [showInfo, setShowInfo] = useState(false);
  const [selectedCategoryDetail, setSelectedCategoryDetail] = useState<CategoryReportItem | null>(
    null
  );
  const [aiResult, setAiResult] = useState<AiFinancialAnalysisResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfScope, setPdfScope] = useState<FinancialPdfScope>('current_month');

  const walletLabelMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, formatWalletLabel(w.name)])),
    [wallets]
  );

  const detailTransactions = useMemo(() => {
    if (!selectedCategoryDetail) return [];
    return filterTransactionsForReportCategory(
      transactions,
      selectedCategoryDetail.categoryName,
      selectedCategoryDetail.type,
      selectedYear,
      selectedMonth,
      selectedWalletIds,
      periodMode,
      savingsGoals
    );
  }, [
    selectedCategoryDetail,
    transactions,
    selectedYear,
    selectedMonth,
    selectedWalletIds,
    periodMode,
    savingsGoals,
  ]);

  const report = useMemo(
    () =>
      computeMonthlyReport(
        transactions,
        categories,
        selectedYear,
        selectedMonth,
        selectedWalletIds,
        periodMode,
        savingsGoals
      ),
    [
      transactions,
      categories,
      selectedYear,
      selectedMonth,
      selectedWalletIds,
      periodMode,
      savingsGoals,
    ]
  );

  const chartData = useMemo(() => {
    return report.sixMonthTrend.map((p) => ({
      name: `${p.label} ${p.year}`,
      shortLabel: p.label,
      'Uang Masuk': p.inflow,
      'Uang Keluar': p.outflow,
    }));
  }, [report.sixMonthTrend]);

  const totalMonthlyBudget = useMemo(
    () =>
      categories
        .filter((c) => c.type === 'expense')
        .reduce((sum, c) => sum + (c.monthlyBudget || 0), 0),
    [categories]
  );

  const toggleWallet = (id: string) => {
    setSelectedWalletIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const liveNow = useMemo(() => new Date(), [pdfModalOpen]);
  const isViewingDifferentPeriod =
    periodMode === 'yearly' ||
    selectedYear !== liveNow.getFullYear() ||
    selectedMonth !== liveNow.getMonth();

  const pdfCurrentMonthPreview = useMemo(
    () =>
      resolveScopedFinancialPdfData({
        categories,
        savingsGoals,
        transactions,
        selectedWalletIds,
        periodMode,
        selectedYear,
        selectedMonth,
        scope: 'current_month',
        referenceDate: liveNow,
      }),
    [
      categories,
      savingsGoals,
      transactions,
      selectedWalletIds,
      periodMode,
      selectedYear,
      selectedMonth,
      liveNow,
    ]
  );

  const pdfAllTimePreview = useMemo(
    () =>
      resolveScopedFinancialPdfData({
        categories,
        savingsGoals,
        transactions,
        selectedWalletIds,
        periodMode,
        selectedYear,
        selectedMonth,
        scope: 'all_time',
        referenceDate: liveNow,
      }),
    [
      categories,
      savingsGoals,
      transactions,
      selectedWalletIds,
      periodMode,
      selectedYear,
      selectedMonth,
      liveNow,
    ]
  );

  const pdfSelectedPeriodPreview = useMemo(
    () =>
      resolveScopedFinancialPdfData({
        report,
        categories,
        savingsGoals,
        transactions,
        selectedWalletIds,
        periodMode,
        selectedYear,
        selectedMonth,
        scope: 'selected_period',
        referenceDate: liveNow,
      }),
    [
      report,
      categories,
      savingsGoals,
      transactions,
      selectedWalletIds,
      periodMode,
      selectedYear,
      selectedMonth,
      liveNow,
    ]
  );

  const handleDownloadPdf = () => {
    if (!isPro) {
      onOpenUpgrade?.('pdf_export');
      return;
    }
    setPdfScope('current_month');
    setPdfModalOpen(true);
  };

  const handleConfirmExportPdf = () => {
    exportFinancialReportPdf({
      report: pdfScope === 'selected_period' ? report : undefined,
      categories,
      savingsGoals,
      transactions,
      wallets,
      selectedWalletIds,
      periodMode,
      selectedYear,
      selectedMonth,
      scope: pdfScope,
      masked,
      referenceDate: new Date(),
    });
    setPdfModalOpen(false);
  };

  const handleRunAiAnalysis = async () => {
    if (!isPro) {
      onOpenUpgrade?.('ai_analysis');
      return;
    }
    if (isDemoMode) {
      setAiError('Masuk dengan akun Google atau Email untuk menjalankan Analisis Keuangan AI.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const catBudgetMap = new Map(categories.map((c) => [c.name.toLowerCase(), c.monthlyBudget || 0]));
      const topExpenseCategories = report.categoryBreakdown
        .filter((item) => item.type === 'expense')
        .slice(0, 6)
        .map((item) => ({
          name: item.categoryName,
          total: item.total,
          budget: catBudgetMap.get(item.categoryName.toLowerCase()) ?? 0,
        }));

      const res = await requestAiFinancialAnalysis({
        periodLabel:
          periodMode === 'yearly'
            ? `Tahun ${selectedYear}`
            : formatMonthYearID(selectedYear, selectedMonth),
        totalInflow: report.totalInflow,
        totalOutflow: report.totalOutflow,
        netCashflow: report.netCashflow,
        totalNetWorth: netWorth.totalWalletBalance,
        topExpenseCategories,
        trendSummary: report.sixMonthTrend.map((t) => ({
          label: `${t.label} ${t.year}`,
          inflow: t.inflow,
          outflow: t.outflow,
        })),
      });
      setAiResult(res);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Gagal memuat analisis keuangan AI saat ini.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  const maxTrendVal = Math.max(
    1,
    ...report.sixMonthTrend.map((p) => Math.max(p.inflow, p.outflow))
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={() => onNavigateTab('beranda')}
        topBarClassName="no-print"
        topRightActions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMasked}
              aria-label={masked ? 'Tampilkan angka laporan' : 'Sembunyikan angka laporan'}
              className="h-9 w-9 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#102A43] text-[#081B2C] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shadow-xs active:scale-95 shrink-0"
            >
              {masked ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              aria-label="Cetak laporan PDF"
              title={isPro ? 'Cetak Laporan PDF' : 'Cetak Laporan PDF (Fitur CENDANA Pro)'}
              data-testid="reports-pdf-btn"
              className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#102A43] text-[#081B2C] dark:text-[#F3F1EB] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" />
              <span>Cetak PDF</span>
              {!isPro && <ProFeatureBadge locked label="PRO" />}
            </button>
          </div>
        }
        eyebrow="ANALISIS & ARUS KAS"
        title="Laporan Keuangan"
        subtitle={
          periodMode === 'yearly'
            ? `Ringkasan periode Tahun ${selectedYear}`
            : `Ringkasan periode ${formatMonthYearID(selectedYear, selectedMonth)}`
        }
        badgeText={report.netCashflow >= 0 ? 'Surplus' : 'Defisit'}
        badgeTone={report.netCashflow >= 0 ? 'positive' : 'negative'}
        stats={[
          {
            label: 'Arus Kas Bersih',
            value: `${report.netCashflow >= 0 ? '+' : ''}${formatRupiah(
              report.netCashflow,
              masked
            )}`,
            valueTone: report.netCashflow >= 0 ? 'positive' : 'negative',
          },
          {
            label: 'Uang Masuk',
            value: formatRupiah(report.totalInflow, masked),
          },
          {
            label: 'Uang Keluar',
            value: formatRupiah(report.totalOutflow, masked),
            valueTone: 'gold',
          },
        ]}
      />

      {/* WALLET row */}
      <div className="space-y-1.5 no-print">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[10px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
            WALLET
          </span>
          <button
            type="button"
            onClick={() => onNavigateTab('lainnya', 'wallets')}
            className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59] hover:text-[#5E420E] dark:hover:text-[#F0CE70] cursor-pointer"
          >
            Kelola wallet ›
          </button>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-scroll-x snap-x snap-proximity scroll-px-1 bg-[#F4F1EA] dark:bg-[#1E201D] border border-[#EAE6DC] dark:border-[#2C2F2B] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSelectedWalletIds([])}
            className={`h-8 px-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 snap-start cursor-pointer inline-flex items-center justify-center ${
              selectedWalletIds.length === 0
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] border border-[#E5E0D5] dark:border-[#3A3E38] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                : 'border border-transparent text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
            }`}
          >
            Semua Wallet
          </button>
          {wallets.map((w) => {
            const active = selectedWalletIds.includes(w.id);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => toggleWallet(w.id)}
                className={`h-8 px-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-all whitespace-nowrap shrink-0 snap-start cursor-pointer inline-flex items-center justify-center ${
                  active
                    ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] border border-[#E5E0D5] dark:border-[#3A3E38] shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'border border-transparent text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
                }`}
              >
                {formatWalletLabel(w.name)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Mode & Month Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 no-print">
        <div className="sm:col-span-4 grid grid-cols-2 gap-1.5 bg-[#F4F1EA] dark:bg-[#1E201D] p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => setPeriodMode('monthly')}
            className={`min-h-[40px] py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              periodMode === 'monthly'
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589]'
            }`}
          >
            Bulanan
          </button>
          <button
            type="button"
            onClick={() => setPeriodMode('yearly')}
            className={`min-h-[40px] py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              periodMode === 'yearly'
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589]'
            }`}
          >
            Tahunan
          </button>
        </div>

        <div className="sm:col-span-8 bg-[#F4F1EA] dark:bg-[#1E201D] rounded-2xl px-2 py-1.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onChangeMonth(periodMode === 'yearly' ? -12 : -1)}
            aria-label="Periode sebelumnya"
            className="w-10 h-10 rounded-xl hover:bg-white dark:hover:bg-[#2B2E29] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
            {periodMode === 'yearly'
              ? `Tahun ${selectedYear}`
              : formatMonthYearID(selectedYear, selectedMonth)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(periodMode === 'yearly' ? 12 : 1)}
            aria-label="Periode berikutnya"
            className="w-10 h-10 rounded-xl hover:bg-white dark:hover:bg-[#2B2E29] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3-Way Segmented Tabs: Arus Kas | Kekayaan | Rincian */}
      <div
        role="tablist"
        aria-label="Jenis laporan"
        className="grid grid-cols-3 gap-1.5 bg-[#F4F1EA] dark:bg-[#1E201D] p-1.5 rounded-2xl no-print"
      >
        {(
          [
            { id: 'arus_kas', label: 'Arus Kas' },
            { id: 'kekayaan', label: 'Dana Aset' },
            { id: 'rincian', label: 'Rincian' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[42px] py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: ARUS KAS */}
      {subTab === 'arus_kas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Main Cashflow Card */}
          <div className="lg:col-span-7 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Laporan Arus Kas ·{' '}
                  {periodMode === 'yearly'
                    ? selectedYear
                    : formatMonthYearID(selectedYear, selectedMonth)}
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                  Uang yang lewat wallet periode ini, nilai riil pemasukan &amp; pengeluaran
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInfo((p) => !p)}
                aria-label="Info perhitungan arus kas"
                className="w-8 h-8 rounded-full border border-[#D4CCB8] dark:border-[#3A3D37] text-[#6B665B] dark:text-[#A8A397] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>

            {showInfo && (
              <div className="p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#EAE6DC] dark:border-[#32352F] text-xs text-[#5E594F] dark:text-[#B8B3A6] leading-relaxed">
                Arus Kas mencatat uang riil yang masuk dan keluar dari wallet Anda: pemasukan rutin,
                pengeluaran per kategori, dan biaya admin transfer antar bank/wallet.
              </div>
            )}

            {/* UANG MASUK */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                UANG MASUK
              </p>
              <div className="bg-[#FAF8F2] dark:bg-[#232620] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB] min-w-0 leading-snug">
                    Total pemasukan (dari kategori)
                  </span>
                  <span
                    data-testid="report-regular-income"
                    className="font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap shrink-0 text-right"
                  >
                    {formatRupiah(report.regularIncome, masked)}
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pt-1 text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                <span className="min-w-0">Jumlah uang masuk</span>
                <span className="font-num text-[#2E6A40] dark:text-[#7BC48B] whitespace-nowrap shrink-0 text-right">
                  {formatRupiah(report.totalInflow, masked)}
                </span>
              </div>
            </div>

            <div className="h-px bg-[#F0ECE3] dark:bg-[#2B2E29]" />

            {/* UANG KELUAR */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                UANG KELUAR
              </p>
              <div className="bg-[#FAF5F4] dark:bg-[#261E1D] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB] min-w-0 leading-snug">
                    Total pengeluaran (dari kategori)
                  </span>
                  <span
                    data-testid="report-regular-expense"
                    className="font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap shrink-0 text-right"
                  >
                    {formatRupiah(report.regularExpense, masked)}
                  </span>
                </div>
                {report.adminFees > 0 && (
                  <div className="flex items-center justify-between gap-3 text-xs text-[#6B665B] dark:text-[#A8A397]">
                    <span className="min-w-0">Biaya admin transfer/tagihan</span>
                    <span className="font-semibold font-num text-[#8B4F47] dark:text-[#F09A90] whitespace-nowrap shrink-0 text-right">
                      -{formatRupiah(report.adminFees, masked)}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pt-1 text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                <span className="min-w-0">Jumlah uang keluar</span>
                <span className="font-num text-[#8B4F47] dark:text-[#F09A90] whitespace-nowrap shrink-0 text-right">
                  {formatRupiah(report.totalOutflow, masked)}
                </span>
              </div>
            </div>

            {/* SELISIH ARUS KAS */}
            <div
              className={`rounded-2xl p-4 flex items-center justify-between gap-3 ${
                report.netCashflow >= 0
                  ? 'bg-[#EBF3EC] dark:bg-[#1C2C1F] text-[#102A43] dark:text-[#8CD49B]'
                  : 'bg-[#F6E9E7] dark:bg-[#2E1E1D] text-[#8B4F47] dark:text-[#F09A90]'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider leading-snug">
                  Selisih Arus Kas Bersih
                </p>
                <p className="text-[11px] opacity-80 mt-0.5">
                  {report.netCashflow >= 0
                    ? 'Surplus kas periode ini'
                    : 'Defisit kas — uang keluar melebihi uang masuk'}
                </p>
              </div>
              <p
                data-testid="report-net-cashflow"
                className="text-[15px] sm:text-lg font-extrabold font-num whitespace-nowrap shrink-0 text-right"
              >
                {report.netCashflow >= 0 ? '+' : ''}
                {formatRupiah(report.netCashflow, masked)}
              </p>
            </div>
          </div>

          {/* 6-Month Cashflow Bar Chart (Pro Multi-Month Analytics) */}
          <div className="lg:col-span-5 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Tren Arus Kas 6 Bulan
                  </h3>
                  {!isPro && <ProFeatureBadge locked label="PRO" />}
                </div>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                  Perbandingan uang masuk vs uang keluar berkala
                </p>
              </div>
            </div>

            {isPro ? (
              <>
                <div className="flex items-center gap-4 text-xs font-semibold">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      vf ? 'text-[#7BE09C]' : 'text-[#2E6A40] dark:text-[#7BC48B]'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-sm ${
                        vf ? '' : 'bg-[#102A43] dark:bg-[#52835B]'
                      }`}
                      style={vf ? { backgroundColor: vf.chartInflowColor || '#6EE7B7' } : undefined}
                    />
                    Uang Masuk
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#8B4F47] dark:text-[#E2BC59]'
                    }`}
                  >
                    <span
                      className={`w-3 h-3 rounded-sm ${vf ? '' : 'bg-[#C8AD7F]'}`}
                      style={
                        vf ? { backgroundColor: vf.chartOutflowColor || vf.metallicText } : undefined
                      }
                    />
                    Uang Keluar
                  </span>
                </div>

                <div className="h-60 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid
                        stroke={vf ? vf.borderSoft : undefined}
                        strokeDasharray="3 3"
                        opacity={vf ? 0.5 : 0.15}
                        vertical={false}
                      />
                      <XAxis
                        dataKey="shortLabel"
                        tickLine={false}
                        axisLine={false}
                        tick={{
                          fill: vf ? vf.ivoryMuted || '#E8EDF5' : '#7A7468',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: vf ? vf.ivoryMuted || '#E8EDF5' : '#7A7468', fontSize: 10 }}
                        tickFormatter={(val) => formatCompactRupiah(val, masked)}
                      />
                      <Tooltip
                        cursor={{ fill: vf ? vf.chartTrack || 'rgba(220, 173, 108, 0.12)' : 'rgba(196, 154, 43, 0.08)' }}
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div
                                className={
                                  vf
                                    ? 'p-3 rounded-2xl border text-xs space-y-1.5 min-w-[170px]'
                                    : 'bg-[#1C1A17] dark:bg-[#252823] text-white p-3 rounded-2xl shadow-2xl border border-[#D4AF37]/40 text-xs space-y-1.5 min-w-[170px]'
                                }
                                style={
                                  vf
                                    ? {
                                        backgroundColor: vf.modalSurface,
                                        borderColor: vf.borderHairline,
                                        color: vf.ivory,
                                      }
                                    : undefined
                                }
                              >
                                <p
                                  className={
                                    vf
                                      ? 'font-bold border-b pb-1'
                                      : 'font-bold text-[#E8C568] border-b border-white/10 pb-1'
                                  }
                                  style={
                                    vf
                                      ? { color: vf.metallicText, borderColor: vf.borderSoft }
                                      : undefined
                                  }
                                >
                                  {label}
                                </p>
                                <div className="flex items-center justify-between gap-3">
                                  <span
                                    className="font-medium"
                                    style={vf ? { color: vf.chartInflowColor } : undefined}
                                  >
                                    <span className={vf ? '' : 'text-emerald-400'}>Uang Masuk:</span>
                                  </span>
                                  <span className="font-bold font-num">
                                    {formatRupiah(Number(payload[0]?.value || 0), masked)}
                                  </span>
                                </div>
                                <div className="flex items-center justify-between gap-3">
                                  <span
                                    className="font-medium"
                                    style={vf ? { color: vf.chartOutflowColor } : undefined}
                                  >
                                    <span className={vf ? '' : 'text-amber-300'}>Uang Keluar:</span>
                                  </span>
                                  <span className="font-bold font-num">
                                    {formatRupiah(Number(payload[1]?.value || 0), masked)}
                                  </span>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar
                        dataKey="Uang Masuk"
                        fill={vf ? vf.chartInflowColor || '#6EE7B7' : '#102A43'}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={26}
                      />
                      <Bar
                        dataKey="Uang Keluar"
                        fill={vf ? vf.chartOutflowColor || vf.metallicText || '#C8AD7F' : '#C8AD7F'}
                        radius={[6, 6, 0, 0]}
                        maxBarSize={26}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Compact monthly table */}
                <div className="border-t border-[#F0ECE3] dark:border-[#2B2E29] pt-3 space-y-2 text-xs">
                  {report.sixMonthTrend.slice(-3).reverse().map((p) => (
                    <div key={`${p.year}-${p.month}-row`} className="flex items-center justify-between">
                      <span className="font-semibold text-[#5E594F] dark:text-[#B8B3A6]">
                        {p.label} {p.year}
                      </span>
                      <div className="flex items-center gap-3 font-num">
                        <span className="text-[#2E6A40] dark:text-[#7BC48B]">
                          +{formatCompactRupiah(p.inflow, masked)}
                        </span>
                        <span className="text-[#8B4F47] dark:text-[#F09A90]">
                          -{formatCompactRupiah(p.outflow, masked)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="h-32 flex items-end justify-between gap-2 px-2 opacity-25 pointer-events-none select-none">
                  {[52, 74, 48, 86, 65, 92].map((h, i) => (
                    <div key={i} className="flex-1 flex items-end justify-center gap-1 h-full">
                      <div
                        className="w-3 rounded-t-md bg-[#102A43]"
                        style={{
                          height: `${h}%`,
                          ...(vf ? { backgroundColor: vf.chartInflowColor } : {}),
                        }}
                      />
                      <div
                        className="w-3 rounded-t-md bg-[#C8AD7F]"
                        style={{
                          height: `${Math.max(25, h - 22)}%`,
                          ...(vf ? { backgroundColor: vf.chartOutflowColor } : {}),
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="rounded-2xl bg-[#FAF6EB] dark:bg-[#232016] border border-[#E7DAB7] dark:border-[#493D1E] p-4 space-y-2.5 text-center">
                  <div className="w-9 h-9 rounded-xl bg-[#FAF2DC] dark:bg-[#332A14] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center mx-auto">
                    <Lock className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Analitik Tren 6 Bulan Khusus Pro
                  </p>
                  <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                    Paket Starter menampilkan ringkasan bulan berjalan. Upgrade ke CENDANA Pro untuk
                    grafik perbandingan multi-bulan.
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenUpgrade?.('multi_month_chart')}
                    className="w-full py-2 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Buka Grafik Multi-Bulan</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* AI Financial Analysis Card (KasBon Pro) */}
          <div className="lg:col-span-12 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#C8AD7F]" />
                  <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Analisis Keuangan Cerdas AI
                  </h3>
                  {!isPro && <ProFeatureBadge locked label="PRO" />}
                </div>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Evaluasi kesehatan arus kas dan rekomendasi penghematan otomatis dari data periode ini
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleRunAiAnalysis()}
                disabled={aiLoading}
                data-testid="reports-ai-analysis-btn"
                className="px-4 py-2.5 rounded-2xl bg-[#0F172A] dark:bg-[#C8AD7F] hover:opacity-90 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60 whitespace-nowrap"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {aiLoading
                    ? 'Menganalisis...'
                    : aiResult
                      ? 'Perbarui Analisis AI'
                      : 'Analisis Keuangan dengan AI'}
                </span>
              </button>
            </div>

            {aiError && (
              <p className="text-xs font-medium text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] rounded-2xl px-4 py-3">
                {aiError}
              </p>
            )}

            {aiResult && (
              <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#EAE4D6] dark:border-[#31352D] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-[#E3F3E8] dark:bg-[#1E3624] text-[#1D6B36] dark:text-[#86EFAC]">
                    Status: {aiResult.healthLabel}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed">
                  {aiResult.summary}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {aiResult.highlights.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#102A43] dark:text-[#7BC48B]">
                        Temuan Utama
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#4A463E] dark:text-[#C5C0B5] list-disc pl-4">
                        {aiResult.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {aiResult.recommendations.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8C6D1F] dark:text-[#E2BC59]">
                        Rekomendasi Langkah
                      </p>
                      <ul className="space-y-1.5 text-xs text-[#4A463E] dark:text-[#C5C0B5] list-disc pl-4">
                        {aiResult.recommendations.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: KEKAYAAN */}
      {subTab === 'kekayaan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div
            className={
              vf
                ? `${vf.heroCardClasses} rounded-3xl p-5 sm:p-6 space-y-5`
                : 'bg-[#1A2F23] dark:bg-[#19281F] border border-transparent dark:border-[#2C4736] text-white rounded-3xl p-5 sm:p-6 space-y-5'
            }
          >
            <div>
              <p
                className={`text-[11px] font-extrabold uppercase tracking-wider ${
                  vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8D59B]'
                }`}
              >
                SALDO &amp; ASET
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold font-num mt-1">
                {formatRupiah(netWorth.totalWalletBalance, masked)}
              </p>
              <p
                className={`text-xs mt-1 ${
                  vf ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
                }`}
              >
                Akumulasi seluruh dana aktif yang tersimpan di wallet Anda
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <span className="min-w-0 leading-snug">Total Wallet</span>
                <span className="font-bold font-num whitespace-nowrap shrink-0 text-right">
                  {wallets.length} wallet
                </span>
              </div>
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <span className="min-w-0 leading-snug">Surplus / Defisit Periode Ini</span>
                <span
                  data-testid="kekayaan-surplus-val"
                  className={`font-bold font-num whitespace-nowrap shrink-0 text-right ${
                    report.netCashflow >= 0
                      ? vf
                        ? 'text-[#7BE09C]'
                        : 'text-[#CBEAD0]'
                      : vf
                        ? 'text-[#F5ACA2]'
                        : 'text-[#F4C7C3]'
                  }`}
                >
                  {report.netCashflow >= 0 ? '+' : ''}
                  {formatRupiah(report.netCashflow, masked)}
                </span>
              </div>
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <span className="min-w-0 leading-snug">Dana Teralokasi (NabungYuk!!)</span>
                <span
                  data-testid="kekayaan-allocated-savings-val"
                  className={`font-bold font-num whitespace-nowrap shrink-0 text-right ${
                    vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8D59B]'
                  }`}
                >
                  {formatRupiah(netWorth.allocatedSavings ?? 0, masked)}
                </span>
              </div>
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <span className="min-w-0 leading-snug">Saldo Bebas Kas</span>
                <span
                  data-testid="kekayaan-free-cash-val"
                  className="font-bold font-num whitespace-nowrap shrink-0 text-right"
                >
                  {formatRupiah(
                    netWorth.freeWalletBalance ?? netWorth.totalWalletBalance,
                    masked
                  )}
                </span>
              </div>
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 ${
                  vf ? 'founder-flat-data-box' : 'bg-white/10'
                }`}
              >
                <span className="min-w-0 leading-snug">Total Budget Bulanan</span>
                <span
                  data-testid="kekayaan-budget-val"
                  className={`font-bold font-num whitespace-nowrap shrink-0 text-right ${
                    vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#E8D59B]'
                  }`}
                >
                  {formatRupiah(totalMonthlyBudget, masked)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Komposisi Saldo per Wallet
            </h3>
            <div className="space-y-3">
              {wallets.map((w) => {
                const share =
                  netWorth.totalWalletBalance > 0
                    ? Math.max(0, Math.round((w.balance / netWorth.totalWalletBalance) * 100))
                    : 0;
                return (
                  <div key={w.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words min-w-0">
                        {formatWalletLabel(w.name)}
                      </span>
                      <span className="font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap shrink-0 text-right">
                        {formatRupiah(w.balance, masked)}{' '}
                        <span className="text-xs font-normal text-[#7A7468] dark:text-[#9A9589]">
                          ({share}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#F4F1EA] dark:bg-[#2B2E29] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#C8AD7F]"
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {savingsGoals.length > 0 && (
              <div className="pt-4 border-t border-[#EFECE4] dark:border-[#2C2F2B] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    Alokasi Virtual NabungYuk!!
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('nabung')}
                    className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59] hover:underline cursor-pointer"
                  >
                    Buka NabungYuk!! ›
                  </button>
                </div>
                <div className="space-y-2">
                  {savingsGoals.map((g) => {
                    const pct =
                      g.targetAmount > 0
                        ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                        : 0;
                    return (
                      <div key={g.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                            {g.title}
                          </span>
                          <span className="font-bold font-num tabular-nums text-[#2E6A40] dark:text-[#7BC48B] shrink-0">
                            {formatRupiah(g.currentAmount, masked)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#F4F1EA] dark:bg-[#2B2E29] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#2E6A40] dark:bg-[#7BC48B]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: RINCIAN KATEGORI (Interactive Drill-Down) */}
      {subTab === 'rincian' && (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 pb-16 sm:pb-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Rincian per Kategori
              </h2>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                Periode{' '}
                {periodMode === 'yearly'
                  ? selectedYear
                  : formatMonthYearID(selectedYear, selectedMonth)}{' '}
                · Ketuk kategori untuk lihat daftar transaksi
              </p>
            </div>
          </div>

          {report.categoryBreakdown.length === 0 ? (
            <p className="text-sm text-[#7A7468] dark:text-[#9A9589] py-6 text-center">
              Belum ada data transaksi pada periode ini.
            </p>
          ) : (
            <div className="space-y-3">
              {report.categoryBreakdown.map((item) => (
                <button
                  key={`${item.type}-${item.categoryName}`}
                  type="button"
                  onClick={() => setSelectedCategoryDetail(item)}
                  className="w-full text-left bg-[#FAF8F4] dark:bg-[#232622] hover:bg-[#F3EFE6] dark:hover:bg-[#2B2F2A] border border-transparent hover:border-[#DED7C6] dark:hover:border-[#3D423B] active:scale-[0.99] rounded-2xl p-4 space-y-2 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                        {item.categoryName}
                      </p>
                      <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                        {item.type === 'income' ? 'Uang Masuk' : 'Uang Keluar'} · {item.count}{' '}
                        transaksi
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm font-extrabold font-num whitespace-nowrap ${
                            item.type === 'income'
                              ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                              : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                          }`}
                        >
                          {item.type === 'income' ? '+' : '-'}
                          {formatRupiah(item.total, masked)}
                        </p>
                        <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589] font-num">
                          {item.percentOfTotal}% porsi
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#9A9488] group-hover:text-[#1F1D18] dark:group-hover:text-[#F3F1EB] transition-colors shrink-0" />
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[#EAE6DC] dark:bg-[#31352F] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, item.percentOfTotal)}%`,
                        backgroundColor: item.type === 'income' ? '#52835B' : '#9D6159',
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORY TRANSACTION DETAIL DRILL-DOWN MODAL */}
      {selectedCategoryDetail && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="category-detail-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCategoryDetail(null);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[520px] max-h-[85vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-4 border-b border-[#EFECE4] dark:border-[#282B27]">
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-wider text-[#8C6D1F] dark:text-[#E2BC59]">
                  {selectedCategoryDetail.type === 'income' ? 'UANG MASUK' : 'UANG KELUAR'} ·{' '}
                  {periodMode === 'yearly'
                    ? `TAHUN ${selectedYear}`
                    : formatMonthYearID(selectedYear, selectedMonth).toUpperCase()}
                </p>
                <h2
                  id="category-detail-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5 leading-snug break-words"
                >
                  {selectedCategoryDetail.categoryName}
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5 font-num">
                  Total{' '}
                  <strong
                    className={
                      selectedCategoryDetail.type === 'income'
                        ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                        : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                    }
                  >
                    {selectedCategoryDetail.type === 'income' ? '+' : '-'}
                    {formatRupiah(selectedCategoryDetail.total, masked)}
                  </strong>{' '}
                  · {detailTransactions.length} transaksi ({selectedCategoryDetail.percentOfTotal}%
                  porsi)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCategoryDetail(null)}
                aria-label="Tutup rincian kategori"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Transaction List */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-2.5">
              {detailTransactions.length === 0 ? (
                <p className="text-xs text-center text-[#7A7468] dark:text-[#9A9589] py-6">
                  Tidak ada transaksi ditemukan pada kategori ini.
                </p>
              ) : (
                detailTransactions.map((tx) => {
                  const inflow = tx.type === 'income';
                  const walletName = walletLabelMap.get(tx.walletId) || 'Wallet';
                  const channelLabel = formatPaymentChannelLabel(tx.needOrWant);
                  const headerLabel = getTransactionHeaderLabel(tx);
                  const detailNote = getTransactionDetailNote(tx);
                  return (
                    <button
                      key={tx.id}
                      type="button"
                      onClick={() => {
                        if (onSelectTransaction) {
                          setSelectedCategoryDetail(null);
                          onSelectTransaction(tx);
                        }
                      }}
                      className="w-full text-left bg-[#FAF8F4] dark:bg-[#222521] hover:bg-[#F2EDE2] dark:hover:bg-[#2A2E28] border border-[#EFECE4] dark:border-[#2E322C] rounded-2xl p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                          {headerLabel}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                          <span className="font-semibold font-num">
                            {formatShortDateID(tx.date)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{walletName}</span>
                          {channelLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#102A43] dark:text-[#E2BC59]">
                                {channelLabel}
                              </span>
                            </>
                          )}
                          {tx.place && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{tx.place}</span>
                            </>
                          )}
                          {tx.personName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{tx.personName}</span>
                            </>
                          )}
                        </div>
                        {detailNote && (
                          <p className="text-[11px] text-[#6B665B] dark:text-[#B5B0A4] leading-relaxed break-words">
                            {detailNote}
                          </p>
                        )}
                      </div>

                      <div className="text-right shrink-0 space-y-0.5">
                        <p
                          className={`text-sm font-extrabold font-num whitespace-nowrap ${
                            inflow
                              ? 'text-[#2E6A40] dark:text-[#7BC48B]'
                              : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                          }`}
                        >
                          {inflow ? '+' : '-'}
                          {formatRupiah(tx.amount, masked)}
                        </p>
                        {tx.adminFee > 0 && (
                          <p className="text-[10px] font-semibold font-num text-[#9D6159] dark:text-[#F09A90] whitespace-nowrap">
                            +Fee {formatRupiah(tx.adminFee, masked)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                {onSelectTransaction
                  ? 'Ketuk transaksi untuk melihat atau mengubah detail'
                  : 'Detail transaksi kategori'}
              </span>
              <button
                type="button"
                onClick={() => setSelectedCategoryDetail(null)}
                className="px-4 py-2 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pilihan Cakupan Cetak PDF (Bulan Berjalan Real-Time vs Keseluruhan Pengeluaran) */}
      {pdfModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Pilih Cakupan Cetak Laporan PDF"
          data-testid="reports-pdf-scope-modal"
          onClick={() => setPdfModalOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#1B1D1A] rounded-t-3xl sm:rounded-3xl border border-[#EAE6DC] dark:border-[#2E312C] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#EFECE4] dark:border-[#282B27] flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#102A43] dark:text-[#7BC48B]">
                  Ekspor Laporan Resmi PDF
                </p>
                <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] mt-0.5">
                  Pilih Cakupan Data Laporan
                </h3>
                <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                  Filter Wallet:{' '}
                  <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB]">
                    {selectedWalletIds.length === 0
                      ? 'Semua Wallet & E-Wallet'
                      : selectedWalletIds.map((id) => walletLabelMap.get(id) ?? id).join(', ')}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                aria-label="Tutup dialog cetak PDF"
                className="w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#252823] text-[#5C574D] dark:text-[#B5B0A4] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-2.5">
              {/* Option 1: Bulan Berjalan (Real-Time Saat Ini) */}
              <button
                type="button"
                onClick={() => setPdfScope('current_month')}
                data-testid="pdf-scope-current-month"
                className={`w-full text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                  pdfScope === 'current_month'
                    ? 'bg-[#EEF6F0] dark:bg-[#1A2D20] border-[#102A43] dark:border-[#4A8A5B] ring-1 ring-[#102A43]/20'
                    : 'bg-[#FAF9F5] dark:bg-[#222520] border-[#EAE6DC] dark:border-[#323630] hover:border-[#D5CFC2]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      pdfScope === 'current_month'
                        ? 'bg-[#102A43] text-white'
                        : 'bg-white dark:bg-[#2B2E29] text-[#102A43] dark:text-[#7BC48B] border border-[#E6E1D6] dark:border-[#383C36]'
                    }`}
                  >
                    <Calendar className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                        Bulan Berjalan (Real-Time Saat Ini)
                      </span>
                      {pdfScope === 'current_month' && (
                        <CheckCircle2 className="w-4 h-4 text-[#102A43] dark:text-[#7BC48B] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B665B] dark:text-[#A8A396] leading-relaxed">
                      Cetak laporan presisi untuk{' '}
                      <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">
                        {formatMonthYearID(liveNow.getFullYear(), liveNow.getMonth())}
                      </strong>{' '}
                      secara real-time hingga detik ini.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 text-[11px] font-semibold">
                      <span className="text-[#102A43] dark:text-[#7BC48B]">
                        {pdfCurrentMonthPreview.filteredTransactions.length} transaksi
                      </span>
                      <span className="text-[#9A3A31] dark:text-[#F09A90] font-num">
                        Keluar: {formatRupiah(pdfCurrentMonthPreview.report.totalOutflow, masked)}
                      </span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Option 2: Keseluruhan Pengeluaran & Arus Kas */}
              <button
                type="button"
                onClick={() => setPdfScope('all_time')}
                data-testid="pdf-scope-all-time"
                className={`w-full text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                  pdfScope === 'all_time'
                    ? 'bg-[#EEF6F0] dark:bg-[#1A2D20] border-[#102A43] dark:border-[#4A8A5B] ring-1 ring-[#102A43]/20'
                    : 'bg-[#FAF9F5] dark:bg-[#222520] border-[#EAE6DC] dark:border-[#323630] hover:border-[#D5CFC2]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      pdfScope === 'all_time'
                        ? 'bg-[#102A43] text-white'
                        : 'bg-white dark:bg-[#2B2E29] text-[#8C6D1F] dark:text-[#E2BC59] border border-[#E6E1D6] dark:border-[#383C36]'
                    }`}
                  >
                    <Layers className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                        Keseluruhan Pengeluaran & Arus Kas
                      </span>
                      {pdfScope === 'all_time' && (
                        <CheckCircle2 className="w-4 h-4 text-[#102A43] dark:text-[#7BC48B] shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#6B665B] dark:text-[#A8A396] leading-relaxed">
                      Rekap lengkap seluruh riwayat transaksi, pengeluaran per kategori, dan saldo wallet dari awal hingga sekarang.
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-0.5 text-[11px] font-semibold">
                      <span className="text-[#102A43] dark:text-[#7BC48B]">
                        {pdfAllTimePreview.filteredTransactions.length} total transaksi
                      </span>
                      <span className="text-[#9A3A31] dark:text-[#F09A90] font-num">
                        Total Keluar: {formatRupiah(pdfAllTimePreview.report.totalOutflow, masked)}
                      </span>
                    </div>
                  </div>
                </div>
              </button>

              {/* Option 3 (only if user is viewing a non-current month or yearly view) */}
              {isViewingDifferentPeriod && (
                <button
                  type="button"
                  onClick={() => setPdfScope('selected_period')}
                  data-testid="pdf-scope-selected-period"
                  className={`w-full text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                    pdfScope === 'selected_period'
                      ? 'bg-[#EEF6F0] dark:bg-[#1A2D20] border-[#102A43] dark:border-[#4A8A5B] ring-1 ring-[#102A43]/20'
                      : 'bg-[#FAF9F5] dark:bg-[#222520] border-[#EAE6DC] dark:border-[#323630] hover:border-[#D5CFC2]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                        Sesuai Periode Tampilan ({pdfSelectedPeriodPreview.periodLabel})
                      </p>
                      <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                        {pdfSelectedPeriodPreview.filteredTransactions.length} transaksi · Keluar{' '}
                        <span className="font-num font-semibold">
                          {formatRupiah(pdfSelectedPeriodPreview.report.totalOutflow, masked)}
                        </span>
                      </p>
                    </div>
                    {pdfScope === 'selected_period' && (
                      <CheckCircle2 className="w-4 h-4 text-[#102A43] dark:text-[#7BC48B] shrink-0" />
                    )}
                  </div>
                </button>
              )}
            </div>

            <div className="px-4 py-3.5 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-end gap-2 bg-[#FAF9F5] dark:bg-[#181A17]">
              <button
                type="button"
                onClick={() => setPdfModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#252823] border border-[#E6E1D6] dark:border-[#323630] text-xs font-bold text-[#5C574D] dark:text-[#C5C0B4] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmExportPdf}
                data-testid="reports-pdf-confirm-btn"
                className="px-4 py-2.5 rounded-xl bg-[#102A43] hover:bg-[#15523A] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span>Unduh Laporan PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
