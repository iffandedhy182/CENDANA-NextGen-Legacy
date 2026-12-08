import type {
  BudgetProgressItem,
  Category,
  CategoryReportItem,
  MonthlyReportSummary,
  MonthlyTrendPoint,
  NetWorthSummary,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/kasbon';

const MONTHS_ID = [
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

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const DAYS_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatRupiah(amount: number, masked = false): string {
  if (masked) return 'Rp •••••••';
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

export function formatCompactRupiah(amount: number, masked = false): string {
  if (masked) return 'Rp •••';
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  if (abs >= 1_000_000_000) {
    const val = (abs / 1_000_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp${val}M`;
  }
  if (abs >= 1_000_000) {
    const val = (abs / 1_000_000).toFixed(1).replace(/\.0$/, '').replace('.', ',');
    return `${sign}Rp${val}jt`;
  }
  if (abs >= 1_000) {
    const val = Math.round(abs / 1_000);
    return `${sign}Rp${val}rb`;
  }
  return `${sign}Rp${Math.round(abs)}`;
}

export function formatMonthYearID(year: number, monthIndex: number): string {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  return `${MONTHS_ID[safeMonth]} ${year}`;
}

export function formatShortDateID(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const monthLabel = MONTHS_SHORT_ID[m - 1] ?? '';
  return `${d} ${monthLabel} ${y}`;
}

export function formatGroupDateID(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const dateObj = new Date(Date.UTC(y, m - 1, d));
  const dayName = DAYS_ID[dateObj.getUTCDay()] ?? '';
  const monthName = MONTHS_ID[m - 1] ?? '';
  return `${dayName}, ${d} ${monthName}`;
}

export function getTodayIsoDate(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const MAX_KASBON_NOMINAL = 1_000_000_000_000;

export function validateSavingsNominal(
  amount: number,
  options?: { allowZero?: boolean; label?: string }
): { valid: boolean; sanitized: number; error?: string } {
  const label = options?.label || 'Nominal';
  if (!Number.isFinite(amount)) {
    return { valid: false, sanitized: 0, error: `${label} tidak valid.` };
  }
  const rounded = Math.round(amount);
  const minAllowed = options?.allowZero ? 0 : 1;
  if (rounded < minAllowed) {
    return {
      valid: false,
      sanitized: rounded,
      error: options?.allowZero
        ? `${label} tidak boleh bernilai negatif.`
        : `${label} harus lebih dari Rp 0.`,
    };
  }
  if (rounded > MAX_KASBON_NOMINAL) {
    return {
      valid: false,
      sanitized: rounded,
      error: `${label} melebihi batas maksimal ${formatRupiah(MAX_KASBON_NOMINAL)}.`,
    };
  }
  return { valid: true, sanitized: rounded };
}

export function isSavingsAllocationTransaction(
  tx: Pick<Transaction, 'type'>
): boolean {
  return tx.type === 'savings_allocate';
}

export function isSavingsReleaseTransaction(
  tx: Pick<Transaction, 'type'>
): boolean {
  return tx.type === 'savings_release';
}

export function isSavingsAdjustmentTransaction(
  tx: Pick<Transaction, 'type'>
): boolean {
  return tx.type === 'savings_adjust';
}

export function getSavingsAdjustmentDirection(
  tx: Pick<Transaction, 'type' | 'place' | 'title'>
): 'up' | 'down' {
  const placeLower = String(tx.place ?? '').trim().toLowerCase();
  const titleLower = String(tx.title ?? '').trim().toLowerCase();
  if (
    placeLower === 'adjust_down' ||
    placeLower === 'decrease' ||
    titleLower.includes('(-)')
  ) {
    return 'down';
  }
  return 'up';
}

export function isLegacySavingsExpenseTransaction(
  tx: Pick<Transaction, 'type' | 'categoryId' | 'categoryName'>,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): boolean {
  if (tx.type !== 'expense') return false;
  if (tx.categoryId && savingsGoals.some((g) => g.id === tx.categoryId)) {
    return true;
  }
  const catLower = String(tx.categoryName ?? '').trim().toLowerCase();
  return (
    catLower.startsWith('nabungyuk!!') ||
    catLower.startsWith('tabungan:') ||
    catLower.startsWith('nabung:') ||
    catLower.startsWith('nabung ')
  );
}

export function isSavingsTransaction(
  tx: Pick<Transaction, 'type' | 'categoryId' | 'categoryName'>,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): boolean {
  return (
    tx.type === 'savings_allocate' ||
    tx.type === 'savings_release' ||
    tx.type === 'savings_adjust' ||
    isLegacySavingsExpenseTransaction(tx, savingsGoals)
  );
}

export function computeNetWorth(
  wallets: Wallet[],
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'currentAmount'>> = []
): NetWorthSummary {
  const totalWalletBalance = wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
  const allocatedSavings = savingsGoals.reduce(
    (sum, g) => sum + Math.max(0, Math.round(Number(g.currentAmount) || 0)),
    0
  );
  return {
    totalWalletBalance,
    netWorth: totalWalletBalance,
    allocatedSavings,
    freeWalletBalance: totalWalletBalance - allocatedSavings,
  };
}

function isInMonth(isoDate: string, year: number, monthIndex: number): boolean {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3) return false;
  return parts[0] === year && parts[1] - 1 === monthIndex;
}

function matchesWalletFilter(tx: Transaction, selectedWalletIds: string[]): boolean {
  if (selectedWalletIds.length === 0) return true;
  return (
    selectedWalletIds.includes(tx.walletId) ||
    (Boolean(tx.toWalletId) && selectedWalletIds.includes(tx.toWalletId))
  );
}

export function computeBudgetProgress(
  transactions: Transaction[],
  categories: Category[],
  year: number,
  monthIndex: number,
  periodMode: 'monthly' | 'yearly' | 'all' = 'monthly',
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): BudgetProgressItem[] {
  const spentById = new Map<string, number>();
  const spentByName = new Map<string, number>();
  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;
    if (isLegacySavingsExpenseTransaction(tx, savingsGoals)) continue;
    if (periodMode === 'monthly' && !isInMonth(tx.date, year, monthIndex)) continue;
    if (periodMode === 'yearly' && !tx.date.startsWith(`${year}-`)) continue;
    const amt = Number(tx.amount) || 0;
    if (tx.categoryId) {
      spentById.set(tx.categoryId, (spentById.get(tx.categoryId) ?? 0) + amt);
    } else {
      const key = tx.categoryName.toLowerCase();
      spentByName.set(key, (spentByName.get(key) ?? 0) + amt);
    }
  }

  const budgetMultiplier = periodMode === 'yearly' ? 12 : 1;

  return categories
    .filter((c) => c.type === 'expense')
    .map((category) => {
      const spent =
        (spentById.get(category.id) ?? 0) +
        (spentByName.get(category.name.toLowerCase()) ?? 0);
      const budget =
        periodMode === 'all'
          ? 0
          : Math.max(0, Number(category.monthlyBudget) || 0) * budgetMultiplier;
      const remaining = Math.max(0, budget - spent);
      const percentUsed = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
      return {
        category,
        spent,
        budget,
        remaining,
        percentUsed,
        isOverBudget: budget > 0 && spent > budget,
      };
    })
    .sort((a, b) => b.percentUsed - a.percentUsed || b.spent - a.spent);
}

export function computeMonthlyReport(
  transactions: Transaction[],
  categories: Category[],
  year: number,
  monthIndex: number,
  selectedWalletIds: string[] = [],
  periodMode: 'monthly' | 'yearly' | 'all' = 'monthly',
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): MonthlyReportSummary {
  const budgetByName = new Map<string, number>(
    categories.map((c) => [c.name.toLowerCase(), c.monthlyBudget])
  );

  const inPeriod = transactions.filter((tx) => {
    if (!matchesWalletFilter(tx, selectedWalletIds)) return false;
    if (periodMode === 'all') return true;
    if (periodMode === 'yearly') {
      return tx.date.startsWith(`${year}-`);
    }
    return isInMonth(tx.date, year, monthIndex);
  });

  let regularIncome = 0;
  let regularExpense = 0;
  let adminFees = 0;

  const catTotals = new Map<string, { type: 'income' | 'expense'; total: number; count: number }>();

  const addCat = (name: string, type: 'income' | 'expense', amt: number) => {
    const key = `${type}:${name}`;
    const prev = catTotals.get(key) ?? { type, total: 0, count: 0 };
    catTotals.set(key, { type, total: prev.total + amt, count: prev.count + 1 });
  };

  for (const tx of inPeriod) {
    const amt = Number(tx.amount) || 0;
    const fee = Number(tx.adminFee) || 0;
    adminFees += fee;

    // Allocated Savings Ledger contract: virtual savings allocations, releases, and
    // adjustments (plus legacy NabungYuk!! deposits) are NOT consumption expenditures.
    if (isSavingsTransaction(tx, savingsGoals)) {
      continue;
    }

    if (tx.type === 'income') {
      regularIncome += amt;
      addCat(tx.categoryName || 'Pemasukan Lainnya', 'income', amt);
    } else if (tx.type === 'expense') {
      regularExpense += amt;
      addCat(tx.categoryName || 'Pengeluaran Lainnya', 'expense', amt);
    }
  }

  const totalInflow = regularIncome;
  const totalOutflow = regularExpense + adminFees;
  const netCashflow = totalInflow - totalOutflow;

  const categoryBreakdown: CategoryReportItem[] = Array.from(catTotals.entries())
    .map(([key, val]) => {
      const name = key.slice(key.indexOf(':') + 1);
      const denominator = val.type === 'income' ? totalInflow : totalOutflow;
      return {
        categoryName: name,
        type: val.type,
        total: val.total,
        count: val.count,
        budget: budgetByName.get(name.toLowerCase()) ?? 0,
        percentOfTotal: denominator > 0 ? Math.round((val.total / denominator) * 100) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // Build 6-month trend ending at (year, monthIndex)
  const sixMonthTrend: MonthlyTrendPoint[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const dt = new Date(Date.UTC(year, monthIndex - offset, 1));
    const y = dt.getUTCFullYear();
    const m = dt.getUTCMonth();
    const monthTxs = transactions.filter(
      (tx) => matchesWalletFilter(tx, selectedWalletIds) && isInMonth(tx.date, y, m)
    );
    let inflow = 0;
    let outflow = 0;
    for (const tx of monthTxs) {
      const amt = Number(tx.amount) || 0;
      outflow += Number(tx.adminFee) || 0;
      if (isSavingsTransaction(tx, savingsGoals)) {
        continue;
      }
      if (tx.type === 'income') {
        inflow += amt;
      } else if (tx.type === 'expense') {
        outflow += amt;
      }
    }
    sixMonthTrend.push({
      year: y,
      month: m,
      label: MONTHS_SHORT_ID[m],
      inflow,
      outflow,
      net: inflow - outflow,
    });
  }

  return {
    year,
    month: monthIndex,
    regularIncome,
    totalInflow,
    regularExpense,
    adminFees,
    totalOutflow,
    netCashflow,
    categoryBreakdown,
    sixMonthTrend,
  };
}

export function exportMonthlyReportCsv(
  transactions: Transaction[],
  wallets: Wallet[],
  year: number,
  monthIndex: number
): string {
  const walletMap = new Map<string, string>(wallets.map((w) => [w.id, formatWalletLabel(w.name)]));
  const rows = transactions
    .filter((tx) => isInMonth(tx.date, year, monthIndex))
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const escapeCsv = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = [
    'Tanggal',
    'Jam',
    'Jenis',
    'Judul',
    'Kategori',
    'Pihak',
    'Wallet',
    'Nominal (Rp)',
    'Biaya Admin (Rp)',
    'Catatan',
  ];

  const lines = [
    header.join(','),
    ...rows.map((tx) =>
      [
        tx.date,
        tx.time,
        tx.type,
        tx.title,
        tx.categoryName,
        tx.personName,
        walletMap.get(tx.walletId) ?? tx.walletId,
        tx.amount,
        tx.adminFee,
        tx.note,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  return lines.join('\n');
}

export function formatWalletLabel(name: string): string {
  const trimmed = String(name ?? '').trim();
  if (trimmed.toLowerCase() === 'dompet digital') return 'E-Wallet';
  if (trimmed.toLowerCase() === 'tunai') return 'Dana Tunai';
  return trimmed || 'Wallet';
}

export function formatPaymentChannelLabel(channel?: string): string {
  switch (channel) {
    case 'qris':
      return 'QRIS';
    case 'virtual_account':
      return 'Virtual Account';
    case 'transfer_bank':
      return 'Transfer Bank';
    default:
      return '';
  }
}

export function isDirectTransferExpense(tx: Pick<Transaction, 'type' | 'categoryId' | 'categoryName'>): boolean {
  if (tx.type !== 'expense') return false;
  if (tx.categoryId === '__direct_transfer__') return true;
  const cat = String(tx.categoryName ?? '').toLowerCase();
  return cat.includes('transfer direct') || cat.includes('direct transfer');
}

export interface SavingsGoalProgress {
  percent: number;
  remaining: number;
  isCompleted: boolean;
  isOverdue: boolean;
  daysRemaining: number | null;
  monthsRemaining: number | null;
  suggestedMonthly: number | null;
}

export function computeSavingsGoalProgress(
  goal: Pick<SavingsGoal, 'targetAmount' | 'currentAmount' | 'targetDate'>,
  todayIso: string
): SavingsGoalProgress {
  const target = Math.max(1, Number(goal.targetAmount) || 0);
  const current = Math.max(0, Number(goal.currentAmount) || 0);
  const remaining = Math.max(0, target - current);
  const percent = Math.min(100, Math.round((current / target) * 100));
  const isCompleted = current >= target;

  let isOverdue = false;
  let daysRemaining: number | null = null;
  let monthsRemaining: number | null = null;
  let suggestedMonthly: number | null = null;

  if (!isCompleted && goal.targetDate) {
    const tParts = goal.targetDate.split('-').map(Number);
    const nParts = todayIso.split('-').map(Number);
    if (
      tParts.length === 3 &&
      nParts.length === 3 &&
      !tParts.some(Number.isNaN) &&
      !nParts.some(Number.isNaN)
    ) {
      const targetUtc = Date.UTC(tParts[0], tParts[1] - 1, tParts[2]);
      const todayUtc = Date.UTC(nParts[0], nParts[1] - 1, nParts[2]);
      daysRemaining = Math.round((targetUtc - todayUtc) / 86_400_000);
      isOverdue = daysRemaining < 0;
      const diffMonths = (tParts[0] - nParts[0]) * 12 + (tParts[1] - nParts[1]);
      monthsRemaining = Math.max(1, diffMonths);
      suggestedMonthly = Math.ceil(remaining / monthsRemaining);
    }
  }

  return {
    percent,
    remaining,
    isCompleted,
    isOverdue,
    daysRemaining,
    monthsRemaining,
    suggestedMonthly,
  };
}

export function filterTransactionsForReportCategory(
  transactions: Transaction[],
  categoryName: string,
  type: 'income' | 'expense',
  year: number,
  monthIndex: number,
  selectedWalletIds: string[] = [],
  periodMode: 'monthly' | 'yearly' | 'all' = 'monthly',
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): Transaction[] {
  const targetName = categoryName.trim().toLowerCase();
  return transactions
    .filter((tx) => {
      if (tx.type !== type) return false;
      if (isSavingsTransaction(tx, savingsGoals)) return false;
      if (!matchesWalletFilter(tx, selectedWalletIds)) return false;
      if (periodMode === 'yearly' && !tx.date.startsWith(`${year}-`)) return false;
      if (periodMode === 'monthly' && !isInMonth(tx.date, year, monthIndex)) return false;
      const effectiveName = (
        tx.categoryName || (type === 'income' ? 'Pemasukan Lainnya' : 'Pengeluaran Lainnya')
      )
        .trim()
        .toLowerCase();
      return effectiveName === targetName;
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
}

export function clampString(value: string, maxLength: number): string {
  return String(value ?? '').trim().slice(0, maxLength);
}

export function sortCategoriesByOrder(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => {
    const orderA = typeof a.sortOrder === 'number' && Number.isFinite(a.sortOrder)
      ? a.sortOrder
      : Number.MAX_SAFE_INTEGER;
    const orderB = typeof b.sortOrder === 'number' && Number.isFinite(b.sortOrder)
      ? b.sortOrder
      : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });
}

export function reorderCategoriesByType(
  allCategories: Category[],
  type: 'expense' | 'income',
  draggedId: string,
  targetId: string
): Category[] {
  if (!draggedId || !targetId || draggedId === targetId) return allCategories;

  const sameType = sortCategoriesByOrder(allCategories.filter((c) => c.type === type));
  const otherType = allCategories.filter((c) => c.type !== type);

  const fromIndex = sameType.findIndex((c) => c.id === draggedId);
  const toIndex = sameType.findIndex((c) => c.id === targetId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return allCategories;
  }

  const nextSameType = [...sameType];
  const [moved] = nextSameType.splice(fromIndex, 1);
  nextSameType.splice(toIndex, 0, moved);

  const normalized = nextSameType.map((cat, idx) => ({
    ...cat,
    sortOrder: idx,
  }));

  return type === 'expense' ? [...normalized, ...otherType] : [...otherType, ...normalized];
}

export type WalletCategoryGroup = 'cash' | 'bank' | 'ewallet';

const WALLET_GROUP_ORDER: Record<WalletCategoryGroup, number> = {
  cash: 0,
  bank: 1,
  ewallet: 2,
};

const EWALLET_KEYWORDS = [
  'gopay',
  'ovo',
  'shopeepay',
  'spay',
  'linkaja',
  'isaku',
  'sakuku',
  'e-wallet',
  'ewallet',
  'dompet digital',
];

const CASH_KEYWORDS = ['dana tunai', 'tunai', 'cash'];

export function getWalletCategoryGroup(
  wallet: Pick<Wallet, 'name' | 'bankType'>
): WalletCategoryGroup {
  const bankTypeLower = String(wallet.bankType ?? '').trim().toLowerCase();
  const nameLower = String(wallet.name ?? '').trim().toLowerCase();
  const combined = `${bankTypeLower} ${nameLower}`;

  // Check Dana Tunai / Cash FIRST so "Dana Tunai" never collides with DANA e-wallet
  if (
    CASH_KEYWORDS.some(
      (kw) => bankTypeLower === kw || nameLower === kw || combined.includes(kw)
    )
  ) {
    return 'cash';
  }

  // Check E-Wallet (exact "dana" match or known e-wallet keywords)
  if (
    bankTypeLower === 'dana' ||
    nameLower === 'dana' ||
    EWALLET_KEYWORDS.some((kw) => combined.includes(kw))
  ) {
    return 'ewallet';
  }

  // Everything else defaults to Bank (BCA, Mandiri, BRI, BNI, BSI, Jago, SeaBank, etc.)
  return 'bank';
}

export function getWalletGroupLabel(group: WalletCategoryGroup): string {
  switch (group) {
    case 'cash':
      return 'Dana Tunai';
    case 'bank':
      return 'Rekening Bank';
    case 'ewallet':
      return 'E-Wallet';
  }
}

export function sortWalletsByGroup(wallets: Wallet[]): Wallet[] {
  return [...wallets].sort((a, b) => {
    const groupDiff =
      WALLET_GROUP_ORDER[getWalletCategoryGroup(a)] -
      WALLET_GROUP_ORDER[getWalletCategoryGroup(b)];
    if (groupDiff !== 0) return groupDiff;
    const orderA =
      typeof a.sortOrder === 'number' && Number.isFinite(a.sortOrder)
        ? a.sortOrder
        : Number.MAX_SAFE_INTEGER;
    const orderB =
      typeof b.sortOrder === 'number' && Number.isFinite(b.sortOrder)
        ? b.sortOrder
        : Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    const primaryDiff = Number(b.isPrimary) - Number(a.isPrimary);
    if (primaryDiff !== 0) return primaryDiff;
    return formatWalletLabel(a.name).localeCompare(formatWalletLabel(b.name), 'id');
  });
}

export function reorderWalletsWithinGroup(
  allWallets: Wallet[],
  draggedId: string,
  targetId: string
): Wallet[] {
  if (!draggedId || !targetId || draggedId === targetId) return allWallets;

  const dragged = allWallets.find((w) => w.id === draggedId);
  const target = allWallets.find((w) => w.id === targetId);
  if (!dragged || !target) return allWallets;

  const group = getWalletCategoryGroup(dragged);
  if (getWalletCategoryGroup(target) !== group) {
    // Strictly preserve group order: Dana Tunai -> Rekening Bank -> E-Wallet
    return allWallets;
  }

  const sortedAll = sortWalletsByGroup(allWallets);
  const sameGroup = sortedAll.filter((w) => getWalletCategoryGroup(w) === group);
  const fromIndex = sameGroup.findIndex((w) => w.id === draggedId);
  const toIndex = sameGroup.findIndex((w) => w.id === targetId);
  if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) {
    return allWallets;
  }

  const nextSameGroup = [...sameGroup];
  const [moved] = nextSameGroup.splice(fromIndex, 1);
  nextSameGroup.splice(toIndex, 0, moved);

  const nextOrderById = new Map<string, number>(
    nextSameGroup.map((w, idx) => [w.id, idx])
  );

  return sortWalletsByGroup(
    allWallets.map((w) =>
      nextOrderById.has(w.id)
        ? { ...w, sortOrder: nextOrderById.get(w.id)! }
        : w
    )
  );
}

export function moveWalletInGroup(
  allWallets: Wallet[],
  walletId: string,
  direction: 'up' | 'down'
): Wallet[] {
  const wallet = allWallets.find((w) => w.id === walletId);
  if (!wallet) return allWallets;
  const group = getWalletCategoryGroup(wallet);
  const sameGroup = sortWalletsByGroup(allWallets).filter(
    (w) => getWalletCategoryGroup(w) === group
  );
  const idx = sameGroup.findIndex((w) => w.id === walletId);
  if (idx === -1) return allWallets;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= sameGroup.length) return allWallets;
  return reorderWalletsWithinGroup(allWallets, walletId, sameGroup[targetIdx].id);
}

export interface WalletLedgerStats {
  currentBalance: number;
  openingBalance: number;
  inflow: number;
  outflow: number;
  savings: number;
  netFlow: number;
  virtualAllocated?: number;
}

export function computeWalletLedgerStats(
  wallet: Pick<Wallet, 'id' | 'balance'>,
  transactions: ReadonlyArray<
    Pick<
      Transaction,
      'type' | 'amount' | 'adminFee' | 'walletId' | 'toWalletId' | 'categoryId' | 'categoryName'
    >
  >,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): WalletLedgerStats {
  let inflow = 0;
  let outflow = 0;
  let savings = 0;
  let virtualAllocated = 0;

  for (const tx of transactions) {
    const amount = Math.max(0, Math.round(Number(tx.amount) || 0));
    const fee = Math.max(0, Math.round(Number(tx.adminFee) || 0));

    if (tx.type === 'income' && tx.walletId === wallet.id) {
      inflow += amount;
    } else if (tx.type === 'expense' && tx.walletId === wallet.id) {
      if (isLegacySavingsExpenseTransaction(tx, savingsGoals)) {
        // Legacy NabungYuk!! deposits physically deducted wallet.balance prior to IMP-02.11B
        savings += amount;
        outflow += fee;
      } else {
        outflow += amount + fee;
      }
    } else if (tx.type === 'savings_allocate' && tx.walletId === wallet.id) {
      // Allocated Savings Ledger: virtual allocation does NOT deduct wallet.balance
      virtualAllocated += amount;
      outflow += fee;
    } else if (tx.type === 'savings_release' && tx.walletId === wallet.id) {
      // Release returns virtual allocation back to free pool without inflating wallet.balance
      virtualAllocated -= amount;
      outflow += fee;
    } else if (tx.type === 'transfer') {
      if (tx.walletId === wallet.id) {
        outflow += amount + fee;
      }
      if (tx.toWalletId === wallet.id) {
        inflow += amount;
      }
    }
  }

  const currentBalance = Math.round(Number(wallet.balance) || 0);
  const netFlow = inflow - outflow - savings;
  const openingBalance = currentBalance - netFlow;

  return {
    currentBalance,
    openingBalance,
    inflow,
    outflow,
    savings,
    netFlow,
    virtualAllocated: Math.max(0, virtualAllocated),
  };
}

export function computeNewBalanceFromOpeningBalance(
  currentBalance: number,
  currentOpeningBalance: number,
  newOpeningBalance: number
): { nextBalance: number; isValid: boolean; minOpeningBalance: number } {
  const safeNewOpening = Math.max(0, Math.round(Number(newOpeningBalance) || 0));
  const netFlow = Math.round(currentBalance) - Math.round(currentOpeningBalance);
  const nextBalance = Math.round(safeNewOpening + netFlow);
  const minOpeningBalance = netFlow < 0 ? Math.abs(netFlow) : 0;
  return {
    nextBalance,
    isValid: nextBalance >= 0 && nextBalance <= 1_000_000_000_000,
    minOpeningBalance,
  };
}

export function getMonthlyTransferHistory(
  transactions: ReadonlyArray<Transaction>,
  year: number,
  monthIndex: number
): Transaction[] {
  return transactions
    .filter((tx) => tx.type === 'transfer' && isInMonth(tx.date, year, monthIndex))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.time || '').localeCompare(a.time || '') ||
        b.id.localeCompare(a.id)
    );
}

export type BillStatusType = 'paid' | 'overdue' | 'due_today' | 'upcoming';

export interface BillCycleEvaluation {
  periodKey: string; // YYYY-MM
  dueDateIso: string; // YYYY-MM-DD (clamped to month's last day)
  formattedDueDate: string; // e.g. "20 November 2026"
  status: BillStatusType;
  daysDiff: number; // positive = days remaining, negative = days overdue, 0 = today
  totalPayable: number; // amount + adminFee
  isPaid: boolean;
}

export function getPeriodKey(year: number, monthIndex: number): string {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  return `${year}-${String(safeMonth + 1).padStart(2, '0')}`;
}

export function computeBillCycleStatus(
  bill: Pick<RecurringBill, 'dueDay' | 'amount' | 'adminFee' | 'paidPeriods' | 'lastPaidPeriod'>,
  year: number,
  monthIndex: number,
  todayIso: string
): BillCycleEvaluation {
  const safeMonth = ((monthIndex % 12) + 12) % 12;
  const periodKey = getPeriodKey(year, safeMonth);
  const daysInMonth = new Date(Date.UTC(year, safeMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.max(1, Math.min(daysInMonth, Math.round(bill.dueDay || 1)));
  const dueDateIso = `${year}-${String(safeMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
  const formattedDueDate = `${clampedDay} ${MONTHS_ID[safeMonth]} ${year}`;
  const totalPayable = Math.max(0, Math.round(bill.amount || 0)) + Math.max(0, Math.round(bill.adminFee || 0));

  const paidList = Array.isArray(bill.paidPeriods) ? bill.paidPeriods : [];
  const isPaid = paidList.includes(periodKey) || bill.lastPaidPeriod === periodKey;

  const dueUtc = Date.UTC(year, safeMonth, clampedDay);
  const tParts = todayIso.split('-').map(Number);
  const todayUtc =
    tParts.length === 3 && !tParts.some(Number.isNaN)
      ? Date.UTC(tParts[0], tParts[1] - 1, tParts[2])
      : Date.UTC(year, safeMonth, clampedDay);
  const daysDiff = Math.round((dueUtc - todayUtc) / 86_400_000);

  let status: BillStatusType;
  if (isPaid) {
    status = 'paid';
  } else if (daysDiff < 0) {
    status = 'overdue';
  } else if (daysDiff === 0) {
    status = 'due_today';
  } else {
    status = 'upcoming';
  }

  return {
    periodKey,
    dueDateIso,
    formattedDueDate,
    status,
    daysDiff,
    totalPayable,
    isPaid,
  };
}

export interface TransactionsPeriodSummary {
  totalIncome: number;
  totalExpense: number;
  netCashflow: number;
  count: number;
}

export function computeTransactionsPeriodSummary(
  transactions: ReadonlyArray<
    Pick<Transaction, 'type' | 'amount' | 'adminFee'> &
      Partial<Pick<Transaction, 'categoryId' | 'categoryName'>>
  >,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): TransactionsPeriodSummary {
  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    const amount = Math.max(0, Number(tx.amount) || 0);
    const fee = Math.max(0, Number(tx.adminFee) || 0);
    if (
      isSavingsTransaction(
        {
          type: tx.type,
          categoryId: tx.categoryId || '',
          categoryName: tx.categoryName || '',
        },
        savingsGoals
      )
    ) {
      totalExpense += fee;
      continue;
    }
    if (tx.type === 'income') {
      totalIncome += amount;
    } else if (tx.type === 'expense') {
      totalExpense += amount + fee;
    } else if (tx.type === 'transfer') {
      totalExpense += fee;
    }
  }

  return {
    totalIncome,
    totalExpense,
    netCashflow: totalIncome - totalExpense,
    count: transactions.length,
  };
}

export function getTimeGreeting(now: Date = new Date()): string {
  const hour = now.getHours();
  if (hour >= 3 && hour < 11) {
    return 'pagi';
  }
  if (hour >= 11 && hour < 15) {
    return 'siang';
  }
  if (hour >= 15 && hour < 18) {
    return 'sore';
  }
  return 'malam';
}

export function getTransactionHeaderLabel(
  tx: Pick<Transaction, 'type' | 'categoryName' | 'title'>
): string {
  if (tx.type === 'transfer') {
    return 'Transfer Antar Akun';
  }
  const cat = String(tx.categoryName ?? '').trim();
  if (cat) return cat;
  const fallbackTitle = String(tx.title ?? '').trim();
  if (fallbackTitle) return fallbackTitle;
  if (tx.type === 'savings_allocate') return 'Alokasi Tabungan';
  if (tx.type === 'savings_release') return 'Penarikan Tabungan';
  if (tx.type === 'savings_adjust') return 'Penyesuaian Saldo Tabungan';
  return tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran';
}

export function getTransactionDetailNote(
  tx: Pick<Transaction, 'type' | 'categoryName' | 'title' | 'note'>
): string {
  const rawNote = String(tx.note ?? '').trim();
  const rawTitle = String(tx.title ?? '').trim();
  const rawCategory = String(tx.categoryName ?? '').trim();

  if (tx.type === 'transfer') {
    return rawNote;
  }

  const titleDiffersFromCategory =
    Boolean(rawTitle) &&
    rawTitle.toLowerCase() !== rawCategory.toLowerCase() &&
    !rawTitle.toLowerCase().startsWith('transfer ') &&
    !rawTitle.toLowerCase().startsWith('nabung:') &&
    !rawTitle.toLowerCase().startsWith('penyesuaian saldo') &&
    !rawTitle.toLowerCase().startsWith('pelepasan dana');

  if (rawNote) {
    if (
      titleDiffersFromCategory &&
      !rawNote.toLowerCase().includes(rawTitle.toLowerCase())
    ) {
      return `${rawTitle} — ${rawNote}`;
    }
    return rawNote;
  }

  return titleDiffersFromCategory ? rawTitle : '';
}

export function formatUppercaseShortDateID(isoDate: string): string {
  return formatShortDateID(isoDate).toUpperCase();
}

export function isSavingsDepositTransaction(
  tx: Pick<Transaction, 'type' | 'categoryId' | 'categoryName'>,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id'>> = []
): boolean {
  if (tx.type === 'savings_allocate') return true;
  return isLegacySavingsExpenseTransaction(tx, savingsGoals);
}

export function resolveSavingsGoalTitle(
  tx: Pick<Transaction, 'categoryId' | 'categoryName'>,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id' | 'title'>> = []
): string {
  if (tx.categoryId) {
    const matched = savingsGoals.find((g) => g.id === tx.categoryId);
    if (matched && matched.title.trim()) {
      return matched.title.trim();
    }
  }
  const raw = String(tx.categoryName ?? '').trim();
  const stripped = raw
    .replace(/^nabungyuk!!\s*[·:\-–—]?\s*/i, '')
    .replace(/^tabungan\s*[:\-–—]?\s*/i, '')
    .replace(/^nabung\s*[:\-–—]?\s*/i, '')
    .trim();
  return stripped || 'Tabungan';
}

export type SavingsHistoryEntryKind = 'deposit' | 'release' | 'adjust_up' | 'adjust_down';

export interface SavingsHistoryEntry {
  tx: Transaction;
  entryKind: SavingsHistoryEntryKind;
  signedAmount: number;
  goalTitle: string;
  headline: string;
  detailNote: string;
}

export function getMonthlySavingsHistory(
  transactions: ReadonlyArray<Transaction>,
  savingsGoals: ReadonlyArray<Pick<SavingsGoal, 'id' | 'title'>>,
  year: number,
  monthIndex: number
): SavingsHistoryEntry[] {
  return transactions
    .filter(
      (tx) =>
        isInMonth(tx.date, year, monthIndex) &&
        isSavingsTransaction(tx, savingsGoals)
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        (b.time || '').localeCompare(a.time || '') ||
        b.id.localeCompare(a.id)
    )
    .map((tx) => {
      const goalTitle = resolveSavingsGoalTitle(tx, savingsGoals);
      const detailNote = getTransactionDetailNote(tx);
      const amt = Math.max(0, Math.round(Number(tx.amount) || 0));

      let entryKind: SavingsHistoryEntryKind = 'deposit';
      let signedAmount = amt;
      let defaultHeadline = `Setor ${goalTitle}`;

      if (tx.type === 'savings_release') {
        entryKind = 'release';
        signedAmount = -amt;
        defaultHeadline = `Tarik Dana ${goalTitle}`;
      } else if (tx.type === 'savings_adjust') {
        const dir = getSavingsAdjustmentDirection(tx);
        entryKind = dir === 'down' ? 'adjust_down' : 'adjust_up';
        signedAmount = dir === 'down' ? -amt : amt;
        defaultHeadline = `Penyesuaian Saldo ${goalTitle}`;
      } else if (tx.type === 'savings_allocate') {
        entryKind = 'deposit';
        signedAmount = amt;
        defaultHeadline = `Alokasi ${goalTitle}`;
      }

      const headline = detailNote || defaultHeadline;
      return {
        tx,
        entryKind,
        signedAmount,
        goalTitle,
        headline,
        detailNote,
      };
    });
}

export function getBalanceTrendHexColor(balance: number): string {
  if (balance > 10_000_000) return '#10B981'; // Emerald positive
  if (balance > 0) return '#34D399'; // Mint green
  if (balance === 0) return '#C8AD7F'; // Warm gold
  if (balance >= -5_000_000) return '#F59E0B'; // Amber warning
  return '#EF4444'; // Red alert / negative
}






