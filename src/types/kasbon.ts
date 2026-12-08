export type WalletColorTheme = 'gold' | 'teal' | 'tan' | 'forest' | 'terracotta' | 'slate';

export type TransactionType =
  | 'expense'
  | 'income'
  | 'transfer'
  | 'savings_allocate'
  | 'savings_release'
  | 'savings_adjust';
export type NeedOrWant = 'need' | 'want' | 'none' | 'qris' | 'virtual_account' | 'transfer_bank';
export type CategoryType = 'expense' | 'income';

export type TabId = 'beranda' | 'transaksi' | 'anggaran' | 'laporan' | 'nabung' | 'lainnya';
export type MoreSubView =
  | 'menu'
  | 'wallets'
  | 'bills'
  | 'investments'
  | 'debts'
  | 'subscription'
  | 'superuser'
  | 'pro_tracker'
  | 'hosting_export'
  | 'promo_pricing'
  | 'privacy'
  | 'terms'
  | 'refund'
  | 'about'
  | 'guide'
  | 'reviews'
  | 'cs_service'
  | 'ai_advisor'
  | 'account_security'
  | 'display_settings';
export type OverviewPeriodScope = 'monthly' | 'yearly' | 'all';

export type PlanTier = 'free' | 'pro';
export type PlanStatus = 'active' | 'expired' | 'cancelled';
export type PlanCycle = 'starter' | 'trial' | 'monthly' | 'yearly' | 'lifetime';
export type UserRole = 'user' | 'superuser';
export type LegalDocTab = 'privacy' | 'terms' | 'refund';

export interface LegalSection {
  id: string;
  title: string;
  body: string[];
}

export interface LegalDocsContent {
  privacy: LegalSection[];
  terms: LegalSection[];
  refund: LegalSection[];
  updatedAt?: string;
  updatedBy?: string;
}

export type GuideChapterBadge = 'Gratis & Pro' | 'Khusus Pro' | 'Akses Akun';

export interface GuideChapter {
  id: string;
  number: string;
  title: string;
  badge: GuideChapterBadge;
  summary: string;
  steps: string[];
  proTip: string;
  captureFileNames?: string[];
}

export interface OfficialGuideConfig {
  introNote: string;
  chapters: GuideChapter[];
  updatedBy?: string;
  updatedAt?: string;
}

export type PaywallFeatureKey =
  | 'general'
  | 'multi_wallet'
  | 'custom_category'
  | 'savings_goal'
  | 'bills_limit'
  | 'bills_reminder'
  | 'pdf_export'
  | 'multi_month_chart'
  | 'ai_analysis'
  | 'ai_advisor';

