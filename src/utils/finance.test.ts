import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeBillCycleStatus,
  computeBudgetProgress,
  computeMonthlyReport,
  computeNetWorth,
  computeSavingsGoalProgress,
  exportMonthlyReportCsv,
  filterTransactionsForReportCategory,
  formatCompactRupiah,
  formatPaymentChannelLabel,
  formatRupiah,
  formatWalletLabel,
  getWalletCategoryGroup,
  isDirectTransferExpense,
  reorderCategoriesByType,
  sortCategoriesByOrder,
  sortWalletsByGroup,
} from './finance';
import type { Category, RecurringBill, SavingsGoal, Transaction, Wallet } from '../types/kasbon';

test('formatRupiah formats Indonesian Rupiah with dots and supports masking', () => {
  assert.equal(formatRupiah(5979000), 'Rp 5.979.000');
  assert.equal(formatRupiah(-36000), '-Rp 36.000');
  assert.equal(formatRupiah(5979000, true), 'Rp •••••••');
  assert.equal(formatCompactRupiah(22200000), 'Rp22,2jt');
  assert.equal(formatCompactRupiah(450000), 'Rp450rb');
});

test('computeBudgetProgress calculates category spending, remaining budget, and over-budget flags', () => {
  const cats: Category[] = [
    { id: 'c1', ownerId: 'u1', name: 'Kebutuhan Pokok', type: 'expense', icon: 'shopping-bag', colorTheme: 'forest', monthlyBudget: 2_000_000 },
    { id: 'c2', ownerId: 'u1', name: 'Makan & Minum', type: 'expense', icon: 'utensils', colorTheme: 'terracotta', monthlyBudget: 500_000 },
    { id: 'c3', ownerId: 'u1', name: 'Gaji Bulanan', type: 'income', icon: 'briefcase', colorTheme: 'gold', monthlyBudget: 0 },
  ];
  const txs: Transaction[] = [
    {
      id: 't1', ownerId: 'u1', type: 'expense', amount: 1_000_000, adminFee: 0,
      walletId: 'w-tunai', toWalletId: '', categoryId: 'c1', categoryName: 'Kebutuhan Pokok',
      title: 'Sembako', date: '2026-11-05', time: '10:00', personName: '',
      place: 'Pasar', needOrWant: 'need', linkedLoanId: '', note: '',
    },
    {
      id: 't2', ownerId: 'u1', type: 'expense', amount: 650_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: 'c2', categoryName: 'Makan & Minum',
      title: 'Makan Tim', date: '2026-11-10', time: '12:00', personName: '',
      place: 'Resto', needOrWant: 'want', linkedLoanId: '', note: '',
    },
  ];

  const progress = computeBudgetProgress(txs, cats, 2026, 10);
  assert.equal(progress.length, 2); // income categories excluded
  assert.equal(progress[0].category.name, 'Makan & Minum'); // sorted by highest % used
  assert.equal(progress[0].percentUsed, 100);
  assert.equal(progress[0].remaining, 0);
  assert.equal(progress[0].isOverBudget, true);

  assert.equal(progress[1].category.name, 'Kebutuhan Pokok');
  assert.equal(progress[1].percentUsed, 50);
  assert.equal(progress[1].remaining, 1_000_000);
  assert.equal(progress[1].isOverBudget, false);
});

test('computeNetWorth and computeMonthlyReport aggregate wallets and cashflow properly', () => {
  const wallets: Wallet[] = [
    { id: 'w-tunai', ownerId: 'u1', name: 'Tunai', bankType: 'Tunai', balance: 4_500_000, isPrimary: true, colorTheme: 'gold', note: '' },
    { id: 'w-bca', ownerId: 'u1', name: 'BCA', bankType: 'BCA', balance: 1_500_000, isPrimary: false, colorTheme: 'teal', note: '' },
  ];
  const nw = computeNetWorth(wallets);
  assert.equal(nw.totalWalletBalance, 6_000_000);
  assert.equal(nw.netWorth, 6_000_000);

  const txs: Transaction[] = [
    {
      id: 't1', ownerId: 'u1', type: 'income', amount: 6_000_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: 'c1', categoryName: 'Gaji Bulanan',
      title: 'Gaji Bulanan', date: '2026-11-01', time: '09:00', personName: '',
      place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 't2', ownerId: 'u1', type: 'transfer', amount: 500_000, adminFee: 2_500,
      walletId: 'w-bca', toWalletId: 'w-tunai', categoryId: '', categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> Tunai', date: '2026-11-15', time: '14:00', personName: '',
      place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 't3', ownerId: 'u1', type: 'expense', amount: 1_200_000, adminFee: 0,
      walletId: 'w-tunai', toWalletId: '', categoryId: 'c2', categoryName: 'Kebutuhan Pokok',
      title: 'Belanja Bulanan', date: '2026-11-18', time: '18:30', personName: '',
      place: 'Supermarket', needOrWant: 'need', linkedLoanId: '', note: '',
    },
  ];
  const cats: Category[] = [
    { id: 'c2', ownerId: 'u1', name: 'Kebutuhan Pokok', type: 'expense', icon: 'shopping-bag', colorTheme: 'gold', monthlyBudget: 2_000_000 },
  ];

  const report = computeMonthlyReport(txs, cats, 2026, 10); // 10 = November
  assert.equal(report.regularIncome, 6_000_000);
  assert.equal(report.totalInflow, 6_000_000);
  assert.equal(report.regularExpense, 1_200_000);
  assert.equal(report.adminFees, 2_500);
  assert.equal(report.totalOutflow, 1_202_500);
  assert.equal(report.netCashflow, 4_797_500);
  assert.equal(report.sixMonthTrend.length, 6);

  const bcaOnly = computeMonthlyReport(txs, cats, 2026, 10, ['w-bca']);
  assert.equal(bcaOnly.totalInflow, 6_000_000);
  assert.equal(bcaOnly.totalOutflow, 2_500);

  const csv = exportMonthlyReportCsv(txs, wallets, 2026, 10);
  assert.ok(csv.includes('Gaji Bulanan'));
  assert.ok(csv.includes('Belanja Bulanan'));
});

