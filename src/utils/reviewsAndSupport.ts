import type { AppReview, DevSupportConfig, ReviewSortMode } from '../types/kasbon';
import { SUPERUSER_EMAIL } from './subscription';

export const DEFAULT_DEV_SUPPORT_CONFIG: DevSupportConfig = {
  studioName: 'Kai Studio Project',
  studioSubtitle: 'Pengembang aplikasi keuangan & produktivitas digital dari Indonesia.',
  appTitle: 'CENDANA · Centralisasi Dana & Aset',
  appDescription:
    'Kelola arus kas harianmu dengan mudah: catat pemasukan & pengeluaran, atur Budget bulanan, pantau saldo riil multi-wallet, wujudkan target NabungYuk!!, hingga konsultasi & scan struk bareng Soraya AI Advisor secara real-time.',
  ctaLabel: 'Layanan CS',
  ctaUrl: 'https://kstudioproject.com',
  privacyLabel: 'Kebijakan Privasi',
  supportEmail: 'kstudioproject182@gmail.com',
  copyrightText: '© 2026 Kai Studio Project',
  updatedBy: SUPERUSER_EMAIL,
  updatedAt: '',
};

function sanitizeHttpsUrl(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 300);
  if (!/^https:\/\/.+$/i.test(trimmed)) return fallback;
  return trimmed;
}

function sanitizeText(raw: unknown, fallback: string, maxLen: number): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function normalizeDevSupportConfig(
  raw?: Partial<DevSupportConfig> | null
): DevSupportConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_DEV_SUPPORT_CONFIG };
  }

  const rawUpdatedBy = typeof raw.updatedBy === 'string' ? raw.updatedBy.trim().slice(0, 200) : '';
  const updatedBy = rawUpdatedBy.length >= 3 ? rawUpdatedBy : SUPERUSER_EMAIL;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt.trim().slice(0, 60) : '';

  return {
    studioName: sanitizeText(raw.studioName, DEFAULT_DEV_SUPPORT_CONFIG.studioName, 100),
    studioSubtitle: sanitizeText(
      raw.studioSubtitle,
      DEFAULT_DEV_SUPPORT_CONFIG.studioSubtitle,
      220
    ),
    appTitle: sanitizeText(raw.appTitle, DEFAULT_DEV_SUPPORT_CONFIG.appTitle, 120),
    appDescription: sanitizeText(
      raw.appDescription,
      DEFAULT_DEV_SUPPORT_CONFIG.appDescription,
      900
    ),
    ctaLabel: sanitizeText(raw.ctaLabel, DEFAULT_DEV_SUPPORT_CONFIG.ctaLabel, 60),
    ctaUrl: sanitizeHttpsUrl(raw.ctaUrl, DEFAULT_DEV_SUPPORT_CONFIG.ctaUrl),
    privacyLabel: sanitizeText(raw.privacyLabel, DEFAULT_DEV_SUPPORT_CONFIG.privacyLabel, 60),
    supportEmail: sanitizeText(raw.supportEmail, DEFAULT_DEV_SUPPORT_CONFIG.supportEmail, 200),
    copyrightText: sanitizeText(
      raw.copyrightText,
      DEFAULT_DEV_SUPPORT_CONFIG.copyrightText,
      120
    ),
    updatedBy,
    updatedAt,
  };
}

export const REVIEW_SORT_OPTIONS: Array<{
  value: ReviewSortMode;
  label: string;
}> = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'most_helpful', label: 'Paling membantu' },
  { value: 'most_positive', label: 'Paling menguntungkan / positif' },
  { value: 'most_critical', label: 'Paling kritis' },
];

export function sortAppReviews(
  reviews: AppReview[],
  helpfulCountsByReviewId: Record<string, number>,
  sortMode: ReviewSortMode
): AppReview[] {
  const list = [...reviews];
  list.sort((a, b) => {
    const helpA = helpfulCountsByReviewId[a.id] || 0;
    const helpB = helpfulCountsByReviewId[b.id] || 0;

    if (sortMode === 'most_helpful') {
      if (helpB !== helpA) return helpB - helpA;
      if (b.createdAtMs !== a.createdAtMs) return b.createdAtMs - a.createdAtMs;
      return b.rating - a.rating;
    }

    if (sortMode === 'most_positive') {
      if (b.rating !== a.rating) return b.rating - a.rating;
      if (helpB !== helpA) return helpB - helpA;
      return b.createdAtMs - a.createdAtMs;
    }

    if (sortMode === 'most_critical') {
      if (a.rating !== b.rating) return a.rating - b.rating;
      if (helpB !== helpA) return helpB - helpA;
      return b.createdAtMs - a.createdAtMs;
    }

    // Default: 'newest'
    if (b.createdAtMs !== a.createdAtMs) return b.createdAtMs - a.createdAtMs;
    return b.updatedAtMs - a.updatedAtMs;
  });
  return list;
}

export interface ReviewDistributionRow {
  stars: 5 | 4 | 3 | 2 | 1;
  count: number;
  percent: number;
}

export interface ReviewStatsSummary {
  average: number;
  averageFormatted: string;
  total: number;
  distribution: ReviewDistributionRow[];
}

export function computeReviewStats(reviews: AppReview[]): ReviewStatsSummary {
  const total = reviews.length;
  const counts: Record<1 | 2 | 3 | 4 | 5, number> = {
    5: 0,
    4: 0,
    3: 0,
    2: 0,
    1: 0,
  };
  let sum = 0;

  for (const r of reviews) {
    const clamped = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    counts[clamped] += 1;
    sum += clamped;
  }

  const average = total > 0 ? sum / total : 0;
  const starsOrder: Array<5 | 4 | 3 | 2 | 1> = [5, 4, 3, 2, 1];
  const distribution: ReviewDistributionRow[] = starsOrder.map((stars) => ({
    stars,
    count: counts[stars],
    percent: total > 0 ? Math.round((counts[stars] / total) * 100) : 0,
  }));

  return {
    average,
    averageFormatted: average.toFixed(1),
    total,
    distribution,
  };
}

export function formatReviewDateID(timestampMs: number): string {
  if (!timestampMs || !Number.isFinite(timestampMs)) return 'Baru saja';
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(timestampMs));
  } catch {
    return 'Baru saja';
  }
}
