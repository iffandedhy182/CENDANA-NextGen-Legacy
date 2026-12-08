import type {
  ComparisonFeatureRow,
  PaywallFeatureKey,
  PlanCycle,
  PlanStatus,
  PlanTier,
  ProPricingPromoConfig,
  UserProfile,
} from '../types/kasbon';

export const FOUNDER_LOGIN_EMAIL = 'kstudioproject182@gmail.com';
export const FOUNDER_EMAILS = [
  FOUNDER_LOGIN_EMAIL,
] as const;

export const CONCIERGE_EMAILS = [
  'iffandedhy182@gmail.com',
] as const;

export const SUPERUSER_EMAILS = [
  ...FOUNDER_EMAILS,
  ...CONCIERGE_EMAILS,
] as const;
export const SUPERUSER_EMAIL = SUPERUSER_EMAILS[0];
export const SUPERUSER_DISPLAY_LABEL = 'Iffan Dedhy';
export const APP_BRAND_CREDIT = 'Powered by Kai Studio Project';
export const PRO_TRIAL_DAYS = 7;

export function computeSevenDayTrialExpiryIso(nowMs: number = Date.now()): string {
  return new Date(nowMs + PRO_TRIAL_DAYS * 86_400_000).toISOString();
}

export const FREE_PLAN_LIMITS = {
  maxWallets: 3, // Dana Tunai, 1 Bank, and 1 E-Wallet
  maxCustomCategories: 2, // 2 custom category cards in Anggaran & Kategori
  maxActiveSavingsGoals: 2,
  maxActiveBills: 5,
} as const;

export const STARTER_SEED_CATEGORY_IDS = new Set([
  'cat-topup-ewallet',
  'cat-belanja-kebutuhan',
  'cat-etoll-bbm',
  'cat-langganan-app',
  'cat-konsumtif-makan',
  'cat-konsumtif-barang',
  'cat-jual-beli',
  'cat-koin-tiktok',
  'cat-gaji',
  'cat-bonus',
  'cat-jual-beli-in',
  // Legacy starter seed IDs
  'cat-kebutuhan',
  'cat-makan',
  'cat-transport',
  'cat-listrik',
  'cat-air',
  'cat-langganan',
]);

export function isCustomCategory(category: { id: string }): boolean {
  return !STARTER_SEED_CATEGORY_IDS.has(category.id);
}

export function isAllowedLynkPaymentUrl(url?: string): boolean {
  const clean = (url || '').trim();
  if (!clean) return false;
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host === 'lynk.id' || host.endsWith('.lynk.id');
  } catch {
    return false;
  }
}

export const PRO_PRICING = {
  monthlyAmount: 25_000,
  yearlyAmount: 225_000, // Sekali bayar Rp 225.000 untuk akses Lifetime Pro selamanya (Normal Rp 300.000)
  yearlyPerMonth: 18_750,
  yearlyNormalAmount: 300_000,
  discountPercent: 25,
  monthlyPaymentLink: 'https://lynk.id/kasbon/pro-bulanan',
  yearlyPaymentLink: 'https://lynk.id/kasbon/pro-lifetime',
} as const;

const LEGACY_ANNUAL_PLACEHOLDER_LINK = 'https://lynk.id/kasbon/pro-tahunan';

export function isDefaultPlaceholderPaymentLink(url?: string): boolean {
  const clean = (url || '').trim();
  if (!clean) return true;
  return (
    clean === PRO_PRICING.monthlyPaymentLink ||
    clean === PRO_PRICING.yearlyPaymentLink ||
    clean === LEGACY_ANNUAL_PLACEHOLDER_LINK ||
    !isAllowedLynkPaymentUrl(clean)
  );
}