test('computeMonthlyReport supports yearly and all-time accumulation modes across multiple months', () => {
  const cats: Category[] = [
    { id: 'c1', ownerId: 'u1', name: 'Kebutuhan Pokok', type: 'expense', icon: 'shopping-bag', colorTheme: 'forest', monthlyBudget: 1_000_000 },
  ];
  const txs: Transaction[] = [
    {
      id: 't-2025', ownerId: 'u1', type: 'income', amount: 3_000_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: '', categoryName: 'Gaji',
      title: 'Gaji Des 2025', date: '2025-12-01', time: '', personName: '',
      place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 't-oct-26', ownerId: 'u1', type: 'expense', amount: 400_000, adminFee: 2_500,
      walletId: 'w-bca', toWalletId: '', categoryId: 'c1', categoryName: 'Kebutuhan Pokok',
      title: 'Transfer Supplier', date: '2026-10-15', time: '', personName: 'Budi',
      place: 'Mandiri', needOrWant: 'need', linkedLoanId: '', note: '',
    },
    {
      id: 't-nov-26', ownerId: 'u1', type: 'expense', amount: 600_000, adminFee: 0,
      walletId: 'w-tunai', toWalletId: '', categoryId: 'c1', categoryName: 'Kebutuhan Pokok',
      title: 'Belanja Nov', date: '2026-11-10', time: '', personName: '',
      place: '', needOrWant: 'need', linkedLoanId: '', note: '',
    },
  ];

  const octReport = computeMonthlyReport(txs, cats, 2026, 9, [], 'monthly');
  assert.equal(octReport.totalOutflow, 402_500);
  assert.equal(octReport.totalInflow, 0);

  const yearly2026 = computeMonthlyReport(txs, cats, 2026, 10, [], 'yearly');
  assert.equal(yearly2026.totalOutflow, 1_002_500);
  assert.equal(yearly2026.totalInflow, 0);

  const allTime = computeMonthlyReport(txs, cats, 2026, 10, [], 'all');
  assert.equal(allTime.totalInflow, 3_000_000);
  assert.equal(allTime.totalOutflow, 1_002_500);
  assert.equal(allTime.netCashflow, 1_997_500);
});

test('sortCategoriesByOrder and reorderCategoriesByType move panels cleanly while preserving other types', () => {
  const cats: Category[] = [
    { id: 'c-b', ownerId: 'u1', name: 'Makan & Minum', type: 'expense', icon: 'utensils', colorTheme: 'terracotta', monthlyBudget: 500_000, sortOrder: 1 },
    { id: 'c-a', ownerId: 'u1', name: 'Kebutuhan Pokok', type: 'expense', icon: 'shopping-bag', colorTheme: 'forest', monthlyBudget: 2_000_000, sortOrder: 0 },
    { id: 'c-c', ownerId: 'u1', name: 'Air & Rumah', type: 'expense', icon: 'droplet', colorTheme: 'teal', monthlyBudget: 400_000, sortOrder: 2 },
    { id: 'c-inc', ownerId: 'u1', name: 'Gaji Bulanan', type: 'income', icon: 'briefcase', colorTheme: 'gold', monthlyBudget: 0, sortOrder: 0 },
  ];

  const sortedExpenses = sortCategoriesByOrder(cats.filter((c) => c.type === 'expense'));
  assert.deepEqual(sortedExpenses.map((c) => c.id), ['c-a', 'c-b', 'c-c']);

  // Drag Air & Rumah (index 2) up to Kebutuhan Pokok (index 0)
  const reordered = reorderCategoriesByType(cats, 'expense', 'c-c', 'c-a');
  const expenseAfter = sortCategoriesByOrder(reordered.filter((c) => c.type === 'expense'));
  const incomeAfter = reordered.filter((c) => c.type === 'income');

  assert.deepEqual(expenseAfter.map((c) => c.id), ['c-c', 'c-a', 'c-b']);
  assert.deepEqual(expenseAfter.map((c) => c.sortOrder), [0, 1, 2]);
  assert.equal(incomeAfter.length, 1);
  assert.equal(incomeAfter[0].id, 'c-inc');

  // Same-id drag is a safe no-op
  assert.equal(reorderCategoriesByType(reordered, 'expense', 'c-c', 'c-c'), reordered);
});

