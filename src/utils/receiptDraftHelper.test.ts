import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchBestCategory,
  matchBestWallet,
  normalizeAiAdvisorDraft,
  normalizeReceiptAmount,
  type ReceiptCategoryLite,
  type ReceiptWalletLite,
} from './receiptDraftHelper';

const SAMPLE_WALLETS: ReceiptWalletLite[] = [
  { id: 'w-tunai', name: 'Dana Tunai', bankType: 'Tunai', isPrimary: true },
  { id: 'w-bca', name: 'BCA Utama', bankType: 'BCA' },
  { id: 'w-gopay', name: 'GoPay Harian', bankType: 'GoPay' },
  { id: 'w-ovo', name: 'OVO Cash', bankType: 'OVO' },
];

const SAMPLE_CATEGORIES: ReceiptCategoryLite[] = [
  { id: 'cat-belanja-kebutuhan', name: 'Belanja Kebutuhan', type: 'expense' },
  { id: 'cat-konsumtif-makan', name: 'Konsumtif Makan & Minum', type: 'expense' },
  { id: 'cat-etoll-bbm', name: 'e-Toll & BBM', type: 'expense' },
  { id: 'cat-langganan-app', name: 'Langganan App', type: 'expense' },
  { id: 'cat-gaji', name: 'Gaji', type: 'income' },
];

test('normalizeReceiptAmount parses Rupiah strings, shorthands, and integers accurately', () => {
  assert.equal(normalizeReceiptAmount(148500), 148500);
  assert.equal(normalizeReceiptAmount('Rp 45.500,-'), 45500);
  assert.equal(normalizeReceiptAmount('35rb'), 35000);
  assert.equal(normalizeReceiptAmount('1,5jt'), 1500000);
  assert.equal(normalizeReceiptAmount('Rp 1.250.000'), 1250000);
  assert.equal(normalizeReceiptAmount(-100), 0);
  assert.equal(normalizeReceiptAmount(''), 0);
});

test('matchBestWallet resolves explicit ID, name, QRIS/ewallet/bank keywords, and primary fallback', () => {
  assert.equal(matchBestWallet(SAMPLE_WALLETS, 'w-bca', '')?.id, 'w-bca');
  assert.equal(
    matchBestWallet(SAMPLE_WALLETS, '', 'Metode QRIS via GoPay')?.id,
    'w-gopay'
  );
  assert.equal(
    matchBestWallet(SAMPLE_WALLETS, '', '', 'Bayar pakai debit BCA di kasir')?.id,
    'w-bca'
  );
  assert.equal(
    matchBestWallet(SAMPLE_WALLETS, '', '', 'Pembayaran OVO Points/Cash')?.id,
    'w-ovo'
  );
  assert.equal(matchBestWallet(SAMPLE_WALLETS, '', '', 'tidak diketahui')?.id, 'w-tunai');
});

test('matchBestCategory infers Indonesian minimarket, coffee shop, and fuel receipts cleanly', () => {
  assert.equal(
    matchBestCategory(
      SAMPLE_CATEGORIES,
      'expense',
      '',
      '',
      'Belanja Indomaret susu UHT dan roti tawar'
    )?.id,
    'cat-belanja-kebutuhan'
  );
  assert.equal(
    matchBestCategory(
      SAMPLE_CATEGORIES,
      'expense',
      '',
      '',
      'Kopi Kenangan Mantan Oatside'
    )?.id,
    'cat-konsumtif-makan'
  );
  assert.equal(
    matchBestCategory(
      SAMPLE_CATEGORIES,
      'expense',
      '',
      '',
      'SPBU Pertamina Pertamax 5 liter'
    )?.id,
    'cat-etoll-bbm'
  );
  assert.equal(
    matchBestCategory(
      SAMPLE_CATEGORIES,
      'income',
      '',
      '',
      'Transfer masuk gaji bulanan'
    )?.id,
    'cat-gaji'
  );
});

test('normalizeAiAdvisorDraft produces clean transaction draft from noisy receipt extraction', () => {
  const normalized = normalizeAiAdvisorDraft({
    draft: {
      title: 'Belanja Indomaret (Susu, Roti, Air Mineral)',
      amount: 'Rp 64.500,-',
      type: 'expense',
      walletId: 'unknown-id',
      walletName: 'QRIS GoPay',
      categoryId: '',
      categoryName: '',
      date: '2026-11-24',
      time: '14:22',
      place: 'Indomaret Kemang',
      needOrWant: 'need',
      note: 'Susu 22rb, Roti 18.5rb, Galon 24rb (QRIS)',
    },
    wallets: SAMPLE_WALLETS,
    categories: SAMPLE_CATEGORIES,
    todayIso: '2026-11-25',
    currentTime: '10:00',
  });

  assert.ok(normalized);
  assert.equal(normalized.amount, 64500);
  assert.equal(normalized.walletId, 'w-gopay');
  assert.equal(normalized.categoryId, 'cat-belanja-kebutuhan');
  assert.equal(normalized.needOrWant, 'qris');
  assert.equal(normalized.date, '2026-11-24');
  assert.equal(normalized.time, '14:22');
});
