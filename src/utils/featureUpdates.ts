import type { FeatureUpdateItem } from '../types/kasbon';

export interface BuiltInFeatureUpdateSeed {
  id: string;
  version: string;
  title: string;
  summary: string;
  highlights: string[];
  releaseDate: string; // YYYY-MM-DD
}

/**
 * Registry of latest shipped app updates.
 * Any entry not yet verified in Firestore `/featureUpdates` automatically appears
 * in the GOD MODE verification queue so GOD MODE can inspect & approve before
 * broadcasting real-time notifications to PRO, PRO Trial, FREE, and LIFETIME PRO users.
 */
export const BUILT_IN_FEATURE_UPDATES: ReadonlyArray<BuiltInFeatureUpdateSeed> = [
  {
    id: 'upd_v2_6_5_big_update',
    version: 'v2.0.1',
    title: 'Update v2.0.1: Tampilan Wallet Baru, Mikrofon AI Soraya, Riwayat NabungYuk!! & Lifetime Pro',
    summary:
      'Tampilan Wallet ringkas & user friendly, transaksi berbasis kategori + pop-up detail, tombol mikrofon AI Soraya, Riwayat Tabungan NabungYuk!!, Paket Lifetime Pro, dan sinkronisasi Cloud penuh.',
    highlights: [
      'Kartu Wallet lebih ringkas (kini lebih informatif dan user friendly).',
      'Transaksi lebih simpel (header berbasis kategori) lengkap dengan pop-up detail saat diketuk.',
      'Kini bisa pakai tombol mikrofon untuk langsung berbicara dengan AI Soraya.',
      'Menu baru Riwayat Tabungan Bulan Ini di NabungYuk!! (Edit & Hapus Catatan tersinkron saldo).',
      'Semua data telah tersinkron penuh ke Firebase Cloud agar data aman saat ganti HP.',
      'Promo Upgrade CENDANA Pro kini hadir dalam 2 pilihan utama: Berlangganan Bulanan atau langsung Lifetime Pro (sekali bayar selamanya).',
    ],
    releaseDate: '2026-11-29',
  },
];

export function sanitizeFeatureUpdateId(raw: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  return cleaned || `upd_${Date.now()}`;
}

export function mergeFeatureUpdatesWithBuiltIns(
  firestoreUpdates: ReadonlyArray<FeatureUpdateItem>,
  builtIns: ReadonlyArray<BuiltInFeatureUpdateSeed> = BUILT_IN_FEATURE_UPDATES
): FeatureUpdateItem[] {
  const byId = new Map<string, FeatureUpdateItem>();
  for (const item of firestoreUpdates) {
    if (!item?.id) continue;
    byId.set(item.id, item);
  }

  for (const seed of builtIns) {
    if (!byId.has(seed.id)) {
      const parsedDateMs = Date.parse(`${seed.releaseDate}T00:00:00Z`);
      byId.set(seed.id, {
        id: seed.id,
        version: seed.version,
        title: seed.title,
        summary: seed.summary,
        highlights: [...seed.highlights],
        releaseDate: seed.releaseDate,
        status: 'pending',
        createdBy: 'system',
        verifiedBy: '',
        createdAtMs: Number.isFinite(parsedDateMs) ? parsedDateMs : Date.now(),
        verifiedAtMs: 0,
        isBuiltInDraft: true,
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    const timeA = a.status === 'verified' ? a.verifiedAtMs || a.createdAtMs : a.createdAtMs;
    const timeB = b.status === 'verified' ? b.verifiedAtMs || b.createdAtMs : b.createdAtMs;
    if (timeB !== timeA) return timeB - timeA;
    return b.releaseDate.localeCompare(a.releaseDate) || b.id.localeCompare(a.id);
  });
}

export function getVerifiedFeatureUpdates(
  updates: ReadonlyArray<FeatureUpdateItem>
): FeatureUpdateItem[] {
  return updates
    .filter((item) => item.status === 'verified')
    .sort((a, b) => {
      const timeA = a.verifiedAtMs || a.createdAtMs;
      const timeB = b.verifiedAtMs || b.createdAtMs;
      if (timeB !== timeA) return timeB - timeA;
      return b.releaseDate.localeCompare(a.releaseDate) || b.id.localeCompare(a.id);
    });
}

export function getPendingFeatureUpdates(
  updates: ReadonlyArray<FeatureUpdateItem>
): FeatureUpdateItem[] {
  return updates
    .filter((item) => item.status === 'pending')
    .sort((a, b) => b.createdAtMs - a.createdAtMs || b.id.localeCompare(a.id));
}

export function countUnreadFeatureUpdates(
  verifiedUpdates: ReadonlyArray<FeatureUpdateItem>,
  seenIds: ReadonlySet<string>
): number {
  let count = 0;
  for (const item of verifiedUpdates) {
    if (item.status === 'verified' && !seenIds.has(item.id)) {
      count += 1;
    }
  }
  return count;
}

export function buildFeatureUpdateToastText(item: Pick<FeatureUpdateItem, 'version' | 'title'>): string {
  const ver = item.version ? `${item.version} · ` : '';
  return `Update Fitur Baru (${ver}${item.title})`;
}

const SEEN_STORAGE_PREFIX = 'kasbon_seen_feature_updates_v1_';

export function readSeenFeatureUpdateIds(uid: string): Set<string> {
  const key = `${SEEN_STORAGE_PREFIX}${uid || 'guest'}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === 'string' && v.length > 0));
    }
  } catch {
    // ignore storage errors
  }
  return new Set();
}

export function saveSeenFeatureUpdateIds(uid: string, ids: ReadonlySet<string>): void {
  const key = `${SEEN_STORAGE_PREFIX}${uid || 'guest'}`;
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(ids).slice(-200)));
  } catch {
    // ignore storage quota errors
  }
}

export function createDemoVerifiedFeatureUpdates(): FeatureUpdateItem[] {
  return BUILT_IN_FEATURE_UPDATES.map((seed) => {
    const ms = Date.parse(`${seed.releaseDate}T08:00:00Z`) || Date.now();
    return {
      ...seed,
      highlights: [...seed.highlights],
      status: 'verified',
      createdBy: 'system',
      verifiedBy: 'FOUNDER',
      createdAtMs: ms,
      verifiedAtMs: ms,
    };
  });
}
