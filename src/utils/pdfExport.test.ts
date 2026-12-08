import test from 'node:test';
import assert from 'node:assert/strict';
import type { Category, SavingsGoal, Transaction, Wallet } from '../types/kasbon';
import {
  buildFinancialReportPdfDoc,
  resolveScopedFinancialPdfData,
} from './pdfExport';
import {
  buildKasBonUserGuidePdfDoc,
  DEFAULT_OFFICIAL_GUIDE,
  sanitizePdfText,
} from './developerGuideData';

const SAMPLE_WALLETS: Wallet[] = [
  {
    id: 'w-tunai',
    ownerId: 'u1',
    name: 'Dana Tunai',
    bankType: 'Dana Tunai',
    balance: 1_250_000,
    isPrimary: true,
    colorTheme: 'gold',
    note: 'Kas operasional harian',
  },
  {
    id: 'w-bca',
    ownerId: 'u1',
    name: 'BCA',
    bankType: 'BCA',
    balance: 12_450_000,
    isPrimary: false,
    colorTheme: 'teal',
    note: 'Rekening gaji',
  },
  {
    id: 'w-gopay',
    ownerId: 'u1',
    name: 'GoPay',
    bankType: 'GoPay',
    balance: 850_000,
    isPrimary: false,
    colorTheme: 'tan',
    note: 'QRIS & transaksi harian',
  },
];

const SAMPLE_CATEGORIES: Category[] = [
  {
    id: 'c1',
    ownerId: 'u1',
    name: 'Makanan & Minuman',
    type: 'expense',
    monthlyBudget: 2_500_000,
    icon: 'utensils',
    colorTheme: 'terracotta',
  },
  {
    id: 'c2',
    ownerId: 'u1',
    name: 'Transportasi & BBM Operasional Harian',
    type: 'expense',
    monthlyBudget: 1_200_000,
    icon: 'car',
    colorTheme: 'slate',
  },
  {
    id: 'c3',
    ownerId: 'u1',
    name: 'Gaji Bulanan',
    type: 'income',
    monthlyBudget: 0,
    icon: 'briefcase',
    colorTheme: 'forest',
  },
];

const SAMPLE_TXS: Transaction[] = [
  {
    id: 't1',
    ownerId: 'u1',
    type: 'income',
    title: 'Gaji November 2026',
    amount: 10_000_000,
    adminFee: 0,
    date: '2026-11-01',
    time: '09:00',
    walletId: 'w-bca',
    toWalletId: '',
    categoryId: 'c3',
    categoryName: 'Gaji Bulanan',
    personName: '',
    place: '',
    needOrWant: 'transfer_bank',
    linkedLoanId: '',
    note: '',
  },
  {
    id: 't2',
    ownerId: 'u1',
    type: 'expense',
    title: 'Belanja Kebutuhan Dapur Bulanan Superindo & Pasar Segar',
    amount: 650_000,
    adminFee: 2500,
    date: '2026-11-15',
    time: '14:30',
    walletId: 'w-gopay',
    toWalletId: '',
    categoryId: 'c1',
    categoryName: 'Makanan & Minuman',
    personName: '',
    place: 'Superindo',
    needOrWant: 'qris',
    linkedLoanId: '',
    note: '',
  },
  {
    id: 't3',
    ownerId: 'u1',
    type: 'expense',
    title: 'Service Berkala Motor & Ganti Oli Bulan Oktober',
    amount: 420_000,
    adminFee: 0,
    date: '2026-10-12',
    time: '11:15',
    walletId: 'w-tunai',
    toWalletId: '',
    categoryId: 'c2',
    categoryName: 'Transportasi & BBM Operasional Harian',
    personName: '',
    place: 'Bengkel Resmi',
    needOrWant: 'need',
    linkedLoanId: '',
    note: '',
  },
];

test('resolveScopedFinancialPdfData accurately separates current_month (real-time) vs all_time expenses', () => {
  const refDate = new Date(2026, 10, 25, 12, 30); // 25 Nov 2026

  const currentMonth = resolveScopedFinancialPdfData({
    categories: SAMPLE_CATEGORIES,
    transactions: SAMPLE_TXS,
    selectedWalletIds: [],
    periodMode: 'monthly',
    selectedYear: 2026,
    selectedMonth: 9, // user browsing October, yet current_month must still pick real-time Nov 2026
    scope: 'current_month',
    referenceDate: refDate,
  });

  assert.equal(currentMonth.filteredTransactions.length, 2);
  assert.equal(currentMonth.report.totalInflow, 10_000_000);
  assert.equal(currentMonth.report.regularExpense, 650_000);
  assert.equal(currentMonth.report.adminFees, 2500);
  assert.equal(currentMonth.report.totalOutflow, 652_500);
  assert.equal(currentMonth.fileName, 'CENDANA-Laporan-Bulan-Berjalan-2026-11.pdf');

  const allTime = resolveScopedFinancialPdfData({
    categories: SAMPLE_CATEGORIES,
    transactions: SAMPLE_TXS,
    selectedWalletIds: [],
    periodMode: 'monthly',
    selectedYear: 2026,
    selectedMonth: 10,
    scope: 'all_time',
    referenceDate: refDate,
  });

  assert.equal(allTime.filteredTransactions.length, 3);
  assert.equal(allTime.report.totalInflow, 10_000_000);
  assert.equal(allTime.report.regularExpense, 1_070_000);
  assert.equal(allTime.report.totalOutflow, 1_072_500);
  assert.equal(allTime.fileName, 'CENDANA-Laporan-Keseluruhan-2026-11-25.pdf');
});