export const DEFAULT_COMPARISON_ROWS: ComparisonFeatureRow[] = [
  {
    feature: 'Catat transaksi harian',
    freeValue: 'Tanpa batas',
    proValue: 'Tanpa batas',
  },
  {
    feature: 'Dompet aktif (Dana Tunai, Bank, E-Wallet)',
    freeValue: '3 dompet awal',
    proValue: 'Tanpa batas',
  },
  {
    feature: 'Kartu kategori kustom',
    freeValue: 'Maks. 2 kartu',
    proValue: 'Tanpa batas',
  },
  {
    feature: 'Target NabungYuk!! aktif',
    freeValue: 'Maks. 2 target',
    proValue: 'Tanpa batas',
  },
  {
    feature: 'Catatan tagihan & kasbon',
    freeValue: 'Maks. 5 catatan',
    proValue: 'Tanpa batas + Pengingat WA/Email',
  },
  {
    feature: 'Ekspor laporan PDF & grafik 6 bulan',
    freeValue: 'Tidak tersedia',
    proValue: 'Tersedia lengkap',
  },
  {
    feature: 'Soraya AI Advisor & Analisis Keuangan AI',
    freeValue: 'Tidak tersedia',
    proValue: 'Tersedia penuh',
  },
];

export function normalizeComparisonRows(raw?: unknown): ComparisonFeatureRow[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_COMPARISON_ROWS.map((r) => ({ ...r }));
  }
  const cleaned = raw
    .slice(0, 20)
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Partial<ComparisonFeatureRow>;
      const feature = typeof obj.feature === 'string' ? obj.feature.trim().slice(0, 100) : '';
      const freeValue = typeof obj.freeValue === 'string' ? obj.freeValue.trim().slice(0, 80) : '';
      const proValue = typeof obj.proValue === 'string' ? obj.proValue.trim().slice(0, 100) : '';
      if (!feature || !freeValue || !proValue) return null;
      return { feature, freeValue, proValue };
    })
    .filter((r): r is ComparisonFeatureRow => Boolean(r));
  return cleaned.length > 0 ? cleaned : DEFAULT_COMPARISON_ROWS.map((r) => ({ ...r }));
}

export const DEFAULT_PRO_PRICING_CONFIG: ProPricingPromoConfig = {
  monthlyAmount: PRO_PRICING.monthlyAmount,
  monthlyNormalAmount: 0,
  yearlyAmount: PRO_PRICING.yearlyAmount,
  yearlyNormalAmount: PRO_PRICING.yearlyNormalAmount,
  promoBannerEnabled: false,
  promoBannerText:
    'PROMO SPESIAL CENDANA PRO! Pilih berlangganan bulanan atau langsung Lifetime sekali bayar selamanya.',
  paywallHeadline: '',
  paywallSubheadline: '',
  monthlyBadge: '30 Hari',
  monthlySubtitle: 'Berlangganan per bulan, fleksibel untuk menikmati seluruh fitur Pro.',
  yearlyBadge: 'SEKALI BAYAR • LIFETIME PRO',
  yearlyHighlightNote: 'Sekali bayar aktif selamanya tanpa biaya perpanjangan bulanan',
  monthlyPaymentLink: PRO_PRICING.monthlyPaymentLink,
  yearlyPaymentLink: PRO_PRICING.yearlyPaymentLink,
  comparisonRows: DEFAULT_COMPARISON_ROWS.map((r) => ({ ...r })),
};

const LEGACY_ANNUAL_BADGES = new Set([
  'PALING HEMAT • GRATIS 3 BULAN',
  'PALING HEMAT • GRATIS 4 BULAN',
]);

const LEGACY_ANNUAL_NOTES = new Set([
  'Hemat Rp 75.000 dibanding tagihan bulanan',
  'Hemat Rp 151.000 dari tarif normal tahunan',
  'Cuma Rp 15.000/bulan jika ditagih tahunan',
]);