test('formatWalletLabel, isDirectTransferExpense, and filterTransactionsForReportCategory work accurately', () => {
  assert.equal(formatWalletLabel('Dompet Digital'), 'E-Wallet');
  assert.equal(formatWalletLabel('dompet digital'), 'E-Wallet');
  assert.equal(formatWalletLabel('BCA'), 'BCA');
  assert.equal(formatPaymentChannelLabel('qris'), 'QRIS');
  assert.equal(formatPaymentChannelLabel('virtual_account'), 'Virtual Account');
  assert.equal(formatPaymentChannelLabel('transfer_bank'), 'Transfer Bank');
  assert.equal(formatPaymentChannelLabel('need'), '');
  assert.equal(formatPaymentChannelLabel('want'), '');
  assert.equal(formatPaymentChannelLabel('none'), '');

  const txs: Transaction[] = [
    {
      id: 'dt1', ownerId: 'u1', type: 'expense', amount: 250_000, adminFee: 2_500,
      walletId: 'w-bca', toWalletId: '', categoryId: '', categoryName: 'Transfer Direct (Antar/Sesama Bank)',
      title: 'Transfer ke Budi (Mandiri)', date: '2026-11-18', time: '', personName: 'Budi',
      place: 'Mandiri', needOrWant: 'need', linkedLoanId: '', note: 'Bayar invoice',
    },
    {
      id: 'dt2', ownerId: 'u1', type: 'expense', amount: 100_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: '', categoryName: 'Transfer Direct ke Bank Lain',
      title: 'Transfer Sesama BCA', date: '2026-11-12', time: '', personName: 'Siti',
      place: 'BCA', needOrWant: 'need', linkedLoanId: '', note: '',
    },
    {
      id: 'wt1', ownerId: 'u1', type: 'transfer', amount: 500_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: 'w-tunai', categoryId: '', categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> Tunai', date: '2026-11-15', time: '', personName: '',
      place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 'exp1', ownerId: 'u1', type: 'expense', amount: 1_150_000, adminFee: 0,
      walletId: 'w-tunai', toWalletId: '', categoryId: 'c1', categoryName: 'Kebutuhan Pokok',
      title: 'Belanja Sembako', date: '2026-11-03', time: '', personName: 'Andri',
      place: 'Pasar Modern', needOrWant: 'need', linkedLoanId: '', note: '',
    },
    {
      id: 'exp2', ownerId: 'u1', type: 'expense', amount: 400_000, adminFee: 0,
      walletId: 'w-tunai', toWalletId: '', categoryId: 'c1', categoryName: 'Kebutuhan Pokok',
      title: 'Belanja Okt', date: '2026-10-10', time: '', personName: 'Andri',
      place: 'Pasar', needOrWant: 'need', linkedLoanId: '', note: '',
    },
  ];

  assert.equal(isDirectTransferExpense(txs[0]), true);
  assert.equal(isDirectTransferExpense(txs[1]), true);
  assert.equal(isDirectTransferExpense(txs[2]), false); // internal wallet transfer is not direct bank expense
  assert.equal(isDirectTransferExpense(txs[3]), false);

  const dtNew: Transaction = {
    id: 'dt3', ownerId: 'u1', type: 'expense', amount: 150_000, adminFee: 2_500,
    walletId: 'w-bca', toWalletId: '', categoryId: '', categoryName: 'Direct Transfer Ke Bank Lain',
    title: 'Transfer ke Mandiri', date: '2026-11-20', time: '', personName: 'Rina',
    place: 'Mandiri', needOrWant: 'transfer_bank', linkedLoanId: '', note: '',
  };
  assert.equal(isDirectTransferExpense(dtNew), true);

  const novPokok = filterTransactionsForReportCategory(txs, 'Kebutuhan Pokok', 'expense', 2026, 10, [], 'monthly');
  assert.equal(novPokok.length, 1);
  assert.equal(novPokok[0].id, 'exp1');

  const yearlyPokok = filterTransactionsForReportCategory(txs, 'Kebutuhan Pokok', 'expense', 2026, 10, [], 'yearly');
  assert.equal(yearlyPokok.length, 2);
  assert.deepEqual(yearlyPokok.map((t) => t.id), ['exp1', 'exp2']);
});

test('computeSavingsGoalProgress calculates percent, remaining amount, completion, and monthly recommendation', () => {
  const activeGoal: SavingsGoal = {
    id: 'g1',
    ownerId: 'u1',
    title: 'Dana Darurat',
    description: 'Cadangan biaya hidup',
    targetAmount: 10_000_000,
    currentAmount: 4_000_000,
    targetDate: '2027-05-01',
    colorTheme: 'forest',
    status: 'active',
  };
  const prog = computeSavingsGoalProgress(activeGoal, '2026-11-01');
  assert.equal(prog.percent, 40);
  assert.equal(prog.remaining, 6_000_000);
  assert.equal(prog.isCompleted, false);
  assert.equal(prog.monthsRemaining, 6);
  assert.equal(prog.suggestedMonthly, 1_000_000);

  const completedGoal: SavingsGoal = {
    ...activeGoal,
    id: 'g2',
    currentAmount: 12_000_000,
    status: 'completed',
  };
  const doneProg = computeSavingsGoalProgress(completedGoal, '2026-11-01');
  assert.equal(doneProg.percent, 100);
  assert.equal(doneProg.remaining, 0);
  assert.equal(doneProg.isCompleted, true);
  assert.equal(doneProg.suggestedMonthly, null);
});

