import type { Wallet } from '../types/kasbon';

const LOW_BALANCE_STORAGE_KEY = 'kasbon_wallet_low_balance_thresholds_v1';

/** Default low-balance alert threshold (Rp 100.000) unless user overrides or sets to 0 (disabled). */
export const DEFAULT_LOW_BALANCE_THRESHOLD = 100_000;

export const LOW_BALANCE_PRESET_AMOUNTS: ReadonlyArray<{ value: number; label: string }> = [
  { value: 0, label: 'Nonaktif' },
  { value: 50_000, label: '50 rb' },
  { value: 100_000, label: '100 rb' },
  { value: 250_000, label: '250 rb' },
  { value: 500_000, label: '500 rb' },
  { value: 1_000_000, label: '1 jt' },
];

export type WalletLowBalanceThresholdMap = Record<string, number>;

export interface WalletLowBalanceStatus {
  threshold: number;
  isEnabled: boolean;
  isLow: boolean;
  deficit: number;
}

export function sanitizeThresholdValue(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(100_000_000_000, Math.round(num));
}

export function loadWalletLowBalanceThresholds(): WalletLowBalanceThresholdMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOW_BALANCE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: WalletLowBalanceThresholdMap = {};
    for (const [walletId, val] of Object.entries(parsed)) {
      if (typeof walletId === 'string' && walletId.trim()) {
        clean[walletId] = sanitizeThresholdValue(val);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveWalletLowBalanceThreshold(
  currentMap: WalletLowBalanceThresholdMap,
  walletId: string,
  threshold: number
): WalletLowBalanceThresholdMap {
  const next: WalletLowBalanceThresholdMap = {
    ...currentMap,
    [walletId]: sanitizeThresholdValue(threshold),
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOW_BALANCE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function getEffectiveLowBalanceThreshold(
  walletId: string,
  thresholds: WalletLowBalanceThresholdMap
): number {
  if (Object.prototype.hasOwnProperty.call(thresholds, walletId)) {
    return sanitizeThresholdValue(thresholds[walletId]);
  }
  return DEFAULT_LOW_BALANCE_THRESHOLD;
}

export function resolveWalletLowBalanceStatus(
  wallet: Pick<Wallet, 'id' | 'balance'>,
  thresholds: WalletLowBalanceThresholdMap
): WalletLowBalanceStatus {
  const threshold = getEffectiveLowBalanceThreshold(wallet.id, thresholds);
  const isEnabled = threshold > 0;
  const balance = Number(wallet.balance) || 0;
  const isLow = isEnabled && balance < threshold;
  const deficit = isLow ? Math.max(0, threshold - balance) : 0;
  return { threshold, isEnabled, isLow, deficit };
}