function migrateLegacyAnnualBadge(raw: string | undefined): string {
  const clean = typeof raw === 'string' ? raw.trim().slice(0, 60) : '';
  if (
    !clean ||
    LEGACY_ANNUAL_BADGES.has(clean.toUpperCase()) ||
    /gratis\s+\d+\s+bulan/i.test(clean)
  ) {
    return DEFAULT_PRO_PRICING_CONFIG.yearlyBadge;
  }
  return clean.replace(/tahunan/gi, 'Lifetime').slice(0, 60);
}

function migrateLegacyAnnualNote(raw: string | undefined): string {
  const clean = typeof raw === 'string' ? raw.trim().slice(0, 140) : '';
  if (!clean || LEGACY_ANNUAL_NOTES.has(clean)) {
    return DEFAULT_PRO_PRICING_CONFIG.yearlyHighlightNote;
  }
  return clean.replace(/tahunan/gi, 'Lifetime').slice(0, 140);
}

export function sanitizeHttpsPaymentUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return fallback;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // ignore malformed URL
  }
  return fallback;
}

export function sanitizeLynkPaymentUrl(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || !isAllowedLynkPaymentUrl(trimmed)) return fallback;
  return sanitizeHttpsPaymentUrl(trimmed, fallback);
}

export function normalizePricingConfig(
  raw?: Partial<ProPricingPromoConfig> | null
): ProPricingPromoConfig {
  if (!raw) return { ...DEFAULT_PRO_PRICING_CONFIG };

  const monthlyAmount =
    typeof raw.monthlyAmount === 'number' && Number.isFinite(raw.monthlyAmount) && raw.monthlyAmount >= 0
      ? Math.round(raw.monthlyAmount)
      : DEFAULT_PRO_PRICING_CONFIG.monthlyAmount;
  const monthlyNormalAmount =
    typeof raw.monthlyNormalAmount === 'number' &&
    Number.isFinite(raw.monthlyNormalAmount) &&
    raw.monthlyNormalAmount >= 0
      ? Math.round(raw.monthlyNormalAmount)
      : DEFAULT_PRO_PRICING_CONFIG.monthlyNormalAmount;
  const yearlyAmount =
    typeof raw.yearlyAmount === 'number' && Number.isFinite(raw.yearlyAmount) && raw.yearlyAmount >= 0
      ? Math.round(raw.yearlyAmount)
      : DEFAULT_PRO_PRICING_CONFIG.yearlyAmount;
  const yearlyNormalAmount =
    typeof raw.yearlyNormalAmount === 'number' &&
    Number.isFinite(raw.yearlyNormalAmount) &&
    raw.yearlyNormalAmount >= 0
      ? Math.round(raw.yearlyNormalAmount)
      : DEFAULT_PRO_PRICING_CONFIG.yearlyNormalAmount;

  return {
    monthlyAmount,
    monthlyNormalAmount,
    yearlyAmount,
    yearlyNormalAmount,
    promoBannerEnabled: Boolean(raw.promoBannerEnabled),
    promoBannerText:
      typeof raw.promoBannerText === 'string'
        ? raw.promoBannerText.slice(0, 180)
        : DEFAULT_PRO_PRICING_CONFIG.promoBannerText,
    paywallHeadline:
      typeof raw.paywallHeadline === 'string' ? raw.paywallHeadline.slice(0, 120) : '',
    paywallSubheadline:
      typeof raw.paywallSubheadline === 'string' ? raw.paywallSubheadline.slice(0, 260) : '',
    monthlyBadge:
      typeof raw.monthlyBadge === 'string' && raw.monthlyBadge.trim()
        ? raw.monthlyBadge.slice(0, 60)
        : DEFAULT_PRO_PRICING_CONFIG.monthlyBadge,
    monthlySubtitle:
      typeof raw.monthlySubtitle === 'string' && raw.monthlySubtitle.trim()
        ? raw.monthlySubtitle.slice(0, 180)
        : DEFAULT_PRO_PRICING_CONFIG.monthlySubtitle,
    yearlyBadge: migrateLegacyAnnualBadge(raw.yearlyBadge),
    yearlyHighlightNote: migrateLegacyAnnualNote(raw.yearlyHighlightNote),
    monthlyPaymentLink: sanitizeLynkPaymentUrl(
      raw.monthlyPaymentLink,
      DEFAULT_PRO_PRICING_CONFIG.monthlyPaymentLink
    ),
    yearlyPaymentLink: sanitizeLynkPaymentUrl(
      raw.yearlyPaymentLink === LEGACY_ANNUAL_PLACEHOLDER_LINK
        ? DEFAULT_PRO_PRICING_CONFIG.yearlyPaymentLink
        : raw.yearlyPaymentLink,
      DEFAULT_PRO_PRICING_CONFIG.yearlyPaymentLink
    ),
    comparisonRows: normalizeComparisonRows(raw.comparisonRows),
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy : undefined,
    updatedAt: raw.updatedAt,
  };
}

