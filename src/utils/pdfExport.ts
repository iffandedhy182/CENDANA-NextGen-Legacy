import { jsPDF } from 'jspdf';
import type { Category, MonthlyReportSummary, SavingsGoal, Transaction, Wallet } from '../types/kasbon';
import {
  computeMonthlyReport,
  computeNetWorth,
  computeSavingsGoalProgress,
  formatMonthYearID,
  formatPaymentChannelLabel,
  formatRupiah,
  formatShortDateID,
  formatWalletLabel,
  getSavingsAdjustmentDirection,
  getTodayIsoDate,
  getWalletCategoryGroup,
  getWalletGroupLabel,
} from './finance';
import { APP_INFO } from '../config/appInfo';

function formatWalletTypePdfLabel(wallet: Wallet): string {
  const combined = `${wallet.bankType || ''} ${wallet.name || ''}`.toLowerCase();
  if (
    combined.includes('kartu kredit') ||
    combined.includes('cc ') ||
    combined.includes('paylater') ||
    combined.includes('kredivo') ||
    combined.includes('akulaku') ||
    combined.includes('indodana')
  ) {
    return 'CC & Paylater';
  }
  return getWalletGroupLabel(getWalletCategoryGroup(wallet));
}

export type FinancialPdfScope = 'current_month' | 'all_time' | 'selected_period';

export interface ExportReportPdfOptions {
  report?: MonthlyReportSummary;
  categories?: Category[];
  savingsGoals?: SavingsGoal[];
  transactions: Transaction[];
  wallets: Wallet[];
  selectedWalletIds: string[];
  periodMode: 'monthly' | 'yearly';
  selectedYear: number;
  selectedMonth: number;
  scope?: FinancialPdfScope;
  masked?: boolean;
  referenceDate?: Date;
}

export interface ScopedFinancialPdfData {
  scope: FinancialPdfScope;
  scopeBadge: string;
  periodLabel: string;
  fileName: string;
  report: MonthlyReportSummary;
  filteredTransactions: Transaction[];
}