test('sortWalletsByGroup strictly orders Dana Tunai -> Bank -> E-Wallet regardless of input order', () => {
  const unsorted: Wallet[] = [
    { id: 'w-ovo', ownerId: 'u1', name: 'OVO', bankType: 'OVO', balance: 500_000, isPrimary: false, colorTheme: 'slate', note: '' },
    { id: 'w-mandiri', ownerId: 'u1', name: 'Mandiri', bankType: 'Mandiri', balance: 4_000_000, isPrimary: false, colorTheme: 'teal', note: '' },
    { id: 'w-dana-ew', ownerId: 'u1', name: 'DANA', bankType: 'DANA', balance: 300_000, isPrimary: false, colorTheme: 'teal', note: '' },
    { id: 'w-tunai', ownerId: 'u1', name: 'Dana Tunai', bankType: 'Tunai', balance: 1_000_000, isPrimary: false, colorTheme: 'gold', note: '' },
    { id: 'w-bca', ownerId: 'u1', name: 'BCA', bankType: 'BCA', balance: 9_000_000, isPrimary: true, colorTheme: 'teal', note: '' },
    { id: 'w-gopay', ownerId: 'u1', name: 'E-Wallet', bankType: 'GoPay', balance: 750_000, isPrimary: false, colorTheme: 'tan', note: '' },
  ];

  assert.equal(getWalletCategoryGroup(unsorted[3]), 'cash'); // "Dana Tunai" is cash, NOT DANA e-wallet
  assert.equal(getWalletCategoryGroup(unsorted[2]), 'ewallet'); // "DANA" is e-wallet
  assert.equal(getWalletCategoryGroup(unsorted[1]), 'bank');

  const sorted = sortWalletsByGroup(unsorted);
  assert.deepEqual(
    sorted.map((w) => w.id),
    ['w-tunai', 'w-bca', 'w-mandiri', 'w-dana-ew', 'w-gopay', 'w-ovo']
  );
});

test('computeBillCycleStatus accurately classifies overdue, due_today, upcoming, paid, and clamps February dueDay', () => {
  const baseBill: RecurringBill = {
    id: 'b1',
    ownerId: 'u1',
    title: 'Tagihan Cicilan BSI',
    category: 'Tagihan Rutin',
    paymentMethod: 'Bank BSI',
    dueDay: 20,
    amount: 3_000_000,
    adminFee: 2_500,
    walletId: 'wallet-bca',
    reminderDaysBefore: 3,
    lastPaidPeriod: '',
    paidPeriods: [],
    isActive: true,
    note: '',
  };

  // Overdue by 4 days (today = Nov 24, due = Nov 20)
  const overdue = computeBillCycleStatus(baseBill, 2026, 10, '2026-11-24');
  assert.equal(overdue.status, 'overdue');
  assert.equal(overdue.daysDiff, -4);
  assert.equal(overdue.formattedDueDate, '20 November 2026');
  assert.equal(overdue.totalPayable, 3_002_500);

  // Due today
  const dueToday = computeBillCycleStatus(baseBill, 2026, 10, '2026-11-20');
  assert.equal(dueToday.status, 'due_today');
  assert.equal(dueToday.daysDiff, 0);

  // Upcoming 4 days
  const upcoming = computeBillCycleStatus({ ...baseBill, dueDay: 28 }, 2026, 10, '2026-11-24');
  assert.equal(upcoming.status, 'upcoming');
  assert.equal(upcoming.daysDiff, 4);

  // Paid in period
  const paid = computeBillCycleStatus(
    { ...baseBill, paidPeriods: ['2026-11'], lastPaidPeriod: '2026-11' },
    2026,
    10,
    '2026-11-24'
  );
  assert.equal(paid.status, 'paid');
  assert.equal(paid.isPaid, true);

  // Clamping day 31 in February 2026 -> Feb 28
  const febClamped = computeBillCycleStatus({ ...baseBill, dueDay: 31 }, 2026, 1, '2026-02-20');
  assert.equal(febClamped.dueDateIso, '2026-02-28');
  assert.equal(febClamped.formattedDueDate, '28 Februari 2026');
});