export interface UserProfile {
  uid: string;
  displayName: string;
  workspaceName: string;
  email: string;
  avatarId?: string;
  avatarDataUrl?: string;
  reminderLeadDays: number;
  autoReminderEnabled: boolean;
  plan?: PlanTier;
  planStatus?: PlanStatus;
  planCycle?: PlanCycle;
  expiresAt?: string;
  role?: UserRole;
  grantedBy?: string;
  isBlacklisted?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BillingInvoice {
  id: string;
  ownerId: string;
  orderId: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  gateway: 'lynk' | 'superuser';
  paymentMethod: 'qris' | 'ewallet' | 'va' | 'manual_grant';
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  paidAt: string;
  expiresAt: string;
  checkoutUrl: string;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProSubscriberRecord {
  id: string;
  email: string;
  displayName: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amountPaid: number;
  paymentMethod: string;
  orderId: string;
  paidDate: string; // YYYY-MM-DD
  expiresAt: string; // YYYY-MM-DD or ''
  status: 'active' | 'pending' | 'expired';
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ComparisonFeatureRow {
  feature: string;
  freeValue: string;
  proValue: string;
}

export interface ProPricingPromoConfig {
  monthlyAmount: number;
  monthlyNormalAmount: number;
  yearlyAmount: number;
  yearlyNormalAmount: number;
  promoBannerEnabled: boolean;
  promoBannerText: string;
  paywallHeadline: string;
  paywallSubheadline: string;
  monthlyBadge: string;
  monthlySubtitle: string;
  yearlyBadge: string;
  yearlyHighlightNote: string;
  monthlyPaymentLink: string;
  yearlyPaymentLink: string;
  comparisonRows: ComparisonFeatureRow[];
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface Wallet {
  id: string;
  ownerId: string;
  name: string;
  bankType: string;
  balance: number;
  isPrimary: boolean;
  colorTheme: WalletColorTheme;
  cardTier?: string;
  note: string;
  sortOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Transaction {
  id: string;
  ownerId: string;
  type: TransactionType;
  amount: number;
  adminFee: number;
  walletId: string;
  toWalletId: string;
  categoryId: string;
  categoryName: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  personName: string;
  place: string;
  needOrWant: NeedOrWant;
  linkedLoanId: string;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  ownerId: string;
  name: string;
  type: CategoryType;
  icon: string;
  colorTheme: WalletColorTheme;
  monthlyBudget: number;
  sortOrder?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavingsGoal {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD or ''
  colorTheme: WalletColorTheme;
  status: 'active' | 'completed';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BillCategory = 'Tagihan Rutin' | 'Cicilan' | 'Utilitas & Rumah' | 'Langganan';

export interface RecurringBill {
  id: string;
  ownerId: string;
  title: string;
  category: BillCategory;
  paymentMethod: string;
  dueDay: number; // 1-31
  amount: number;
  adminFee: number;
  walletId: string;
  reminderDaysBefore: number;
  lastPaidPeriod: string; // '' or 'YYYY-MM'
  paidPeriods: string[]; // bounded list of 'YYYY-MM'
  isActive: boolean;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonthlyTrendPoint {
  year: number;
  month: number; // 0-11
  label: string;
  inflow: number;
  outflow: number;
  net: number;
}

export interface CategoryReportItem {
  categoryName: string;
  type: 'income' | 'expense';
  total: number;
  count: number;
  budget: number;
  percentOfTotal: number;
}

export interface BudgetProgressItem {
  category: Category;
  spent: number;
  budget: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
}

export interface MonthlyReportSummary {
  year: number;
  month: number; // 0-11
  regularIncome: number;
  totalInflow: number;
  regularExpense: number;
  adminFees: number;
  totalOutflow: number;
  netCashflow: number;
  categoryBreakdown: CategoryReportItem[];
  sixMonthTrend: MonthlyTrendPoint[];
}

export interface NetWorthSummary {
  totalWalletBalance: number;
  netWorth: number;
  allocatedSavings: number;
  freeWalletBalance: number;
}

export type ReviewSortMode =
  | 'newest'
  | 'most_helpful'
  | 'most_positive'
  | 'most_critical';

export interface AppReview {
  id: string;
  authorUid: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isPublic: boolean;
  createdAtMs: number;
  updatedAtMs: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppReviewVote {
  id: string;
  reviewId: string;
  voterUid: string;
  isHelpful: boolean;
}

export interface DevSupportConfig {
  studioName: string;
  studioSubtitle: string;
  appTitle: string;
  appDescription: string;
  ctaLabel: string;
  ctaUrl: string;
  privacyLabel: string;
  supportEmail: string;
  copyrightText: string;
  updatedBy: string;
  updatedAt: string;
}

export type DeveloperNotificationType =
  | 'email_register'
  | 'subscription_checkout'
  | 'subscription_paid';

export type DeveloperNotificationSource = 'firestore' | 'server' | 'both';

export interface DeveloperNotification {
  id: string;
  type: DeveloperNotificationType;
  title: string;
  message: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  planCycle: '' | 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  orderId: string;
  paymentMethod: string;
  isRead: boolean;
  createdAtMs: number;
  source?: DeveloperNotificationSource;
  createdAt?: unknown;
  readAt?: unknown;
}

export type FeatureUpdateStatus = 'pending' | 'verified';

export interface FeatureUpdateItem {
  id: string;
  version: string;
  title: string;
  summary: string;
  highlights: string[];
  releaseDate: string; // YYYY-MM-DD
  status: FeatureUpdateStatus;
  createdBy: string;
  verifiedBy: string;
  createdAtMs: number;
  verifiedAtMs: number;
  isBuiltInDraft?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  verifiedAt?: unknown;
}