function sanitizePdfText(text: string): string {
  return String(text ?? '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[•·]/g, '|')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapMeasuredText(
  doc: jsPDF,
  text: string,
  maxWidthMm: number,
  fontSize: number,
  fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic' = 'normal'
): string[] {
  doc.setFont('helvetica', fontStyle);
  doc.setFontSize(fontSize);
  const safeWidth = Math.max(8, maxWidthMm);
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return [];
  return doc.splitTextToSize(cleaned, safeWidth) as string[];
}

function matchesWalletIds(tx: Transaction, selectedWalletIds: string[]): boolean {
  if (selectedWalletIds.length === 0) return true;
  if (selectedWalletIds.includes(tx.walletId)) return true;
  if (tx.toWalletId && selectedWalletIds.includes(tx.toWalletId)) return true;
  return false;
}

export function resolveScopedFinancialPdfData({
  report,
  categories = [],
  savingsGoals = [],
  transactions,
  selectedWalletIds,
  periodMode,
  selectedYear,
  selectedMonth,
  scope = 'selected_period',
  referenceDate = new Date(),
}: Omit<ExportReportPdfOptions, 'wallets' | 'masked'>): ScopedFinancialPdfData {
  const nowYear = referenceDate.getFullYear();
  const nowMonth = referenceDate.getMonth();
  const nowDay = String(referenceDate.getDate()).padStart(2, '0');
  const nowMonthPad = String(nowMonth + 1).padStart(2, '0');

  if (scope === 'current_month') {
    const filteredTransactions = transactions
      .filter((tx) => {
        if (!matchesWalletIds(tx, selectedWalletIds)) return false;
        const parts = tx.date.split('-').map(Number);
        return parts[0] === nowYear && parts[1] - 1 === nowMonth;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''));

    const scopedReport = computeMonthlyReport(
      transactions,
      categories,
      nowYear,
      nowMonth,
      selectedWalletIds,
      'monthly',
      savingsGoals
    );

    return {
      scope,
      scopeBadge: 'BULAN BERJALAN (REAL-TIME)',
      periodLabel: `${formatMonthYearID(nowYear, nowMonth)} (Real-Time Saat Ini)`,
      fileName: `CENDANA-Laporan-Bulan-Berjalan-${nowYear}-${nowMonthPad}.pdf`,
      report: scopedReport,
      filteredTransactions,
    };
  }

  if (scope === 'all_time') {
    const filteredTransactions = transactions
      .filter((tx) => matchesWalletIds(tx, selectedWalletIds))
      .sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''));

    const scopedReport = computeMonthlyReport(
      transactions,
      categories,
      nowYear,
      nowMonth,
      selectedWalletIds,
      'all',
      savingsGoals
    );

    const oldestDate =
      filteredTransactions.length > 0
        ? filteredTransactions[filteredTransactions.length - 1].date
        : '';
    const newestDate = filteredTransactions.length > 0 ? filteredTransactions[0].date : '';
    const rangeSuffix =
      oldestDate && newestDate
        ? oldestDate === newestDate
          ? ` (${formatShortDateID(oldestDate)})`
          : ` (${formatShortDateID(oldestDate)} - ${formatShortDateID(newestDate)})`
        : '';

    return {
      scope,
      scopeBadge: 'KESELURUHAN PENGELUARAN & ARUS KAS',
      periodLabel: `Semua Periode Tercatat${rangeSuffix}`,
      fileName: `CENDANA-Laporan-Keseluruhan-${nowYear}-${nowMonthPad}-${nowDay}.pdf`,
      report: scopedReport,
      filteredTransactions,
    };
  }

  const filteredTransactions = transactions
    .filter((tx) => {
      if (!matchesWalletIds(tx, selectedWalletIds)) return false;
      if (periodMode === 'yearly') return tx.date.startsWith(`${selectedYear}-`);
      const parts = tx.date.split('-').map(Number);
      return parts[0] === selectedYear && parts[1] - 1 === selectedMonth;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || ''));

  const scopedReport =
    report ??
    computeMonthlyReport(
      transactions,
      categories,
      selectedYear,
      selectedMonth,
      selectedWalletIds,
      periodMode,
      savingsGoals
    );

  const periodLabel =
    periodMode === 'yearly'
      ? `Tahun ${selectedYear}`
      : formatMonthYearID(selectedYear, selectedMonth);

  const fileSuffix =
    periodMode === 'yearly'
      ? `${selectedYear}`
      : `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;

  return {
    scope: 'selected_period',
    scopeBadge: periodMode === 'yearly' ? 'LAPORAN TAHUNAN' : 'LAPORAN BULANAN',
    periodLabel,
    fileName: `CENDANA-Laporan-${fileSuffix}.pdf`,
    report: scopedReport,
    filteredTransactions,
  };
}

export function buildFinancialReportPdfDoc(options: ExportReportPdfOptions): {
  doc: jsPDF;
  fileName: string;
  scoped: ScopedFinancialPdfData;
} {
  const {
    wallets,
    selectedWalletIds,
    savingsGoals = [],
    masked = false,
    referenceDate = new Date(),
  } = options;
  const scoped = resolveScopedFinancialPdfData(options);
  const { report, filteredTransactions, periodLabel, scopeBadge, fileName } = scoped;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 14;
  const contentW = pageW - marginX * 2; // 182mm
  const footerSafeY = pageH - 17;
  let y = 16;

  const walletMap = new Map(wallets.map((w) => [w.id, formatWalletLabel(w.name)]));
  const walletFilterLabel =
    selectedWalletIds.length === 0
      ? 'Semua Wallet & E-Wallet'
      : selectedWalletIds.map((id) => walletMap.get(id) ?? id).join(', ');

  const printedAtLabel = sanitizePdfText(
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(referenceDate)
  );

  const drawContinuationHeader = () => {
    doc.setFillColor(248, 246, 240);
    doc.rect(0, 0, pageW, 11.5, 'F');
    doc.setDrawColor(228, 222, 208);
    doc.setLineWidth(0.3);
    doc.line(0, 11.5, pageW, 11.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(12, 63, 44);
    doc.text('CENDANA - LAPORAN KEUANGAN', marginX, 7.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(115, 110, 98);
    doc.text(sanitizePdfText(periodLabel), pageW - marginX, 7.5, { align: 'right' });

    y = 18;
  };

  const ensureSpace = (neededMm: number, onNewPage?: () => void) => {
    if (y + neededMm > footerSafeY) {
      doc.addPage();
      drawContinuationHeader();
      if (onNewPage) onNewPage();
    }
  };

  const drawSectionHeading = (title: string, rightMeta?: string) => {
    ensureSpace(16);
    doc.setFillColor(12, 63, 44);
    doc.roundedRect(marginX, y - 3.6, 2.2, 5.2, 0.8, 0.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.8);
    doc.setTextColor(26, 24, 20);
    doc.text(sanitizePdfText(title), marginX + 4.5, y);

    if (rightMeta) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(115, 110, 98);
      doc.text(sanitizePdfText(rightMeta), marginX + contentW, y, { align: 'right' });
    }
    y += 4.8;
  };

  // ==================== FULL-BLEED EXECUTIVE HEADER BANNER ====================
  const walletFilterLines = wrapMeasuredText(
    doc,
    `Filter Wallet: ${walletFilterLabel}`,
    contentW - 4,
    8.6,
    'normal'
  );
  const periodBannerLines = wrapMeasuredText(
    doc,
    `Periode: ${periodLabel}`,
    contentW - 4,
    9.2,
    'normal'
  );
  const bannerHeight = 31 + periodBannerLines.length * 4.4 + walletFilterLines.length * 4.2;

  doc.setFillColor(12, 63, 44); // #081B2C Forest Green
  doc.rect(0, 0, pageW, bannerHeight, 'F');
  doc.setFillColor(196, 154, 43); // #C8AD7F Gold accent bar
  doc.rect(0, bannerHeight, pageW, 2.2, 'F');

  // Top-right Scope Pill inside banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.4);
  const badgeText = sanitizePdfText(scopeBadge);
  const badgeW = Math.min(82, doc.getTextWidth(badgeText) + 7);
  const badgeX = pageW - marginX - badgeW;
  doc.setFillColor(24, 92, 64);
  doc.setDrawColor(196, 154, 43);
  doc.setLineWidth(0.3);
  doc.roundedRect(badgeX, 9, badgeW, 6.2, 1.8, 1.8, 'FD');
  doc.setTextColor(245, 224, 154);
  doc.text(badgeText, badgeX + badgeW / 2, 13.1, { align: 'center' });

  // Main Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(255, 255, 255);
  doc.text('LAPORAN KEUANGAN CENDANA', marginX, 14);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(214, 232, 222);
  doc.text(
    sanitizePdfText(`Centralisasi Dana & Aset  |  Dicetak: ${printedAtLabel}`),
    marginX,
    20.2
  );

  // Period & Filter Wallet lines (precisely wrapped inside banner)
  let bannerTextY = 26.5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(248, 233, 184);
  periodBannerLines.forEach((line) => {
    doc.text(line, marginX, bannerTextY);
    bannerTextY += 4.4;
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(220, 235, 226);
  walletFilterLines.forEach((line) => {
    doc.text(line, marginX, bannerTextY);
    bannerTextY += 4.2;
  });

  y = bannerHeight + 9;

  // ==================== SECTION 1: RINGKASAN ARUS KAS (KPI CARDS + TABLE) ====================
  drawSectionHeading('Ringkasan Arus Kas', `${filteredTransactions.length} transaksi tercatat`);

  const kpiGap = 3;
  const kpiW = (contentW - kpiGap * 3) / 4;
  const kpiH = 18.5;
  const kpiItems: Array<{
    label: string;
    value: string;
    bg: [number, number, number];
    border: [number, number, number];
    valueColor: [number, number, number];
  }> = [
    {
      label: 'TOTAL PEMASUKAN',
      value: `+${formatRupiah(report.totalInflow, masked)}`,
      bg: [238, 247, 241],
      border: [195, 224, 205],
      valueColor: [14, 92, 52],
    },
    {
      label: 'PENGELUARAN',
      value: `-${formatRupiah(report.regularExpense, masked)}`,
      bg: [253, 241, 240],
      border: [236, 204, 200],
      valueColor: [154, 48, 39],
    },
    {
      label: 'BIAYA ADMIN',
      value: `-${formatRupiah(report.adminFees, masked)}`,
      bg: [250, 246, 235],
      border: [232, 220, 189],
      valueColor: [132, 98, 22],
    },
    {
      label: 'ARUS KAS BERSIH',
      value: `${report.netCashflow >= 0 ? '+' : ''}${formatRupiah(report.netCashflow, masked)}`,
      bg: report.netCashflow >= 0 ? [236, 245, 239] : [253, 241, 240],
      border: report.netCashflow >= 0 ? [184, 218, 195] : [236, 204, 200],
      valueColor: report.netCashflow >= 0 ? [12, 63, 44] : [154, 48, 39],
    },
  ];

  kpiItems.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    doc.setFillColor(...kpi.bg);
    doc.setDrawColor(...kpi.border);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, kpiW, kpiH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.6);
    doc.setTextColor(96, 92, 82);
    doc.text(kpi.label, x + 3, y + 5.5);

    // Shrink font slightly if very large nominal so it NEVER clips outside KPI card
    const cleanVal = sanitizePdfText(kpi.value);
    let valSize = 9.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(valSize);
    while (valSize > 7 && doc.getTextWidth(cleanVal) > kpiW - 6) {
      valSize -= 0.5;
      doc.setFontSize(valSize);
    }
    doc.setTextColor(...kpi.valueColor);
    doc.text(cleanVal, x + 3, y + 13.5);
  });

  y += kpiH + 4;

  // Compact precision breakdown strip
  const summaryRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'Total Pemasukan Tercatat', value: `+${formatRupiah(report.totalInflow, masked)}` },
    {
      label: 'Total Pengeluaran (Kategori Belanja & Kebutuhan)',
      value: `-${formatRupiah(report.regularExpense, masked)}`,
    },
    { label: 'Total Biaya Admin Transfer / Layanan', value: `-${formatRupiah(report.adminFees, masked)}` },
    {
      label: 'Total Uang Keluar Keseluruhan',
      value: `-${formatRupiah(report.totalOutflow, masked)}`,
      bold: true,
    },
    {
      label: 'Selisih Arus Kas Bersih (Surplus / Defisit)',
      value: `${report.netCashflow >= 0 ? '+' : ''}${formatRupiah(report.netCashflow, masked)}`,
      bold: true,
    },
  ];

  const summaryRowH = 6.6;
  const summaryBoxH = summaryRows.length * summaryRowH + 2;
  doc.setFillColor(250, 248, 243);
  doc.setDrawColor(230, 224, 211);
  doc.setLineWidth(0.3);
  doc.roundedRect(marginX, y, contentW, summaryBoxH, 2, 2, 'FD');

  summaryRows.forEach((row, idx) => {
    const rowY = y + 5 + idx * summaryRowH;
    if (idx > 0) {
      doc.setDrawColor(238, 234, 224);
      doc.setLineWidth(0.2);
      doc.line(marginX + 3, rowY - 4.4, marginX + contentW - 3, rowY - 4.4);
    }
    doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(row.bold ? 22 : 52, row.bold ? 20 : 48, row.bold ? 16 : 42);
    doc.text(sanitizePdfText(row.label), marginX + 4, rowY);
    doc.text(sanitizePdfText(row.value), marginX + contentW - 4, rowY, { align: 'right' });
  });

  y += summaryBoxH + 8;

  // ==================== SECTION 2: SALDO WALLET REAL-TIME ====================
  const displayedWallets =
    selectedWalletIds.length > 0
      ? wallets.filter((w) => selectedWalletIds.includes(w.id))
      : wallets;
  const totalSaldo = displayedWallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);

  drawSectionHeading('Saldo Wallet & E-Wallet Real-Time', `${displayedWallets.length} kantong aktif`);

  const drawWalletTableHeader = () => {
    doc.setFillColor(42, 77, 50);
    doc.rect(marginX, y, contentW, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text('NAMA WALLET', marginX + 3.5, y + 4.7);
    doc.text('TIPE KANTONG', marginX + 92, y + 4.7);
    doc.text('SALDO SAAT INI', marginX + contentW - 3.5, y + 4.7, { align: 'right' });
    y += 7;
  };

  drawWalletTableHeader();

  displayedWallets.forEach((w, idx) => {
    const walletName = sanitizePdfText(
      `${formatWalletLabel(w.name)}${w.isPrimary ? ' (Utama)' : ''}`
    );
    const walletType = sanitizePdfText(formatWalletTypePdfLabel(w));
    const nameLines = wrapMeasuredText(doc, walletName, 84, 8.6, 'bold');
    const rowH = Math.max(6.8, nameLines.length * 4.2 + 2.6);

    ensureSpace(rowH + 4, drawWalletTableHeader);

    if (idx % 2 === 1) {
      doc.setFillColor(249, 247, 242);
      doc.rect(marginX, y, contentW, rowH, 'F');
    }
    doc.setDrawColor(235, 230, 220);
    doc.setLineWidth(0.2);
    doc.line(marginX, y + rowH, marginX + contentW, y + rowH);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(31, 29, 24);
    nameLines.forEach((line, lIdx) => {
      doc.text(line, marginX + 3.5, y + 4.5 + lIdx * 4.2);
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(102, 97, 86);
    doc.text(walletType, marginX + 92, y + 4.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(w.balance < 0 ? 154 : 26, w.balance < 0 ? 48 : 24, w.balance < 0 ? 39 : 20);
    doc.text(sanitizePdfText(formatRupiah(w.balance, masked)), marginX + contentW - 3.5, y + 4.5, {
      align: 'right',
    });

    y += rowH;
  });

  // Wallet total footer row
  ensureSpace(9);
  doc.setFillColor(240, 246, 241);
  doc.setDrawColor(198, 220, 204);
  doc.setLineWidth(0.3);
  doc.rect(marginX, y, contentW, 7.6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(12, 63, 44);
  doc.text(`Total Saldo (${displayedWallets.length} wallet)`, marginX + 3.5, y + 5.1);
  doc.text(sanitizePdfText(formatRupiah(totalSaldo, masked)), marginX + contentW - 3.5, y + 5.1, {
    align: 'right',
  });
  y += 13;

  // ==================== SECTION 2B: ALLOCATED SAVINGS LEDGER (NABUNGYUK!!) ====================
  if (savingsGoals.length > 0) {
    const netWorthSummary = computeNetWorth(displayedWallets, savingsGoals);
    const pdfTodayIso = getTodayIsoDate();

    drawSectionHeading(
      'Allocated Savings Ledger (NabungYuk!!)',
      `${savingsGoals.length} target virtual`
    );

    const allocSummaryRows: Array<{ label: string; value: string; bold?: boolean }> = [
      {
        label: 'Total Aset Wallet Aktual (Termasuk Alokasi Virtual)',
        value: formatRupiah(netWorthSummary.totalWalletBalance, masked),
        bold: true,
      },
      {
        label: 'Dana Dialokasikan (NabungYuk!! - Virtual)',
        value: formatRupiah(netWorthSummary.allocatedSavings, masked),
      },
      {
        label: 'Dana Tersedia / Saldo Bebas Kas',
        value: formatRupiah(netWorthSummary.freeWalletBalance, masked),
        bold: true,
      },
    ];

    const allocBoxH = allocSummaryRows.length * 6.4 + 2;
    ensureSpace(allocBoxH + 10);
    doc.setFillColor(250, 248, 243);
    doc.setDrawColor(230, 224, 211);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, y, contentW, allocBoxH, 2, 2, 'FD');

    allocSummaryRows.forEach((row, idx) => {
      const rowY = y + 4.8 + idx * 6.4;
      if (idx > 0) {
        doc.setDrawColor(238, 234, 224);
        doc.setLineWidth(0.2);
        doc.line(marginX + 3, rowY - 4.2, marginX + contentW - 3, rowY - 4.2);
      }
      doc.setFont('helvetica', row.bold ? 'bold' : 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(row.bold ? 1 : 52, row.bold ? 54 : 48, row.bold ? 93 : 42);
      doc.text(sanitizePdfText(row.label), marginX + 4, rowY);
      doc.text(sanitizePdfText(row.value), marginX + contentW - 4, rowY, { align: 'right' });
    });

    y += allocBoxH + 4;

    const drawGoalHeader = () => {
      doc.setFillColor(1, 54, 93);
      doc.rect(marginX, y, contentW, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(255, 255, 255);
      doc.text('TARGET TABUNGAN', marginX + 3.5, y + 4.7);
      doc.text('STATUS', marginX + 82, y + 4.7);
      doc.text('TERKUMPUL', marginX + 130, y + 4.7, { align: 'right' });
      doc.text('PROGRES', marginX + contentW - 3.5, y + 4.7, { align: 'right' });
      y += 7;
    };

    ensureSpace(16);
    drawGoalHeader();

    savingsGoals.forEach((goal, idx) => {
      const prog = computeSavingsGoalProgress(goal, pdfTodayIso);
      const goalLines = wrapMeasuredText(doc, goal.title, 74, 8.4, 'bold');
      const rowH = Math.max(6.8, goalLines.length * 4.2 + 2.6);
      ensureSpace(rowH + 3, drawGoalHeader);

      if (idx % 2 === 1) {
        doc.setFillColor(249, 247, 242);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(235, 230, 220);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowH, marginX + contentW, y + rowH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(31, 29, 24);
      goalLines.forEach((line, lIdx) => {
        doc.text(line, marginX + 3.5, y + 4.5 + lIdx * 4.2);
      });

      const statusText = prog.isCompleted
        ? 'Tercapai'
        : prog.isOverdue
          ? `Terlewat ${Math.abs(prog.daysRemaining ?? 0)} hr`
          : 'Aktif';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.1);
      doc.setTextColor(88, 84, 74);
      doc.text(sanitizePdfText(statusText), marginX + 82, y + 4.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(12, 63, 44);
      doc.text(
        sanitizePdfText(formatRupiah(goal.currentAmount, masked)),
        marginX + 130,
        y + 4.5,
        { align: 'right' }
      );

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.1);
      doc.setTextColor(64, 60, 52);
      doc.text(
        sanitizePdfText(`${prog.percent}% (${formatRupiah(goal.targetAmount, masked)})`),
        marginX + contentW - 3.5,
        y + 4.5,
        { align: 'right' }
      );

      y += rowH;
    });

    y += 8;
  }

  // ==================== SECTION 3: RINCIAN PER KATEGORI ====================
  drawSectionHeading(
    'Rincian Pengeluaran & Pemasukan per Kategori',
    `${report.categoryBreakdown.length} kategori`
  );

  if (report.categoryBreakdown.length === 0) {
    doc.setFillColor(250, 248, 243);
    doc.setDrawColor(232, 227, 215);
    doc.roundedRect(marginX, y, contentW, 11, 2, 2, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(118, 113, 102);
    doc.text('Belum ada transaksi kategori yang tercatat pada cakupan laporan ini.', marginX + 4, y + 6.8);
    y += 16;
  } else {
    const drawCategoryHeader = () => {
      doc.setFillColor(42, 77, 50);
      doc.rect(marginX, y, contentW, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('KATEGORI', marginX + 3.5, y + 4.7);
      doc.text('TIPE', marginX + 86, y + 4.7);
      doc.text('FREK.', marginX + 112, y + 4.7, { align: 'right' });
      doc.text('PORSI', marginX + 132, y + 4.7, { align: 'right' });
      doc.text('NOMINAL', marginX + contentW - 3.5, y + 4.7, { align: 'right' });
      y += 7;
    };

    drawCategoryHeader();

    report.categoryBreakdown.forEach((item, idx) => {
      const catLines = wrapMeasuredText(doc, item.categoryName, 79, 8.6, 'bold');
      const rowH = Math.max(6.8, catLines.length * 4.2 + 2.6);

      ensureSpace(rowH + 3, drawCategoryHeader);

      if (idx % 2 === 1) {
        doc.setFillColor(249, 247, 242);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(235, 230, 220);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowH, marginX + contentW, y + rowH);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(31, 29, 24);
      catLines.forEach((line, lIdx) => {
        doc.text(line, marginX + 3.5, y + 4.5 + lIdx * 4.2);
      });

      const isIncome = item.type === 'income';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(isIncome ? 16 : 154, isIncome ? 105 : 48, isIncome ? 58 : 39);
      doc.text(isIncome ? 'Pemasukan' : 'Pengeluaran', marginX + 86, y + 4.5);

      doc.setTextColor(88, 84, 74);
      doc.text(`${item.count}x`, marginX + 112, y + 4.5, { align: 'right' });
      doc.text(`${item.percentOfTotal}%`, marginX + 132, y + 4.5, { align: 'right' });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(isIncome ? 16 : 31, isIncome ? 105 : 29, isIncome ? 58 : 24);
      doc.text(
        sanitizePdfText(`${isIncome ? '+' : '-'}${formatRupiah(item.total, masked)}`),
        marginX + contentW - 3.5,
        y + 4.5,
        { align: 'right' }
      );

      y += rowH;
    });
    y += 7;
  }

  // ==================== SECTION 4: DAFTAR TRANSAKSI LENGKAP ====================
  drawSectionHeading(
    `Daftar Transaksi (${filteredTransactions.length})`,
    filteredTransactions.length > 0 ? 'Urut terbaru ke terlama' : undefined
  );

  if (filteredTransactions.length === 0) {
    doc.setFillColor(250, 248, 243);
    doc.setDrawColor(232, 227, 215);
    doc.roundedRect(marginX, y, contentW, 11, 2, 2, 'FD');
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(118, 113, 102);
    doc.text('Tidak ada daftar transaksi pada periode yang dipilih.', marginX + 4, y + 6.8);
    y += 14;
  } else {
    // Column coordinates (total contentW = 182mm):
    // Tanggal: 0..24mm | Keterangan & Kategori: 25..113mm (86mm) | Wallet: 114..145mm (30mm) | Nominal: 146..182mm (right)
    const colDateX = marginX + 2.5;
    const colDescX = marginX + 25;
    const colDescW = 86;
    const colWalletX = marginX + 114;
    const colWalletW = 30;
    const colAmountRightX = marginX + contentW - 2.5;

    const drawTxTableHeader = () => {
      doc.setFillColor(42, 77, 50);
      doc.rect(marginX, y, contentW, 7, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(255, 255, 255);
      doc.text('TANGGAL', colDateX, y + 4.7);
      doc.text('KETERANGAN & KATEGORI', colDescX, y + 4.7);
      doc.text('WALLET', colWalletX, y + 4.7);
      doc.text('NOMINAL', colAmountRightX, y + 4.7, { align: 'right' });
      y += 7;
    };

    drawTxTableHeader();

    filteredTransactions.forEach((tx, idx) => {
      const dateStr = sanitizePdfText(formatShortDateID(tx.date));
      const walletFrom = walletMap.get(tx.walletId) ?? 'Wallet';
      const walletTo = tx.toWalletId ? walletMap.get(tx.toWalletId) ?? 'Wallet' : '';
      const walletDisplay =
        tx.type === 'transfer' && walletTo ? `${walletFrom} -> ${walletTo}` : walletFrom;

      const channel = formatPaymentChannelLabel(tx.needOrWant);
      const subtitleParts = [
        tx.categoryName,
        channel,
        tx.adminFee && tx.adminFee > 0 ? `Admin ${formatRupiah(tx.adminFee, masked)}` : '',
      ].filter(Boolean);
      const subtitleStr = subtitleParts.join(' | ');

      const titleLines = wrapMeasuredText(doc, tx.title || tx.categoryName, colDescW, 8.4, 'bold');
      const subLines = subtitleStr
        ? wrapMeasuredText(doc, subtitleStr, colDescW, 7.5, 'normal')
        : [];
      const walletLines = wrapMeasuredText(doc, walletDisplay, colWalletW, 7.8, 'normal');

      const descBlockH = titleLines.length * 3.9 + (subLines.length > 0 ? subLines.length * 3.5 + 0.6 : 0);
      const walletBlockH = walletLines.length * 3.7;
      const rowH = Math.max(8.5, Math.max(descBlockH, walletBlockH) + 3.2);

      ensureSpace(rowH + 2, drawTxTableHeader);

      if (idx % 2 === 1) {
        doc.setFillColor(249, 247, 242);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(235, 230, 220);
      doc.setLineWidth(0.2);
      doc.line(marginX, y + rowH, marginX + contentW, y + rowH);

      // Date
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(88, 84, 74);
      doc.text(dateStr, colDateX, y + 4.4);
      if (tx.time) {
        doc.setFontSize(7);
        doc.setTextColor(135, 130, 118);
        doc.text(sanitizePdfText(tx.time), colDateX, y + 8);
      }

      // Description + Subtitle
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      doc.setTextColor(28, 26, 22);
      let descY = y + 4.3;
      titleLines.forEach((line) => {
        doc.text(line, colDescX, descY);
        descY += 3.9;
      });
      if (subLines.length > 0) {
        descY += 0.3;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(115, 110, 98);
        subLines.forEach((line) => {
          doc.text(line, colDescX, descY);
          descY += 3.5;
        });
      }

      // Wallet column
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(70, 66, 58);
      walletLines.forEach((line, lIdx) => {
        doc.text(line, colWalletX, y + 4.3 + lIdx * 3.7);
      });

      // Amount column
      const isIncome = tx.type === 'income';
      const isTransfer = tx.type === 'transfer';
      const isSavingsLedger =
        tx.type === 'savings_allocate' ||
        tx.type === 'savings_release' ||
        tx.type === 'savings_adjust';
      const sign = isIncome
        ? '+'
        : isTransfer
          ? ''
          : tx.type === 'savings_allocate'
            ? '[Alokasi] '
            : tx.type === 'savings_release'
              ? '[Tarik] '
              : tx.type === 'savings_adjust'
                ? getSavingsAdjustmentDirection(tx) === 'down'
                  ? '-'
                  : '+'
                : '-';
      const amountText = sanitizePdfText(`${sign}${formatRupiah(tx.amount, masked)}`);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.4);
      if (isIncome) {
        doc.setTextColor(16, 105, 58);
      } else if (isTransfer || isSavingsLedger) {
        doc.setTextColor(58, 92, 145);
      } else {
        doc.setTextColor(154, 48, 39);
      }
      doc.text(amountText, colAmountRightX, y + 4.4, { align: 'right' });

      y += rowH;
    });
  }

  // ==================== PAGE FOOTERS ====================
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(230, 224, 211);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageH - 13, pageW - marginX, pageH - 13);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(126, 121, 109);
    doc.text(
      sanitizePdfText(
        `CENDANA ${APP_INFO.version} | ${APP_INFO.developer} - Laporan Keuangan Real-Time`
      ),
      marginX,
      pageH - 8.2
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageW - marginX, pageH - 8.2, { align: 'right' });
  }

  return { doc, fileName, scoped };
}

export function exportFinancialReportPdf(options: ExportReportPdfOptions): string {
  const { doc, fileName } = buildFinancialReportPdfDoc(options);
  doc.save(fileName);
  return fileName;
}