export interface ServerEntitlementState {
  plan: PlanTier;
  planStatus: PlanStatus;
  planCycle: PlanCycle;
  expiresAt: string;
  role: 'user' | 'superuser';
}

export interface EffectiveSubscriptionState {
  isSuperuser: boolean;
  isFounder: boolean;
  isConcierge: boolean;
  isPro: boolean;
  isPermanent: boolean;
  isTrial: boolean;
  plan: PlanTier;
  planStatus: PlanStatus;
  planCycle: PlanCycle;
  expiresAt: string;
  daysRemaining: number | null;
  grantedBy: string;
}

export const PAYWALL_FEATURE_COPY: Record<
  PaywallFeatureKey,
  { title: string; subtitle: string }
> = {
  general: {
    title: 'Upgrade CENDANA Pro',
    subtitle:
      'Nikmati pencatatan keuangan tanpa batas, multi-dompet, laporan PDF, dan Analisis AI.',
  },
  multi_wallet: {
    title: 'Multi-Dompet Tanpa Batas (Pro)',
    subtitle:
      'Paket Starter mencakup 3 dompet awal (Dana Tunai, 1 Bank, dan 1 E-Wallet). Upgrade ke CENDANA Pro untuk menambah Bank & E-Wallet tanpa batas.',
  },
  custom_category: {
    title: 'Kuota Kategori Kustom Terpenuhi',
    subtitle:
      'Paket Starter mendukung maksimal 2 kartu kategori kustom. Upgrade ke CENDANA Pro untuk menambah kategori pengeluaran & pemasukan tanpa batas.',
  },
  savings_goal: {
    title: 'Kuota Target NabungYuk Terpenuhi',
    subtitle:
      'Paket Starter mendukung maksimal 2 target aktif. Upgrade ke CENDANA Pro untuk membuat target tabungan tanpa batas.',
  },
  bills_limit: {
    title: 'Kuota Catatan Tagihan / Kasbon Penuh',
    subtitle:
      'Paket Starter mendukung maksimal 5 catatan aktif. Upgrade ke CENDANA Pro untuk catatan tanpa batas & pengingat otomatis.',
  },
  bills_reminder: {
    title: 'Pengingat WhatsApp & Email (Pro)',
    subtitle:
      'Kirim pengingat jatuh tempo langsung via WhatsApp atau Email dalam 1 klik dengan CENDANA Pro.',
  },
  pdf_export: {
    title: 'Ekspor Laporan PDF (Pro)',
    subtitle:
      'Unduh laporan arus kas dan rincian transaksi siap cetak dalam format PDF dengan CENDANA Pro.',
  },
  multi_month_chart: {
    title: 'Grafik Arus Kas Multi-Bulan (Pro)',
    subtitle:
      'Pantau tren pemasukan & pengeluaran 6 bulan terakhir secara visual dengan CENDANA Pro.',
  },
  ai_analysis: {
    title: 'Analisis Keuangan AI (Pro)',
    subtitle:
      'Dapatkan insight kesehatan arus kas dan rekomendasi penghematan cerdas berbasis AI di CENDANA Pro.',
  },
  ai_advisor: {
    title: 'Soraya · AI Advisor (Pro)',
    subtitle:
      'Fitur Soraya · AI Advisor (ngobrol santai soal keuangan real-time & scan foto struk otomatis) eksklusif untuk pengguna CENDANA Pro. Paket Starter Free tidak dapat mengakses fitur ini.',
  },
};