test('resolveSubscriptionState enforces 7-day PRO (TRIAL) validity and expiry', async () => {
  const { resolveSubscriptionState, computeSevenDayTrialExpiryIso } = await import('./subscription');

  const futureTrialExp = computeSevenDayTrialExpiryIso(Date.now());
  // Pending within 1 hour of self-registration stays Starter Free
  const pendingTrial = resolveSubscriptionState({
    profile: {
      uid: 'u-pending',
      displayName: 'User Pending',
      workspaceName: 'Centralisasi Dana & Aset',
      email: 'pending@example.com',
      reminderLeadDays: 3,
      autoReminderEnabled: false,
      plan: 'pro',
      planStatus: 'active',
      planCycle: 'trial',
      expiresAt: futureTrialExp,
      createdAt: new Date().toISOString(),
    },
    authEmail: 'pending@example.com',
    emailVerified: true,
  });
  assert.equal(pendingTrial.isPro, false);

  // Active 7-day email trial (after 1-hour pending window)
  const activeTrial = resolveSubscriptionState({
    profile: {
      uid: 'u-trial',
      displayName: 'User Baru',
      workspaceName: 'Centralisasi Dana & Aset',
      email: 'userbaru@example.com',
      reminderLeadDays: 3,
      autoReminderEnabled: false,
      plan: 'pro',
      planStatus: 'active',
      planCycle: 'trial',
      expiresAt: futureTrialExp,
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
    authEmail: 'userbaru@example.com',
    emailVerified: true,
  });
  assert.equal(activeTrial.isPro, true);
  assert.equal(activeTrial.isTrial, true);
  assert.equal(activeTrial.planCycle, 'trial');

  // Expired trial reverts to free
  const expiredTrial = resolveSubscriptionState({
    profile: {
      uid: 'u-expired',
      displayName: 'User Lama',
      workspaceName: 'Centralisasi Dana & Aset',
      email: 'userlama@example.com',
      reminderLeadDays: 3,
      autoReminderEnabled: false,
      plan: 'pro',
      planStatus: 'active',
      planCycle: 'trial',
      expiresAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
    },
    authEmail: 'userlama@example.com',
    emailVerified: true,
  });
  assert.equal(expiredTrial.isPro, false);
  assert.equal(expiredTrial.isTrial, false);
  assert.equal(expiredTrial.plan, 'free');
});

test('computeTransactionsPeriodSummary aggregates income, expenses with admin fees, and transfer fees accurately', async () => {
  const { computeTransactionsPeriodSummary } = await import('./finance');
  const summary = computeTransactionsPeriodSummary([
    { type: 'income', amount: 5_000_000, adminFee: 0 },
    { type: 'expense', amount: 1_200_000, adminFee: 2_500 },
    { type: 'transfer', amount: 1_000_000, adminFee: 6_500 },
  ]);
  assert.equal(summary.totalIncome, 5_000_000);
  assert.equal(summary.totalExpense, 1_209_000);
  assert.equal(summary.netCashflow, 3_791_000);
  assert.equal(summary.count, 3);
});

test('reorderWalletsWithinGroup and moveWalletInGroup reorder within same group while enforcing Dana Tunai -> Rekening Bank -> E-Wallet', async () => {
  const { reorderWalletsWithinGroup, moveWalletInGroup, getWalletGroupLabel } = await import('./finance');
  assert.equal(getWalletGroupLabel('cash'), 'Dana Tunai');
  assert.equal(getWalletGroupLabel('bank'), 'Rekening Bank');
  assert.equal(getWalletGroupLabel('ewallet'), 'E-Wallet');

  const wallets: Wallet[] = [
    { id: 'w-tunai-1', ownerId: 'u1', name: 'Dana Tunai', bankType: 'Tunai', balance: 500_000, isPrimary: false, colorTheme: 'gold', note: '', sortOrder: 0 },
    { id: 'w-bca', ownerId: 'u1', name: 'Bank BCA', bankType: 'BCA', balance: 5_000_000, isPrimary: true, colorTheme: 'teal', note: '', sortOrder: 0 },
    { id: 'w-mandiri', ownerId: 'u1', name: 'Bank Mandiri', bankType: 'Mandiri', balance: 3_000_000, isPrimary: false, colorTheme: 'forest', note: '', sortOrder: 1 },
    { id: 'w-bri', ownerId: 'u1', name: 'Bank BRI', bankType: 'BRI', balance: 1_000_000, isPrimary: false, colorTheme: 'slate', note: '', sortOrder: 2 },
    { id: 'w-gopay', ownerId: 'u1', name: 'GoPay', bankType: 'GoPay', balance: 750_000, isPrimary: false, colorTheme: 'teal', note: '', sortOrder: 0 },
    { id: 'w-ovo', ownerId: 'u1', name: 'OVO', bankType: 'OVO', balance: 250_000, isPrimary: false, colorTheme: 'slate', note: '', sortOrder: 1 },
  ];

  // Cross-group drag (E-Wallet onto Dana Tunai or Bank) is rejected cleanly
  const blockedCrossGroup = reorderWalletsWithinGroup(wallets, 'w-gopay', 'w-tunai-1');
  assert.deepEqual(blockedCrossGroup.map((w) => w.id), wallets.map((w) => w.id));

  // Same-group drag: move Bank BRI above Bank BCA
  const reorderedBanks = reorderWalletsWithinGroup(wallets, 'w-bri', 'w-bca');
  assert.deepEqual(
    reorderedBanks.map((w) => w.id),
    ['w-tunai-1', 'w-bri', 'w-bca', 'w-mandiri', 'w-gopay', 'w-ovo']
  );

  // Move OVO up within E-Wallet group
  const movedEwallets = moveWalletInGroup(reorderedBanks, 'w-ovo', 'up');
  assert.deepEqual(
    movedEwallets.map((w) => w.id),
    ['w-tunai-1', 'w-bri', 'w-bca', 'w-mandiri', 'w-ovo', 'w-gopay']
  );
});

test('computeWalletLedgerStats, computeNewBalanceFromOpeningBalance, and getMonthlyTransferHistory satisfy opening balance invariant', async () => {
  const {
    computeWalletLedgerStats,
    computeNewBalanceFromOpeningBalance,
    getMonthlyTransferHistory,
  } = await import('./finance');

  const bca: Wallet = {
    id: 'w-bca',
    ownerId: 'u1',
    name: 'Bank BCA',
    bankType: 'BCA',
    balance: 27_538_253,
    isPrimary: true,
    colorTheme: 'teal',
    note: '',
  };
  const goals: SavingsGoal[] = [
    {
      id: 'goal-1',
      ownerId: 'u1',
      title: 'Dana Darurat',
      description: '',
      targetAmount: 10_000_000,
      currentAmount: 4_000_000,
      targetDate: '',
      colorTheme: 'forest',
      status: 'active',
    },
  ];
  const txs: Transaction[] = [
    {
      id: 't1', ownerId: 'u1', type: 'income', amount: 43_308_564, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: 'c-inc', categoryName: 'Gaji',
      title: 'Gaji', date: '2026-11-01', time: '09:00', personName: '', place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 't2', ownerId: 'u1', type: 'expense', amount: 11_020_311, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: 'c-exp', categoryName: 'Kebutuhan Pokok',
      title: 'Belanja', date: '2026-11-05', time: '11:00', personName: '', place: '', needOrWant: 'qris', linkedLoanId: '', note: '',
    },
    {
      id: 't3', ownerId: 'u1', type: 'transfer', amount: 1_000_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: 'w-gopay', categoryId: '', categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> GoPay', date: '2026-11-12', time: '14:00', personName: '', place: '', needOrWant: 'none', linkedLoanId: '', note: 'Top up',
    },
    {
      id: 't4', ownerId: 'u1', type: 'expense', amount: 4_000_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: '', categoryId: 'goal-1', categoryName: 'Tabungan: Dana Darurat',
      title: 'Setor Dana Darurat', date: '2026-11-15', time: '15:00', personName: '', place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
    {
      id: 't5-prev', ownerId: 'u1', type: 'transfer', amount: 500_000, adminFee: 0,
      walletId: 'w-bca', toWalletId: 'w-tunai', categoryId: '', categoryName: 'Transfer Wallet',
      title: 'Transfer Okt', date: '2026-10-20', time: '10:00', personName: '', place: '', needOrWant: 'none', linkedLoanId: '', note: '',
    },
  ];

  // Excluding t5-prev from bca flow check by filtering Nov txs
  const novOnlyStats = computeWalletLedgerStats(bca, txs.slice(0, 4), goals);
  assert.equal(novOnlyStats.inflow, 43_308_564);
  assert.equal(novOnlyStats.outflow, 12_020_311);
  assert.equal(novOnlyStats.savings, 4_000_000);
  assert.equal(novOnlyStats.openingBalance, 250_000);
  assert.equal(
    novOnlyStats.openingBalance + novOnlyStats.inflow - novOnlyStats.outflow - novOnlyStats.savings,
    bca.balance
  );

  // Editing opening balance from 250_000 to 500_000 adds +250_000 to current balance
  const edited = computeNewBalanceFromOpeningBalance(bca.balance, novOnlyStats.openingBalance, 500_000);
  assert.equal(edited.isValid, true);
  assert.equal(edited.nextBalance, 27_788_253);

  // Guard against negative resulting balance when outflow exceeds inflow
  const negativeGuard = computeNewBalanceFromOpeningBalance(100_000, 400_000, 150_000);
  assert.equal(negativeGuard.isValid, false);
  assert.equal(negativeGuard.minOpeningBalance, 300_000);

  // Monthly transfer history filters strictly to Nov 2026 transfers
  const novTransfers = getMonthlyTransferHistory(txs, 2026, 10);
  assert.equal(novTransfers.length, 1);
  assert.equal(novTransfers[0].id, 't3');
});

test('getTransactionHeaderLabel uses category header and getTransactionDetailNote preserves legacy titles and notes', async () => {
  const { getTransactionHeaderLabel, getTransactionDetailNote } = await import('./finance');

  // New transaction where title mirrors category and purchase detail lives in note
  assert.equal(
    getTransactionHeaderLabel({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Belanja Kebutuhan',
    }),
    'Belanja Kebutuhan'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Belanja Kebutuhan',
      note: 'Beli susu UHT 2 kotak',
    }),
    'Beli susu UHT 2 kotak'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Belanja Kebutuhan',
      note: '',
    }),
    ''
  );

  // Legacy transaction where purchase detail was saved in title
  assert.equal(
    getTransactionHeaderLabel({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Beli susu',
    }),
    'Belanja Kebutuhan'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Beli susu',
      note: '',
    }),
    'Beli susu'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'expense',
      categoryName: 'Belanja Kebutuhan',
      title: 'Beli susu',
      note: 'Indomaret dekat rumah',
    }),
    'Beli susu — Indomaret dekat rumah'
  );

  // Transfer transaction
  assert.equal(
    getTransactionHeaderLabel({
      type: 'transfer',
      categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> GoPay',
    }),
    'Transfer Antar Akun'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'transfer',
      categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> GoPay',
      note: 'Top up bulanan',
    }),
    'Top up bulanan'
  );
  assert.equal(
    getTransactionDetailNote({
      type: 'transfer',
      categoryName: 'Transfer Wallet',
      title: 'Transfer BCA -> GoPay',
      note: '',
    }),
    ''
  );
});

