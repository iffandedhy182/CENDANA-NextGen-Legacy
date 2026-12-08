export interface ReceiptWalletLite {
  id: string;
  name: string;
  bankType?: string;
  balance?: number;
  isPrimary?: boolean;
}

export interface ReceiptCategoryLite {
  id: string;
  name: string;
  type: 'expense' | 'income';
}

export type NeedOrWantValue =
  | 'need'
  | 'want'
  | 'none'
  | 'qris'
  | 'virtual_account'
  | 'transfer_bank';

export interface RawAiAdvisorDraft {
  title?: unknown;
  amount?: unknown;
  type?: unknown;
  walletId?: unknown;
  walletName?: unknown;
  toWalletId?: unknown;
  toWalletName?: unknown;
  categoryId?: unknown;
  categoryName?: unknown;
  date?: unknown;
  time?: unknown;
  place?: unknown;
  needOrWant?: unknown;
  note?: unknown;
}

export interface NormalizedAiAdvisorDraft {
  title: string;
  amount: number;
  type: 'expense' | 'income' | 'transfer';
  walletId: string;
  walletName: string;
  toWalletId: string;
  toWalletName: string;
  categoryId: string;
  categoryName: string;
  date: string;
  time: string;
  place: string;
  needOrWant: NeedOrWantValue;
  note: string;
}

const WALLET_KEYWORD_GROUPS: Array<{ keywords: string[]; targets: string[] }> = [
  { keywords: ['gopay', 'go-pay', 'gojek'], targets: ['gopay', 'go-pay'] },
  { keywords: ['ovo'], targets: ['ovo'] },
  { keywords: ['dana'], targets: ['dana'] },
  { keywords: ['shopeepay', 'spay', 'shopee'], targets: ['shopeepay', 'spay'] },
  { keywords: ['spaylater', 'paylater', 'cicilan', 'kredivo', 'akulaku'], targets: ['paylater', 'spaylater', 'cicilan'] },
  { keywords: ['bca', 'mybca', 'flazz'], targets: ['bca'] },
  { keywords: ['mandiri', 'livin'], targets: ['mandiri'] },
  { keywords: ['bri', 'brimo'], targets: ['bri'] },
  { keywords: ['bni', 'wondr'], targets: ['bni'] },
  { keywords: ['seabank', 'sea bank'], targets: ['seabank'] },
  { keywords: ['jago', 'bank jago'], targets: ['jago'] },
  { keywords: ['blu', 'bca digital'], targets: ['blu'] },
  { keywords: ['tunai', 'cash', 'uang cash', 'uang tunai'], targets: ['tunai', 'cash'] },
  { keywords: ['kartu kredit', 'credit card', 'visa', 'mastercard'], targets: ['kredit', 'credit', 'cc'] },
];

const EXPENSE_CATEGORY_HINTS: Array<{ keywords: string[]; categoryTargets: string[] }> = [
  {
    keywords: ['kopi', 'coffee', 'cafe', 'kafe', 'makan', 'minum', 'resto', 'warung', 'warteg', 'bakso', 'mie', 'ayam', 'gofood', 'grabfood', 'shopeefood', 'starbucks', 'kenangan', 'fore', 'janji jiwa', 'mixue', 'nasi'],
    categoryTargets: ['makan', 'minum', 'konsumtif makan'],
  },
  {
    keywords: ['indomaret', 'alfamart', 'alfamidi', 'superindo', 'hypermart', 'transmart', 'lotte', 'familymart', 'lawson', 'circle k', 'sabun', 'beras', 'galon', 'aqua', 'minyak', 'telur', 'susu', 'belanja', 'kebutuhan', 'apotek', 'kimia farma', 'guardian', 'watson'],
    categoryTargets: ['belanja kebutuhan', 'kebutuhan'],
  },
  {
    keywords: ['pertamina', 'spbu', 'bensin', 'bbm', 'pertalite', 'pertamax', 'shell', 'toll', 'tol', 'e-toll', 'etoll', 'parkir', 'grab', 'gojek', 'maxim', 'transjakarta', 'krl', 'mrt', 'kereta', 'tiket'],
    categoryTargets: ['etoll', 'e-toll', 'bbm', 'transport'],
  },
  {
    keywords: ['listrik', 'pln', 'token', 'pdam', 'air', 'wifi', 'indihome', 'biznet', 'netflix', 'spotify', 'youtube', 'icloud', 'google one', 'langganan', 'pulsa', 'paket data', 'telkomsel', 'xl', 'indosat'],
    categoryTargets: ['langganan', 'tagihan', 'listrik', 'air'],
  },
  {
    keywords: ['top up', 'topup', 'isi saldo'],
    categoryTargets: ['top up', 'e-wallet'],
  },
  {
    keywords: ['baju', 'sepatu', 'tas', 'elektronik', 'gadget', 'tokopedia', 'shopee', 'lazada', 'uniqlo', 'zara'],
    categoryTargets: ['konsumtif barang', 'barang'],
  },
];