export function getAuthenticatedEmail(
  user?: {
    email?: string | null;
    providerData?: ReadonlyArray<{ email?: string | null }>;
  } | null
): string {
  if (!user) return '';
  if (user.email && user.email.trim()) return user.email.trim();
  const providerEmail = user.providerData?.find((p) => p?.email && p.email.trim())?.email;
  return providerEmail ? providerEmail.trim() : '';
}

export function isFounderEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (FOUNDER_EMAILS as readonly string[]).includes(normalized);
}

export function isConciergeEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (CONCIERGE_EMAILS as readonly string[]).includes(normalized);
}

export function isSuperuserEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (SUPERUSER_EMAILS as readonly string[]).includes(normalized);
}

export function isFounderIdentity(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (!email || !emailVerified) return false;
  return isFounderEmail(email);
}

export function isConciergeIdentity(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (!email || !emailVerified) return false;
  return isConciergeEmail(email);
}

export function isSuperuserIdentity(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  if (!email || !emailVerified) return false;
  return isSuperuserEmail(email);
}

export function resolveSubscriptionState(params: {
  profile: UserProfile;
  authEmail?: string | null;
  emailVerified?: boolean | null;
  serverEntitlement?: ServerEntitlementState | null;
  isDemoMode?: boolean;
}): EffectiveSubscriptionState {
  const { profile, authEmail, emailVerified, serverEntitlement, isDemoMode } = params;

  const emailToCheck = authEmail || profile.email;
  const isFounder = !isDemoMode && isFounderIdentity(emailToCheck, emailVerified);
  const isConcierge = !isDemoMode && isConciergeIdentity(emailToCheck, emailVerified);
  const isSuperuser = isFounder;

  // Verified Founder accounts are permanently Superuser & Pro (Lifetime)
  if (isFounder) {
    return {
      isSuperuser: true,
      isFounder: true,
      isConcierge: false,
      isPro: true,
      isPermanent: true,
      isTrial: false,
      plan: 'pro',
      planStatus: 'active',
      planCycle: 'lifetime',
      expiresAt: '',
      daysRemaining: null,
      grantedBy: 'system',
    };
  }

  // Evaluate Firestore plan state (Concierge and regular users have independent commercial entitlement)
  let fsPlan: PlanTier = profile.plan === 'pro' ? 'pro' : 'free';
  const fsStatus: PlanStatus = profile.planStatus || 'active';
  let fsCycle: PlanCycle = profile.planCycle || (fsPlan === 'pro' ? 'monthly' : 'starter');
  let fsExpiry = profile.expiresAt || '';

  // Enforce 1-hour pending period and 7-day maximum window for self-registered email trial
  if (fsPlan === 'pro' && fsCycle === 'trial') {
    const rawCreated = profile.createdAt as
      | { toMillis?: () => number; seconds?: number }
      | string
      | undefined;
    let createdMs = NaN;
    if (rawCreated && typeof rawCreated === 'object') {
      if (typeof rawCreated.toMillis === 'function') {
        createdMs = rawCreated.toMillis();
      } else if (typeof rawCreated.seconds === 'number') {
        createdMs = rawCreated.seconds * 1000;
      }
    } else if (typeof rawCreated === 'string') {
      createdMs = Date.parse(rawCreated);
    }

    const ageMs = Number.isFinite(createdMs) ? Date.now() - createdMs : Infinity;
    const isEmailTrial = profile.grantedBy === 'email_trial_7d' || !profile.grantedBy;

    // Rule: Email self-registration trial waits for 1 hour (3600000ms) pending period before activating Pro trial
    if (isEmailTrial && ageMs < 3_600_000) {
      fsPlan = 'free';
      fsCycle = 'starter';
    } else if (Number.isFinite(createdMs) && ageMs > PRO_TRIAL_DAYS * 86_400_000) {
      // Expired after 7 days from registration -> revert to starter free
      fsPlan = 'free';
      fsCycle = 'starter';
    } else {
      const maxTrialExpiryMs = Number.isFinite(createdMs)
        ? createdMs + PRO_TRIAL_DAYS * 86_400_000
        : NaN;
      const parsedFsExpiryMs = fsExpiry ? Date.parse(fsExpiry) : NaN;
      if (Number.isFinite(maxTrialExpiryMs)) {
        const cappedMs = Number.isFinite(parsedFsExpiryMs)
          ? Math.min(parsedFsExpiryMs, maxTrialExpiryMs)
          : maxTrialExpiryMs;
        fsExpiry = new Date(cappedMs).toISOString();
      }
    }
  }

  const isLifetimeGrant = fsPlan === 'pro' && fsStatus === 'active' && fsCycle === 'lifetime' && !fsExpiry;
  const fsExpiryMs = fsExpiry ? Date.parse(fsExpiry) : NaN;
  const fsNotExpired =
    isLifetimeGrant ||
    (fsCycle === 'trial'
      ? Number.isFinite(fsExpiryMs) && fsExpiryMs > Date.now()
      : !fsExpiry || (Number.isFinite(fsExpiryMs) && fsExpiryMs > Date.now()));
  const fsActivePro = fsPlan === 'pro' && fsStatus === 'active' && fsNotExpired;

  // Evaluate server-verified payment entitlement (from webhook / checkout)
  const srvExpiry = serverEntitlement?.expiresAt || '';
  const srvExpiryMs = srvExpiry ? Date.parse(srvExpiry) : NaN;
  const srvNotExpired = !srvExpiry || (Number.isFinite(srvExpiryMs) && srvExpiryMs > Date.now());
  const srvActivePro =
    Boolean(serverEntitlement) &&
    serverEntitlement?.plan === 'pro' &&
    serverEntitlement?.planStatus === 'active' &&
    srvNotExpired;

  if (fsActivePro || srvActivePro) {
    const activeExpiry = fsActivePro ? fsExpiry : srvExpiry;
    const activeCycle = fsActivePro ? fsCycle : (serverEntitlement?.planCycle || 'monthly');
    const isPermanent = activeCycle === 'lifetime' && !activeExpiry;
    const expMs = activeExpiry ? Date.parse(activeExpiry) : NaN;
    const daysRemaining =
      !isPermanent && Number.isFinite(expMs)
        ? Math.max(0, Math.ceil((expMs - Date.now()) / 86_400_000))
        : null;

    return {
      isSuperuser,
      isFounder: false,
      isConcierge,
      isPro: true,
      isPermanent,
      isTrial: activeCycle === 'trial',
      plan: 'pro',
      planStatus: 'active',
      planCycle: activeCycle,
      expiresAt: activeExpiry,
      daysRemaining,
      grantedBy: profile.grantedBy || (srvActivePro ? 'payment_gateway' : ''),
    };
  }

  const wasExpired =
    (fsPlan === 'pro' && fsExpiry && Number.isFinite(fsExpiryMs) && fsExpiryMs <= Date.now()) ||
    fsStatus === 'expired';

  return {
    isSuperuser,
    isFounder: false,
    isConcierge,
    isPro: false,
    isPermanent: false,
    isTrial: false,
    plan: 'free',
    planStatus: wasExpired ? 'expired' : 'active',
    planCycle: 'starter',
    expiresAt: fsExpiry,
    daysRemaining: 0,
    grantedBy: profile.grantedBy || '',
  };
}

export function formatSubscriptionDateID(iso?: string): string {
  if (!iso) return 'Tidak ada masa berakhir';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(parsed);
}