test('getMonthlySavingsHistory filters monthly savings deposits, resolves goal title, and formats uppercase date headers', async () => {
  const {
    formatUppercaseShortDateID,
    getMonthlySavingsHistory,
    isSavingsDepositTransaction,
    resolveSavingsGoalTitle,
  } = await import('./finance');

  assert.equal(formatUppercaseShortDateID('2026-08-27'), '27 AGU 2026');

  const goals: SavingsGoal[] = [
    {
      id: 'goal-bali',
      ownerId: 'u1',
      title: 'Liburan ke Bali',
      description: '',
      targetAmount: 7_500_000,
      currentAmount: 1_200_000,
      targetDate: '',
      colorTheme: 'teal',
      status: 'active',
    },
    {
      id: 'goal-darurat',
      ownerId: 'u1',
      title: 'Dana Darurat',
      description: '',
      targetAmount: 15_000_000,
      currentAmount: 3_000_000,
      targetDate: '',
      colorTheme: 'forest',
      status: 'active',
    },
  ];

  const txs: Transaction[] = [
    {
      id: 'tx-bali',
      ownerId: 'u1',
      type: 'expense',
      amount: 200_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-bali',
      categoryName: 'NabungYuk!! · Liburan ke Bali',
      title: 'NabungYuk!! · Liburan ke Bali',
      date: '2026-08-27',
      time: '10:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Nabung liburan Bali',
    },
    {
      id: 'tx-darurat',
      ownerId: 'u1',
      type: 'expense',
      amount: 300_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-darurat',
      categoryName: 'NabungYuk!! · Dana Darurat',
      title: 'NabungYuk!! · Dana Darurat',
      date: '2026-08-26',
      time: '09:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: '',
    },
    {
      id: 'tx-regular-expense',
      ownerId: 'u1',
      type: 'expense',
      amount: 50_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'cat-makan',
      categoryName: 'Makan & Minum',
      title: 'Makan & Minum',
      date: '2026-08-27',
      time: '12:00',
      personName: '',
      place: 'Warung',
      needOrWant: 'qris',
      linkedLoanId: '',
      note: 'Makan siang',
    },
    {
      id: 'tx-prev-month',
      ownerId: 'u1',
      type: 'expense',
      amount: 500_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-darurat',
      categoryName: 'NabungYuk!! · Dana Darurat',
      title: 'NabungYuk!! · Dana Darurat',
      date: '2026-07-15',
      time: '08:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Setoran Juli',
    },
  ];

  assert.equal(isSavingsDepositTransaction(txs[0], goals), true);
  assert.equal(isSavingsDepositTransaction(txs[2], goals), false);
  assert.equal(
    resolveSavingsGoalTitle({ categoryId: '', categoryName: 'NabungYuk!! · Beli Laptop' }, []),
    'Beli Laptop'
  );

  const augHistory = getMonthlySavingsHistory(txs, goals, 2026, 7);
  assert.equal(augHistory.length, 2);
  assert.equal(augHistory[0].tx.id, 'tx-bali');
  assert.equal(augHistory[0].goalTitle, 'Liburan ke Bali');
  assert.equal(augHistory[0].headline, 'Nabung liburan Bali');
  assert.equal(augHistory[0].detailNote, 'Nabung liburan Bali');

  assert.equal(augHistory[1].tx.id, 'tx-darurat');
  assert.equal(augHistory[1].goalTitle, 'Dana Darurat');
  assert.equal(augHistory[1].headline, 'Setor Dana Darurat');
  assert.equal(augHistory[1].detailNote, '');
});