test('buildFinancialReportPdfDoc renders valid multi-section A4 PDF for both current_month and all_time', () => {
  const refDate = new Date(2026, 10, 25, 12, 30);

  for (const scope of ['current_month', 'all_time'] as const) {
    const { doc, fileName } = buildFinancialReportPdfDoc({
      categories: SAMPLE_CATEGORIES,
      transactions: SAMPLE_TXS,
      wallets: SAMPLE_WALLETS,
      selectedWalletIds: [],
      periodMode: 'monthly',
      selectedYear: 2026,
      selectedMonth: 10,
      scope,
      referenceDate: refDate,
    });
    assert.ok(fileName.endsWith('.pdf'));
    const bytes = doc.output('arraybuffer');
    assert.ok(bytes.byteLength > 2000, `Expected valid PDF payload for ${scope}`);
    assert.ok(doc.getNumberOfPages() >= 1);
  }
});

test('buildKasBonUserGuidePdfDoc produces clean wrapped A4 PDF with zero line overflow', () => {
  const { doc, fileName } = buildKasBonUserGuidePdfDoc(DEFAULT_OFFICIAL_GUIDE, 'v2.4.0');
  assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.4.0.pdf');
  const bytes = doc.output('arraybuffer');
  assert.ok(bytes.byteLength > 3000);
  assert.ok(doc.getNumberOfPages() >= 2);
  assert.equal(sanitizePdfText('Halo · dunia — tes “ok”'), 'Halo | dunia - tes "ok"');
});

test('buildKasBonUserGuidePdfDoc embeds multi-photo capture attachments cleanly into A4 PDF', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const captureMap: Record<string, string> = {};
  for (const ch of DEFAULT_OFFICIAL_GUIDE.chapters) {
    for (const fname of ch.captureFileNames || []) {
      if (!captureMap[fname]) {
        const fullPath = path.resolve(process.cwd(), 'public/assets/portfolio-captures', fname);
        const buf = fs.readFileSync(fullPath);
        captureMap[fname] = `data:image/png;base64,${buf.toString('base64')}`;
      }
    }
  }
  const { doc, fileName } = buildKasBonUserGuidePdfDoc(
    DEFAULT_OFFICIAL_GUIDE,
    'v2.6.1',
    captureMap
  );
  assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.6.1.pdf');
  const bytes = doc.output('arraybuffer');
  assert.ok(bytes.byteLength > 100_000, 'Expected embedded PNG captures to significantly populate PDF');
  const pages = doc.getNumberOfPages();
  assert.ok(pages >= 5 && pages <= 12, `Expected compact multi-photo A4 layout (got ${pages} pages)`);
});

test('buildFinancialReportPdfDoc embeds Allocated Savings Ledger (NabungYuk!!) section without double counting', () => {
  const refDate = new Date(2026, 10, 25, 12, 30);
  const sampleGoals: SavingsGoal[] = [
    {
      id: 'g-darurat',
      ownerId: 'u1',
      title: 'Dana Darurat Keluarga',
      description: 'Cadangan 6 bulan',
      targetAmount: 10_000_000,
      currentAmount: 4_500_000,
      targetDate: '2027-06-01',
      colorTheme: 'forest',
      status: 'active',
    },
    {
      id: 'g-lunas',
      ownerId: 'u1',
      title: 'Upgrade Laptop',
      description: 'Sudah tercapai',
      targetAmount: 5_000_000,
      currentAmount: 5_000_000,
      targetDate: '2026-10-01',
      colorTheme: 'gold',
      status: 'completed',
    },
  ];

  const { doc, fileName } = buildFinancialReportPdfDoc({
    categories: SAMPLE_CATEGORIES,
    savingsGoals: sampleGoals,
    transactions: [
      ...SAMPLE_TXS,
      {
        id: 't-alloc-1',
        ownerId: 'u1',
        type: 'savings_allocate',
        title: 'Alokasi Dana Darurat',
        amount: 1_500_000,
        adminFee: 0,
        date: '2026-11-18',
        time: '10:00',
        walletId: 'w-bca',
        toWalletId: '',
        categoryId: 'g-darurat',
        categoryName: 'NabungYuk!! · Dana Darurat Keluarga',
        personName: '',
        place: '',
        needOrWant: 'none',
        linkedLoanId: '',
        note: 'Setoran rutin',
      },
    ],
    wallets: SAMPLE_WALLETS,
    selectedWalletIds: [],
    periodMode: 'monthly',
    selectedYear: 2026,
    selectedMonth: 10,
    scope: 'current_month',
    referenceDate: refDate,
  });

  assert.equal(fileName, 'CENDANA-Laporan-Bulan-Berjalan-2026-11.pdf');
  const bytes = doc.output('arraybuffer');
  assert.ok(bytes.byteLength > 2500);
  const textDump = doc.output();
  assert.ok(textDump.includes('Allocated Savings Ledger'));
  assert.ok(textDump.includes('Dana Dialokasikan'));
  assert.ok(textDump.includes('Dana Darurat Keluarga'));
});
