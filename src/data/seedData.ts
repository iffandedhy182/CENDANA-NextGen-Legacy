import type { Category, RecurringBill, SavingsGoal, Transaction, Wallet, WalletColorTheme } from '../types/kasbon';
import { DEFAULT_AVATAR_ID } from '../config/avatars';

export interface BankCatalogItem {
  id: string;
  name: string;
  shortLabel: string;
  bgColor: string;
  textColor: string;
  colorTheme: WalletColorTheme;
  logoUrl?: string;
  category?: 'cash' | 'bank' | 'ewallet' | 'credit_paylater';
}

export const BANK_CATALOG: BankCatalogItem[] = [
  { id: 'tunai', name: 'Dana Tunai', shortLabel: 'Dana Tunai', bgColor: '#C8AD7F', textColor: '#FFFFFF', colorTheme: 'gold', category: 'cash' },
  { id: 'bca', name: 'BCA', shortLabel: 'BCA', bgColor: '#0060AF', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bca.png', category: 'bank' },
  { id: 'mandiri', name: 'Mandiri', shortLabel: 'Mandiri', bgColor: '#F4F7FA', textColor: '#003D79', colorTheme: 'teal', logoUrl: '/assets/banks/mandiri.png', category: 'bank' },
  { id: 'bri', name: 'BRI', shortLabel: 'BRI', bgColor: '#00529C', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bri.png', category: 'bank' },
  { id: 'bni', name: 'BNI', shortLabel: 'BNI', bgColor: '#005E6A', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bni.png', category: 'bank' },
  { id: 'blu', name: 'blu by BCA', shortLabel: 'blu', bgColor: '#00AED6', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/blu.svg', category: 'bank' },
  { id: 'bsi', name: 'BSI', shortLabel: 'BSI', bgColor: '#008B74', textColor: '#FFFFFF', colorTheme: 'forest', logoUrl: '/assets/banks/bsi.png', category: 'bank' },
  { id: 'jago', name: 'Jago', shortLabel: 'Jago', bgColor: '#9C5B00', textColor: '#FFFFFF', colorTheme: 'tan', logoUrl: '/assets/banks/jago.png', category: 'bank' },
  { id: 'seabank', name: 'SeaBank', shortLabel: 'Sea', bgColor: '#EA6B1F', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/seabank.png', category: 'bank' },
  { id: 'gopay', name: 'GoPay', shortLabel: 'GoPay', bgColor: '#00AED6', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/gopay.png', category: 'ewallet' },
  { id: 'ovo', name: 'OVO', shortLabel: 'OVO', bgColor: '#4C3494', textColor: '#FFFFFF', colorTheme: 'slate', logoUrl: '/assets/banks/ovo.png', category: 'ewallet' },
  { id: 'dana', name: 'DANA', shortLabel: 'DANA', bgColor: '#118EEA', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/dana.png', category: 'ewallet' },
  { id: 'shopeepay', name: 'ShopeePay', shortLabel: 'SPay', bgColor: '#EE4D2D', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/shopeepay.png', category: 'ewallet' },
  { id: 'spaylater', name: 'SPaylater', shortLabel: 'SPayLater', bgColor: '#EE4D2D', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/spaylater.svg', category: 'credit_paylater' },
  { id: 'gopaylater', name: 'GoPayLater', shortLabel: 'GoPayLater', bgColor: '#0081A0', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/gopaylater.svg', category: 'credit_paylater' },
  { id: 'kredivo', name: 'Kredivo', shortLabel: 'Kredivo', bgColor: '#F37021', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/kredivo.svg', category: 'credit_paylater' },
  { id: 'akulaku', name: 'Akulaku', shortLabel: 'Akulaku', bgColor: '#E52D27', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/akulaku.svg', category: 'credit_paylater' },
  { id: 'indodana', name: 'Indodana PayLater', shortLabel: 'Indodana', bgColor: '#0091FF', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/indodana.svg', category: 'credit_paylater' },
  { id: 'kartu-kredit-bca', name: 'Kartu Kredit BCA', shortLabel: 'CC BCA', bgColor: '#0060AF', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bca.png', category: 'credit_paylater' },
  { id: 'kartu-kredit-mandiri', name: 'Kartu Kredit Mandiri', shortLabel: 'CC Mandiri', bgColor: '#003D79', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/mandiri.png', category: 'credit_paylater' },
  { id: 'kartu-kredit-bri', name: 'Kartu Kredit BRI', shortLabel: 'CC BRI', bgColor: '#00529C', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bri.png', category: 'credit_paylater' },
  { id: 'kartu-kredit-bni', name: 'Kartu Kredit BNI', shortLabel: 'CC BNI', bgColor: '#005E6A', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/bni.png', category: 'credit_paylater' },
  { id: 'kartu-kredit-cimb', name: 'Kartu Kredit CIMB', shortLabel: 'CC CIMB', bgColor: '#790008', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/cimb.png', category: 'credit_paylater' },
];

export const POPULAR_BANK_RECOMMENDATIONS: BankCatalogItem[] = [
  { id: 'cimb', name: 'CIMB Niaga', shortLabel: 'CIMB', bgColor: '#790008', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/cimb.png', category: 'bank' },
  { id: 'permata', name: 'PermataBank', shortLabel: 'Permata', bgColor: '#0064FF', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/permata.png', category: 'bank' },
  { id: 'danamon', name: 'Danamon', shortLabel: 'Danamon', bgColor: '#EF9826', textColor: '#FFFFFF', colorTheme: 'tan', logoUrl: '/assets/banks/danamon.png', category: 'bank' },
  { id: 'btn', name: 'BTN', shortLabel: 'BTN', bgColor: '#125EFA', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/btn.png', category: 'bank' },
  { id: 'ocbc', name: 'OCBC', shortLabel: 'OCBC', bgColor: '#EE2722', textColor: '#FFFFFF', colorTheme: 'terracotta', logoUrl: '/assets/banks/ocbc.png', category: 'bank' },
  { id: 'jenius', name: 'Jenius', shortLabel: 'Jenius', bgColor: '#00A8E8', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/jenius.svg', category: 'bank' },
  { id: 'neobank', name: 'Bank Neo Commerce', shortLabel: 'Neobank', bgColor: '#F59E0B', textColor: '#1F1D18', colorTheme: 'gold', logoUrl: '/assets/banks/neobank.png', category: 'bank' },
  { id: 'maybank', name: 'Maybank', shortLabel: 'Maybank', bgColor: '#FFC600', textColor: '#1F1D18', colorTheme: 'gold', logoUrl: '/assets/banks/maybank.png', category: 'bank' },
  { id: 'mega', name: 'Bank Mega', shortLabel: 'Mega', bgColor: '#F59E0B', textColor: '#1F1D18', colorTheme: 'tan', logoUrl: '/assets/banks/mega.png', category: 'bank' },
  { id: 'panin', name: 'Panin Bank', shortLabel: 'Panin', bgColor: '#005EB8', textColor: '#FFFFFF', colorTheme: 'teal', logoUrl: '/assets/banks/panin.png', category: 'bank' },
  { id: 'muamalat', name: 'Bank Muamalat', shortLabel: 'Muamalat', bgColor: '#4F2D7F', textColor: '#FFFFFF', colorTheme: 'slate', logoUrl: '/assets/banks/muamalat.png', category: 'bank' },
  { id: 'allo', name: 'Allo Bank', shortLabel: 'Allo', bgColor: '#FFA800', textColor: '#1F1D18', colorTheme: 'gold', logoUrl: '/assets/banks/allo.png', category: 'bank' },
];

export const ALL_BANK_CATALOG: BankCatalogItem[] = [
  ...BANK_CATALOG,
  ...POPULAR_BANK_RECOMMENDATIONS,
];

export function createInitialWallets(ownerId: string): Wallet[] {
  return [
    {
      id: 'wallet-tunai',
      ownerId,
      name: 'Dana Tunai',
      bankType: 'Dana Tunai',
      balance: 0,
      isPrimary: true,
      colorTheme: 'gold',
      note: 'Kas operasional harian dompet',
    },
    {
      id: 'wallet-bca',
      ownerId,
      name: 'BCA Utama',
      bankType: 'BCA',
      balance: 0,
      isPrimary: false,
      colorTheme: 'teal',
      note: 'Rekening gaji & tabungan utama',
    },
    {
      id: 'wallet-ewallet',
      ownerId,
      name: 'E-Wallet',
      bankType: 'GoPay',
      balance: 0,
      isPrimary: false,
      colorTheme: 'tan',
      note: 'GoPay & QRIS belanja cepat',
    },
  ];
}

export const LEGACY_SEED_CATEGORY_NAMES: Record<string, string> = {
  'cat-kebutuhan': 'Kebutuhan Pokok',
  'cat-makan': 'Makan & Minum',
  'cat-transport': 'Transportasi',
  'cat-listrik': 'Listrik & Internet',
  'cat-air': 'Air & Rumah',
  'cat-langganan': 'Langganan & Hiburan',
};

export function createInitialCategories(ownerId: string): Category[] {
  return [
    { id: 'cat-gaji', ownerId, name: 'Gaji Bulanan', type: 'income', icon: 'briefcase', colorTheme: 'forest', monthlyBudget: 0, sortOrder: 0 },
    { id: 'cat-bonus', ownerId, name: 'Bonus & Usaha', type: 'income', icon: 'trending-up', colorTheme: 'gold', monthlyBudget: 0, sortOrder: 1 },
    { id: 'cat-belanja-kebutuhan', ownerId, name: 'Belanja Kebutuhan', type: 'expense', icon: 'shopping-bag', colorTheme: 'forest', monthlyBudget: 0, sortOrder: 0 },
    { id: 'cat-konsumtif-makan', ownerId, name: 'Konsumtif Makan & Minum', type: 'expense', icon: 'utensils', colorTheme: 'terracotta', monthlyBudget: 0, sortOrder: 1 },
    { id: 'cat-transport', ownerId, name: 'Transportasi & BBM', type: 'expense', icon: 'car', colorTheme: 'teal', monthlyBudget: 0, sortOrder: 2 },
    { id: 'cat-tagihan', ownerId, name: 'Tagihan & Utilitas', type: 'expense', icon: 'zap', colorTheme: 'tan', monthlyBudget: 0, sortOrder: 3 },
    { id: 'cat-topup-ewallet', ownerId, name: 'Top Up E-Wallet', type: 'expense', icon: 'wallet', colorTheme: 'slate', monthlyBudget: 0, sortOrder: 4 },
  ];
}

export function createInitialSavingsGoals(ownerId: string): SavingsGoal[] {
  return [
    {
      id: 'goal-darurat',
      ownerId,
      title: 'Dana Darurat Keluarga',
      description: 'Tabungan pengaman untuk kesehatan & kebutuhan tak terduga',
      targetAmount: 15000000,
      currentAmount: 7550000,
      targetDate: '2026-12-31',
      colorTheme: 'forest',
      status: 'active',
    },
    {
      id: 'goal-liburan',
      ownerId,
      title: 'Liburan Akhir Tahun',
      description: 'Rencana liburan bersama keluarga ke luar kota',
      targetAmount: 5000000,
      currentAmount: 2200000,
      targetDate: '2026-12-20',
      colorTheme: 'gold',
      status: 'active',
    },
  ];
}

export function createInitialBills(ownerId: string): RecurringBill[] {
  return [
    {
      id: 'bill-cicilan',
      ownerId,
      title: 'Cicilan Kendaraan',
      category: 'Cicilan',
      paymentMethod: 'BCA Utama',
      dueDay: 10,
      amount: 1450000,
      adminFee: 5000,
      walletId: 'wallet-bca',
      reminderDaysBefore: 5,
      lastPaidPeriod: '',
      paidPeriods: [],
      isActive: true,
      note: 'Angsuran kredit kendaraan bermotor',
    },
    {
      id: 'bill-listrik',
      ownerId,
      title: 'Listrik & Token PLN',
      category: 'Utilitas & Rumah',
      paymentMethod: 'BCA Utama',
      dueDay: 5,
      amount: 350000,
      adminFee: 2500,
      walletId: 'wallet-bca',
      reminderDaysBefore: 3,
      lastPaidPeriod: '',
      paidPeriods: [],
      isActive: true,
      note: 'Tagihan listrik rumah pascabayar bulanan',
    },
    {
      id: 'bill-wifi',
      ownerId,
      title: 'Internet WiFi Rumah',
      category: 'Tagihan Rutin',
      paymentMethod: 'BCA Utama',
      dueDay: 20,
      amount: 285000,
      adminFee: 2500,
      walletId: 'wallet-bca',
      reminderDaysBefore: 3,
      lastPaidPeriod: '',
      paidPeriods: [],
      isActive: true,
      note: 'Paket internet fiber 50Mbps unlimited',
    },
  ];
}

export function createInitialTransactions(ownerId: string): Transaction[] {
  return [
    {
      id: 'tx-1',
      ownerId,
      type: 'income',
      amount: 8500000,
      adminFee: 0,
      walletId: 'wallet-bca',
      toWalletId: '',
      categoryId: 'cat-gaji',
      categoryName: 'Gaji Bulanan',
      title: 'Gaji Masuk PT CENDANA Nusantara',
      date: '2026-11-01',
      time: '08:30',
      personName: 'HRD Perusahaan',
      place: 'Kantor Pusat',
      needOrWant: 'none',
      linkedLoanId: '',
      note: 'Gaji pokok bulanan periode November',
    },
    {
      id: 'tx-2',
      ownerId,
      type: 'expense',
      amount: 425000,
      adminFee: 0,
      walletId: 'wallet-tunai',
      toWalletId: '',
      categoryId: 'cat-belanja-kebutuhan',
      categoryName: 'Belanja Kebutuhan',
      title: 'Belanja Mingguan Supermarket',
      date: '2026-11-03',
      time: '14:15',
      personName: 'Kasir Superindo',
      place: 'Supermarket Lokal',
      needOrWant: 'need',
      linkedLoanId: '',
      note: 'Belanja bahan pokok dapur & pembersih rumah',
    },
    {
      id: 'tx-3',
      ownerId,
      type: 'expense',
      amount: 65000,
      adminFee: 0,
      walletId: 'wallet-ewallet',
      toWalletId: '',
      categoryId: 'cat-konsumtif-makan',
      categoryName: 'Konsumtif Makan & Minum',
      title: 'Makan Siang & Kopi',
      date: '2026-11-04',
      time: '12:20',
      personName: 'Resto Nusantara',
      place: 'Food Court',
      needOrWant: 'want',
      linkedLoanId: '',
      note: 'Makan siang kantor bareng rekan kerja',
    },
    {
      id: 'tx-4',
      ownerId,
      type: 'expense',
      amount: 50000,
      adminFee: 0,
      walletId: 'wallet-tunai',
      toWalletId: '',
      categoryId: 'cat-transport',
      categoryName: 'Transportasi & BBM',
      title: 'Isi Bensin Motor',
      date: '2026-11-05',
      time: '09:00',
      personName: 'Petugas SPBU',
      place: 'SPBU Pertamina',
      needOrWant: 'need',
      linkedLoanId: '',
      note: 'Pertalite full tank operasional',
    },
    {
      id: 'tx-5',
      ownerId,
      type: 'expense',
      amount: 350000,
      adminFee: 2500,
      walletId: 'wallet-bca',
      toWalletId: '',
      categoryId: 'cat-tagihan',
      categoryName: 'Tagihan & Utilitas',
      title: 'Bayar Listrik PLN Pascabayar',
      date: '2026-11-06',
      time: '10:10',
      personName: 'PLN Mobile',
      place: 'Online Banking',
      needOrWant: 'need',
      linkedLoanId: '',
      note: 'Pembayaran tagihan listrik bulan berjalan',
    },
  ];
}

export type DemoScenarioKey = 'lengkap' | 'transaksi' | 'tabungan' | 'tagihan';

export function createDemoStateForScenario(scenario: DemoScenarioKey = 'lengkap'): {
  profile: any;
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  savingsGoals: SavingsGoal[];
  bills: RecurringBill[];
} {
  const uid = 'demo-user';
  const baseWallets = createInitialWallets(uid);
  const baseCategories = createInitialCategories(uid);
  const baseGoals = createInitialSavingsGoals(uid);
  const baseBills = createInitialBills(uid);
  const baseTx = createInitialTransactions(uid);

  if (scenario === 'transaksi') {
    return {
      profile: {
        uid,
        displayName: 'Andri (Skenario Transaksi Harian)',
        workspaceName: 'Centralisasi Dana & Aset',
        email: 'transaksi@kasbon.app',
        avatarId: 'pria',
        reminderLeadDays: 3,
        autoReminderEnabled: true,
      },
      wallets: [
        { id: 'w-t1', ownerId: uid, name: 'Dompet Saku', bankType: 'Dana Tunai', balance: 1450000, isPrimary: true, colorTheme: 'gold', note: 'Uang tunai harian' },
        { id: 'w-t2', ownerId: uid, name: 'GoPay / QRIS', bankType: 'GoPay', balance: 890000, isPrimary: false, colorTheme: 'teal', note: 'Scan QR & ojek online' },
      ],
      categories: baseCategories,
      savingsGoals: [],
      bills: [],
      transactions: [
        ...baseTx,
        {
          id: 'tx-h1',
          ownerId: uid,
          type: 'expense',
          amount: 35000,
          adminFee: 0,
          walletId: 'w-t2',
          toWalletId: '',
          categoryId: 'cat-konsumtif-makan',
          categoryName: 'Konsumtif Makan & Minum',
          title: 'Kopi & Roti Pagi',
          date: '2026-11-28',
          time: '08:15',
          personName: 'Kedai Kopi',
          place: 'Coffee Shop',
          needOrWant: 'want',
          linkedLoanId: '',
          note: 'Ngopi pagi sebelum kerja',
        },
        {
          id: 'tx-h2',
          ownerId: uid,
          type: 'expense',
          amount: 28000,
          adminFee: 0,
          walletId: 'w-t2',
          toWalletId: '',
          categoryId: 'cat-transport',
          categoryName: 'Transportasi & BBM',
          title: 'Ojek Online ke Kantor',
          date: '2026-11-28',
          time: '08:45',
          personName: 'Driver Ojol',
          place: 'Jalan Raya',
          needOrWant: 'need',
          linkedLoanId: '',
          note: 'Antar jemput berangkat kerja',
        },
        {
          id: 'tx-h3',
          ownerId: uid,
          type: 'expense',
          amount: 185000,
          adminFee: 0,
          walletId: 'w-t1',
          toWalletId: '',
          categoryId: 'cat-belanja-kebutuhan',
          categoryName: 'Belanja Kebutuhan',
          title: 'Belanja Buah & Sayur',
          date: '2026-11-29',
          time: '16:30',
          personName: 'Pasar Tradisional',
          place: 'Pasar Segar',
          needOrWant: 'need',
          linkedLoanId: '',
          note: 'Stok sayur & buah mingguan',
        },
      ],
    };
  }

  if (scenario === 'tabungan') {
    return {
      profile: {
        uid,
        displayName: 'Andri (Skenario Tabungan Target)',
        workspaceName: 'Centralisasi Dana & Aset',
        email: 'tabungan@kasbon.app',
        avatarId: 'pria',
        reminderLeadDays: 3,
        autoReminderEnabled: true,
      },
      wallets: [
        { id: 'w-s1', ownerId: uid, name: 'Bank Jago Nabung', bankType: 'Jago', balance: 24500000, isPrimary: true, colorTheme: 'tan', note: 'Kantong tabungan berbunga' },
        { id: 'w-s2', ownerId: uid, name: 'BCA Deposito', bankType: 'BCA', balance: 15000000, isPrimary: false, colorTheme: 'teal', note: 'Simpanan berjangka' },
      ],
      categories: baseCategories,
      transactions: baseTx,
      bills: [],
      savingsGoals: [
        {
          id: 'gs-1',
          ownerId: uid,
          title: 'Dana Darurat Keluarga',
          description: 'Proteksi keuangan minimal 6 bulan pengeluaran',
          targetAmount: 30000000,
          currentAmount: 18500000,
          targetDate: '2026-12-31',
          colorTheme: 'forest',
          status: 'active',
        },
        {
          id: 'gs-2',
          ownerId: uid,
          title: 'Tabungan Umroh 2026',
          description: 'Biaya perjalanan ibadah suci bersama keluarga',
          targetAmount: 35000000,
          currentAmount: 14200000,
          targetDate: '2026-11-15',
          colorTheme: 'gold',
          status: 'active',
        },
        {
          id: 'gs-3',
          ownerId: uid,
          title: 'Renovasi Dapur Rumah',
          description: 'Pengecatan ulang & perbaikan kitchen set',
          targetAmount: 12000000,
          currentAmount: 6800000,
          targetDate: '2026-08-30',
          colorTheme: 'terracotta',
          status: 'active',
        },
      ],
    };
  }

  if (scenario === 'tagihan') {
    return {
      profile: {
        uid,
        displayName: 'Andri (Skenario Tagihan Rutin)',
        workspaceName: 'Centralisasi Dana & Aset',
        email: 'tagihan@kasbon.app',
        avatarId: 'pria',
        reminderLeadDays: 5,
        autoReminderEnabled: true,
      },
      wallets: baseWallets,
      categories: baseCategories,
      savingsGoals: [],
      transactions: baseTx,
      bills: [
        ...baseBills,
        {
          id: 'b-t1',
          ownerId: uid,
          title: 'PDAM Air Bersih',
          category: 'Utilitas & Rumah',
          paymentMethod: 'BCA Utama',
          dueDay: 7,
          amount: 145000,
          adminFee: 2500,
          walletId: 'wallet-bca',
          reminderDaysBefore: 3,
          lastPaidPeriod: '',
          paidPeriods: [],
          isActive: true,
          note: 'Tagihan air PDAM bulanan',
        },
        {
          id: 'b-t2',
          ownerId: uid,
          title: 'Netflix & Spotify Premium',
          category: 'Langganan',
          paymentMethod: 'E-Wallet',
          dueDay: 18,
          amount: 185000,
          adminFee: 0,
          walletId: 'wallet-ewallet',
          reminderDaysBefore: 2,
          lastPaidPeriod: '',
          paidPeriods: [],
          isActive: true,
          note: 'Hiburan keluarga streaming',
        },
        {
          id: 'b-t3',
          ownerId: uid,
          title: 'BPJS Kesehatan Keluarga',
          category: 'Tagihan Rutin',
          paymentMethod: 'BCA Utama',
          dueDay: 25,
          amount: 150000,
          adminFee: 2500,
          walletId: 'wallet-bca',
          reminderDaysBefore: 4,
          lastPaidPeriod: '',
          paidPeriods: [],
          isActive: true,
          note: 'Iuran jaminan kesehatan nasional',
        },
      ],
    };
  }

  // Default 'lengkap'
  return {
    profile: {
      uid,
      displayName: 'Andri (Demo Lengkap)',
      workspaceName: 'Centralisasi Dana & Aset',
      email: 'demo@kasbon.app',
      avatarId: DEFAULT_AVATAR_ID,
      reminderLeadDays: 3,
      autoReminderEnabled: true,
    },
    wallets: baseWallets,
    categories: baseCategories,
    savingsGoals: baseGoals,
    bills: baseBills,
    transactions: baseTx,
  };
}