test('Allocated Savings Ledger preserves netWorth/totalWalletBalance and excludes savings ledger + legacy deposits from consumption metrics', async () => {
  const {
    computeBudgetProgress,
    computeMonthlyReport,
    computeNetWorth,
    computeTransactionsPeriodSummary,
    computeWalletLedgerStats,
    filterTransactionsForReportCategory,
    getMonthlySavingsHistory,
  } = await import('./finance');

  const wallets: Wallet[] = [
    {
      id: 'w-bca',
      ownerId: 'u1',
      name: 'BCA',
      bankType: 'BCA',
      balance: 15_000_000,
      isPrimary: true,
      colorTheme: 'teal',
      note: '',
    },
    {
      id: 'w-tunai',
      ownerId: 'u1',
      name: 'Dana Tunai',
      bankType: 'Dana Tunai',
      balance: 2_000_000,
      isPrimary: false,
      colorTheme: 'gold',
      note: '',
    },
  ];

  const goals: SavingsGoal[] = [
    {
      id: 'goal-1',
      ownerId: 'u1',
      title: 'Dana Darurat',
      description: '',
      targetAmount: 20_000_000,
      currentAmount: 5_000_000,
      targetDate: '2027-01-01',
      colorTheme: 'forest',
      status: 'active',
    },
    {
      id: 'goal-2',
      ownerId: 'u1',
      title: 'Umroh',
      description: '',
      targetAmount: 30_000_000,
      currentAmount: 3_000_000,
      targetDate: '2027-06-01',
      colorTheme: 'gold',
      status: 'active',
    },
  ];

  const categories: Category[] = [
    {
      id: 'cat-makan',
      ownerId: 'u1',
      name: 'Makan & Minum',
      type: 'expense',
      icon: 'utensils',
      colorTheme: 'terracotta',
      monthlyBudget: 2_000_000,
    },
    {
      id: 'cat-gaji',
      ownerId: 'u1',
      name: 'Gaji',
      type: 'income',
      icon: 'briefcase',
      colorTheme: 'forest',
      monthlyBudget: 0,
    },
  ];

  const txs: Transaction[] = [
    {
      id: 'tx-income',
      ownerId: 'u1',
      type: 'income',
      amount: 10_000_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'cat-gaji',
      categoryName: 'Gaji',
      title: 'Gaji Bulanan',
      date: '2026-11-01',
      time: '08:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: '',
    },
    {
      id: 'tx-food',
      ownerId: 'u1',
      type: 'expense',
      amount: 500_000,
      adminFee: 0,
      walletId: 'w-tunai',
      toWalletId: '',
      categoryId: 'cat-makan',
      categoryName: 'Makan & Minum',
      title: 'Makan & Minum',
      date: '2026-11-03',
      time: '12:00',
      personName: '',
      place: 'Warung',
      needOrWant: 'qris',
      linkedLoanId: '',
      note: '',
    },
    {
      id: 'tx-alloc',
      ownerId: 'u1',
      type: 'savings_allocate',
      amount: 2_000_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-1',
      categoryName: 'NabungYuk!! · Dana Darurat',
      title: 'Alokasi Dana Darurat',
      date: '2026-11-05',
      time: '09:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Sisihan gaji',
    },
    {
      id: 'tx-release',
      ownerId: 'u1',
      type: 'savings_release',
      amount: 500_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-1',
      categoryName: 'NabungYuk!! · Dana Darurat',
      title: 'Pelepasan Dana Darurat',
      date: '2026-11-08',
      time: '14:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Tarik sebagian',
    },
    {
      id: 'tx-adj-down',
      ownerId: 'u1',
      type: 'savings_adjust',
      amount: 250_000,
      adminFee: 0,
      walletId: '',
      toWalletId: '',
      categoryId: 'goal-2',
      categoryName: 'NabungYuk!! · Umroh',
      title: 'Penyesuaian Saldo (-) · Umroh',
      date: '2026-11-10',
      time: '16:00',
      personName: '',
      place: 'adjust_down',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Koreksi manual',
    },
    {
      id: 'tx-legacy-sav',
      ownerId: 'u1',
      type: 'expense',
      amount: 1_000_000,
      adminFee: 0,
      walletId: 'w-bca',
      toWalletId: '',
      categoryId: 'goal-2',
      categoryName: 'Tabungan: Umroh',
      title: 'Tabungan Umroh Lama',
      date: '2026-11-02',
      time: '10:00',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: '',
    },
  ];

  // 1. Net worth contract: totalWalletBalance === netWorth; allocated & free are broken out cleanly
  const nw = computeNetWorth(wallets, goals);
  assert.equal(nw.totalWalletBalance, 17_000_000);
  assert.equal(nw.netWorth, 17_000_000);
  assert.equal(nw.allocatedSavings, 8_000_000);
  assert.equal(nw.freeWalletBalance, 9_000_000);

  // 2. Report, budget, period summary, and drilldown exclude all 4 savings entries from consumption
  const report = computeMonthlyReport(txs, categories, 2026, 10, [], 'monthly', goals);
  assert.equal(report.totalInflow, 10_000_000);
  assert.equal(report.regularExpense, 500_000);
  assert.equal(report.totalOutflow, 500_000);
  assert.equal(report.netCashflow, 9_500_000);

  const budgets = computeBudgetProgress(txs, categories, 2026, 10, 'monthly', goals);
  assert.equal(budgets[0].spent, 500_000);

  const summary = computeTransactionsPeriodSummary(txs, goals);
  assert.equal(summary.totalIncome, 10_000_000);
  assert.equal(summary.totalExpense, 500_000);
  assert.equal(summary.netCashflow, 9_500_000);

  const drilldown = filterTransactionsForReportCategory(
    txs,
    'Tabungan: Umroh',
    'expense',
    2026,
    10,
    [],
    'monthly',
    goals
  );
  assert.equal(drilldown.length, 0);

  // 3. Wallet stats: virtual allocation & release do not reduce cash netFlow, legacy keeps savings deduction
  const bcaStats = computeWalletLedgerStats(wallets[0], txs, goals);
  assert.equal(bcaStats.inflow, 10_000_000);
  assert.equal(bcaStats.outflow, 0);
  assert.equal(bcaStats.savings, 1_000_000);
  assert.equal(bcaStats.virtualAllocated, 1_500_000);
  assert.equal(bcaStats.netFlow, 9_000_000);
  assert.equal(bcaStats.openingBalance, 6_000_000);

  // 4. Savings journal parses deposit, release, and adjust_down with signedAmount
  const history = getMonthlySavingsHistory(txs, goals, 2026, 10);
  assert.equal(history.length, 4);
  assert.equal(history[0].tx.id, 'tx-adj-down');
  assert.equal(history[0].entryKind, 'adjust_down');
  assert.equal(history[0].signedAmount, -250_000);
  assert.equal(history[1].tx.id, 'tx-release');
  assert.equal(history[1].entryKind, 'release');
  assert.equal(history[1].signedAmount, -500_000);
  assert.equal(history[2].tx.id, 'tx-alloc');
  assert.equal(history[2].entryKind, 'deposit');
  assert.equal(history[2].signedAmount, 2_000_000);
});