const INCOME_CATEGORY_HINTS: Array<{ keywords: string[]; categoryTargets: string[] }> = [
  { keywords: ['gaji', 'payroll', 'salary', 'upah'], categoryTargets: ['gaji'] },
  { keywords: ['bonus', 'thr', 'insentif', 'komisi', 'cashback', 'bunga', 'dividen'], categoryTargets: ['bonus'] },
  { keywords: ['jual', 'penjualan', 'laku', 'omzet', 'invoice'], categoryTargets: ['jual beli', 'penjualan'] },
];

export function normalizeReceiptAmount(raw: unknown): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) && raw > 0 ? Math.round(raw) : 0;
  }
  if (typeof raw !== 'string') return 0;
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return 0;

  // Handle Indonesian shorthand like "35rb", "1.5jt", "25k"
  const rbMatch = cleaned.match(/^([\d.,]+)\s*(rb|ribu|k)$/);
  if (rbMatch) {
    const val = Number(rbMatch[1].replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? Math.round(val * 1000) : 0;
  }
  const jtMatch = cleaned.match(/^([\d.,]+)\s*(jt|juta)$/);
  if (jtMatch) {
    const val = Number(jtMatch[1].replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(val) && val > 0 ? Math.round(val * 1_000_000) : 0;
  }

  // Strip currency prefix & trailing ",-", then remove thousand separators when formatted like "45.500"
  const withoutCurrency = cleaned.replace(/rp/g, '').replace(/,-$/g, '').trim();
  const idThousandPattern = /^\d{1,3}(\.\d{3})+(,\d{1,2})?$/;
  if (idThousandPattern.test(withoutCurrency)) {
    const intPart = withoutCurrency.split(',')[0].replace(/\./g, '');
    const parsed = Number(intPart);
    return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
  }

  const digitsOnly = withoutCurrency.replace(/[^\d]/g, '');
  if (!digitsOnly) return 0;
  const parsed = Number(digitsOnly);
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : 0;
}

export function matchBestWallet<T extends ReceiptWalletLite>(
  wallets: T[],
  candidateId: unknown,
  candidateName: unknown,
  hintText: string = '',
  excludeId?: string
): T | undefined {
  const pool = excludeId ? wallets.filter((w) => w.id !== excludeId) : wallets;
  if (pool.length === 0) return undefined;

  const idStr = typeof candidateId === 'string' ? candidateId.trim() : '';
  if (idStr) {
    const byId = pool.find((w) => w.id === idStr);
    if (byId) return byId;
  }

  const nameStr = typeof candidateName === 'string' ? candidateName.trim().toLowerCase() : '';
  if (nameStr) {
    const exactOrContains =
      pool.find((w) => w.name.toLowerCase() === nameStr) ||
      pool.find(
        (w) =>
          w.name.toLowerCase().includes(nameStr) ||
          nameStr.includes(w.name.toLowerCase()) ||
          (w.bankType && w.bankType.toLowerCase().includes(nameStr))
      );
    if (exactOrContains) return exactOrContains;
  }

  const combinedHint = `${nameStr} ${hintText}`.toLowerCase();
  for (const group of WALLET_KEYWORD_GROUPS) {
    if (group.keywords.some((kw) => combinedHint.includes(kw))) {
      const matched = pool.find((w) => {
        const label = `${w.name} ${w.bankType || ''}`.toLowerCase();
        return group.targets.some((t) => label.includes(t));
      });
      if (matched) return matched;
    }
  }

  if (combinedHint.includes('qris')) {
    const ewallet = pool.find((w) => {
      const label = `${w.name} ${w.bankType || ''}`.toLowerCase();
      return ['gopay', 'ovo', 'dana', 'shopeepay', 'qris'].some((t) => label.includes(t));
    });
    if (ewallet) return ewallet;
  }

  return pool.find((w) => w.isPrimary) || pool[0];
}

export function matchBestCategory<T extends ReceiptCategoryLite>(
  categories: T[],
  txType: 'expense' | 'income',
  candidateId: unknown,
  candidateName: unknown,
  hintText: string = ''
): T | undefined {
  const matchingCategories = categories.filter((c) => c.type === txType);
  const pool = matchingCategories.length > 0 ? matchingCategories : categories;
  if (pool.length === 0) return undefined;

  const idStr = typeof candidateId === 'string' ? candidateId.trim() : '';
  if (idStr) {
    const byId = pool.find((c) => c.id === idStr);
    if (byId) return byId;
  }

  const nameStr = typeof candidateName === 'string' ? candidateName.trim().toLowerCase() : '';
  if (nameStr) {
    const byName =
      pool.find((c) => c.name.toLowerCase() === nameStr) ||
      pool.find(
        (c) => c.name.toLowerCase().includes(nameStr) || nameStr.includes(c.name.toLowerCase())
      );
    if (byName) return byName;
  }

  const combinedHint = `${nameStr} ${hintText}`.toLowerCase();
  const hints = txType === 'income' ? INCOME_CATEGORY_HINTS : EXPENSE_CATEGORY_HINTS;
  for (const group of hints) {
    if (group.keywords.some((kw) => combinedHint.includes(kw))) {
      const found = pool.find((c) =>
        group.categoryTargets.some((t) => c.name.toLowerCase().includes(t))
      );
      if (found) return found;
    }
  }

  return pool[0];
}

export function normalizeAiAdvisorDraft(params: {
  draft: RawAiAdvisorDraft | null | undefined;
  wallets: ReceiptWalletLite[];
  categories: ReceiptCategoryLite[];
  todayIso: string;
  currentTime: string;
  promptText?: string;
}): NormalizedAiAdvisorDraft | undefined {
  const { draft, wallets, categories, todayIso, currentTime, promptText = '' } = params;
  if (!draft) return undefined;

  const txType: 'expense' | 'income' | 'transfer' =
    draft.type === 'income' ? 'income' : draft.type === 'transfer' ? 'transfer' : 'expense';
  const amount = normalizeReceiptAmount(draft.amount);
  if (amount <= 0) return undefined;

  const rawTitle = typeof draft.title === 'string' ? draft.title.trim() : '';
  const rawPlace = typeof draft.place === 'string' ? draft.place.trim() : '';
  const rawNote = typeof draft.note === 'string' ? draft.note.trim() : '';
  const semanticHint = `${rawTitle} ${rawPlace} ${rawNote} ${promptText}`;

  const matchedWallet = matchBestWallet(wallets, draft.walletId, draft.walletName, semanticHint);
  if (!matchedWallet) return undefined;

  const matchedToWallet =
    txType === 'transfer'
      ? matchBestWallet(
          wallets,
          draft.toWalletId,
          draft.toWalletName,
          semanticHint,
          matchedWallet.id
        )
      : undefined;

  const categoryType: 'expense' | 'income' = txType === 'income' ? 'income' : 'expense';
  const matchedCategory =
    txType === 'transfer'
      ? undefined
      : matchBestCategory(
          categories,
          categoryType,
          draft.categoryId,
          draft.categoryName,
          semanticHint
        );

  const validDate =
    typeof draft.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(draft.date.trim())
      ? draft.date.trim()
      : todayIso;
  const validTime =
    typeof draft.time === 'string' && /^\d{2}:\d{2}$/.test(draft.time.trim())
      ? draft.time.trim()
      : currentTime;

  const allowedChannels = new Set<NeedOrWantValue>([
    'need',
    'want',
    'none',
    'qris',
    'virtual_account',
    'transfer_bank',
  ]);
  const rawChannel = typeof draft.needOrWant === 'string' ? draft.needOrWant : '';
  let needOrWant: NeedOrWantValue = allowedChannels.has(rawChannel as NeedOrWantValue)
    ? (rawChannel as NeedOrWantValue)
    : 'need';
  if (semanticHint.toLowerCase().includes('qris') && needOrWant === 'need') {
    needOrWant = 'qris';
  }

  return {
    title: (rawTitle || 'Transaksi CENDANA').slice(0, 120),
    amount,
    type: txType,
    walletId: matchedWallet.id,
    walletName: matchedWallet.name,
    toWalletId: matchedToWallet?.id || '',
    toWalletName: matchedToWallet?.name || '',
    categoryId: txType === 'transfer' ? '' : matchedCategory?.id || '',
    categoryName:
      txType === 'transfer'
        ? 'Transfer Antar Wallet'
        : matchedCategory?.name || (txType === 'income' ? 'Pemasukan Lain' : 'Pengeluaran Umum'),
    date: validDate,
    time: validTime,
    place: rawPlace.slice(0, 100),
    needOrWant,
    note: rawNote.slice(0, 240),
  };
}