test('computeSavingsGoalProgress detects overdue goals and validateSavingsNominal enforces strict bounds', async () => {
  const { computeSavingsGoalProgress, MAX_KASBON_NOMINAL, validateSavingsNominal } = await import('./finance');

  const overdue = computeSavingsGoalProgress(
    { targetAmount: 5_000_000, currentAmount: 1_500_000, targetDate: '2026-10-01' },
    '2026-10-15'
  );
  assert.equal(overdue.isCompleted, false);
  assert.equal(overdue.isOverdue, true);
  assert.equal(overdue.daysRemaining, -14);

  const completedPastDate = computeSavingsGoalProgress(
    { targetAmount: 5_000_000, currentAmount: 5_000_000, targetDate: '2026-10-01' },
    '2026-10-15'
  );
  assert.equal(completedPastDate.isCompleted, true);
  assert.equal(completedPastDate.isOverdue, false);
  assert.equal(completedPastDate.daysRemaining, null);

  assert.equal(validateSavingsNominal(0).valid, false);
  assert.equal(validateSavingsNominal(0, { allowZero: true }).valid, true);
  assert.equal(validateSavingsNominal(-1000, { allowZero: true }).valid, false);
  assert.equal(validateSavingsNominal(Number.NaN).valid, false);
  assert.equal(validateSavingsNominal(MAX_KASBON_NOMINAL + 1).valid, false);
  assert.equal(validateSavingsNominal(250_000.4).sanitized, 250_000);
});

test('firestore.rules enforces Allocated Savings Ledger transaction types and Free 2-goal quota slot locks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

  assert.match(rulesText, /function isProActiveForQuota\(userId\)/);
  assert.match(rulesText, /function isValidSavingsSlot\(data, userId\)/);
  assert.match(rulesText, /function holdsActiveSavingsSlotAfter\(userId, goalId\)/);
  assert.match(rulesText, /slotId in \['slot_1', 'slot_2'\]/);
  assert.match(rulesText, /'savings_allocate'/);
  assert.match(rulesText, /'savings_release'/);
  assert.match(rulesText, /'savings_adjust'/);
});
