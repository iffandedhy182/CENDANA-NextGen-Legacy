import type {
  DeveloperNotification,
  DeveloperNotificationType,
} from '../types/kasbon';

export type DeveloperNotificationFilter = 'all' | 'register' | 'payment';

export function clampNotificationText(raw: string | undefined | null, maxLen: number): string {
  const cleaned = String(raw ?? '').trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

export function sanitizeNotificationIdSegment(raw: string | undefined | null, maxLen = 96): string {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!cleaned) return 'evt';
  return cleaned.slice(0, maxLen);
}

export function buildRegistrationNotificationId(uid: string): string {
  return `reg_${sanitizeNotificationIdSegment(uid, 100)}`;
}

export function buildCheckoutNotificationId(orderId: string): string {
  return `chk_${sanitizeNotificationIdSegment(orderId, 100)}`;
}

export function buildPaidNotificationId(orderId: string): string {
  return `paid_${sanitizeNotificationIdSegment(orderId, 100)}`;
}

export function formatPlanCycleLabel(cycle: string | undefined | null): string {
  if (cycle === 'lifetime' || cycle === 'yearly') return 'Pro Lifetime';
  if (cycle === 'monthly') return 'Pro Bulanan';
  return 'CENDANA Pro';
}

export function formatIdrCompact(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export interface DeveloperNotificationDraft {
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
}

export function buildEmailRegisterNotificationDraft(params: {
  uid: string;
  email: string;
  displayName?: string;
  providerLabel?: string;
}): DeveloperNotificationDraft {
  const cleanEmail = clampNotificationText(params.email.toLowerCase(), 200) || 'pengguna@kasbon.app';
  const cleanName =
    clampNotificationText(params.displayName, 100) ||
    cleanEmail.split('@')[0] ||
    'Pengguna Baru';
  const provider = clampNotificationText(params.providerLabel, 40) || 'Email';

  return {
    id: buildRegistrationNotificationId(params.uid),
    type: 'email_register',
    title: clampNotificationText('Registrasi Akun Baru', 120),
    message: clampNotificationText(
      `${cleanName} (${cleanEmail}) baru mendaftar via ${provider}.`,
      360
    ),
    actorUid: sanitizeNotificationIdSegment(params.uid, 128),
    actorEmail: cleanEmail,
    actorName: cleanName,
    planCycle: '',
    amount: 0,
    orderId: '',
    paymentMethod: provider,
  };
}

export function buildSubscriptionCheckoutNotificationDraft(params: {
  uid: string;
  email: string;
  displayName?: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  orderId: string;
  paymentMethod?: string;
}): DeveloperNotificationDraft {
  const cleanEmail = clampNotificationText(params.email.toLowerCase(), 200) || 'pengguna@kasbon.app';
  const cleanName =
    clampNotificationText(params.displayName, 100) ||
    cleanEmail.split('@')[0] ||
    'Pelanggan CENDANA';
  const safeAmount = Math.max(0, Math.min(100_000_000, Math.round(params.amount || 0)));
  const cleanOrderId = clampNotificationText(params.orderId, 80);
  const methodLabel = clampNotificationText(params.paymentMethod || 'Lynk.id', 40) || 'Lynk.id';
  const cycleLabel = formatPlanCycleLabel(params.planCycle);

  return {
    id: buildCheckoutNotificationId(cleanOrderId || `${params.uid}_${Date.now()}`),
    type: 'subscription_checkout',
    title: clampNotificationText(`Checkout ${cycleLabel}`, 120),
    message: clampNotificationText(
      `${cleanName} (${cleanEmail}) membuka pembayaran ${cycleLabel} ${formatIdrCompact(safeAmount)} via ${methodLabel}.`,
      360
    ),
    actorUid: sanitizeNotificationIdSegment(params.uid, 128),
    actorEmail: cleanEmail,
    actorName: cleanName,
    planCycle: params.planCycle,
    amount: safeAmount,
    orderId: cleanOrderId,
    paymentMethod: methodLabel,
  };
}

export function buildSubscriptionPaidNotificationDraft(params: {
  uid?: string;
  email: string;
  displayName?: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  orderId: string;
  paymentMethod?: string;
}): DeveloperNotificationDraft {
  const cleanEmail = clampNotificationText(params.email.toLowerCase(), 200) || 'pelanggan@kasbon.app';
  const cleanName =
    clampNotificationText(params.displayName, 100) ||
    cleanEmail.split('@')[0] ||
    'Pelanggan Pro';
  const safeAmount = Math.max(0, Math.min(100_000_000, Math.round(params.amount || 0)));
  const cleanOrderId = clampNotificationText(params.orderId, 80);
  const methodLabel = clampNotificationText(params.paymentMethod || 'Lynk.id', 40) || 'Lynk.id';
  const cycleLabel = formatPlanCycleLabel(params.planCycle);

  return {
    id: buildPaidNotificationId(cleanOrderId || `${Date.now()}`),
    type: 'subscription_paid',
    title: clampNotificationText(`Pembayaran ${cycleLabel} Lunas`, 120),
    message: clampNotificationText(
      `${cleanName} (${cleanEmail}) berhasil membayar ${cycleLabel} sebesar ${formatIdrCompact(safeAmount)} via ${methodLabel}.`,
      360
    ),
    actorUid: params.uid ? sanitizeNotificationIdSegment(params.uid, 128) : '',
    actorEmail: cleanEmail,
    actorName: cleanName,
    planCycle: params.planCycle,
    amount: safeAmount,
    orderId: cleanOrderId,
    paymentMethod: methodLabel,
  };
}

export function mergeDeveloperNotifications(
  firestoreItems: DeveloperNotification[],
  serverItems: DeveloperNotification[],
  maxItems = 100
): DeveloperNotification[] {
  const merged = new Map<string, DeveloperNotification>();

  for (const item of firestoreItems) {
    if (!item?.id) continue;
    merged.set(item.id, {
      ...item,
      source: 'firestore',
    });
  }

  for (const item of serverItems) {
    if (!item?.id) continue;
    const existing = merged.get(item.id);
    if (!existing) {
      merged.set(item.id, {
        ...item,
        source: 'server',
      });
    } else {
      merged.set(item.id, {
        ...existing,
        ...item,
        // Keep read status if marked read in either store
        isRead: Boolean(existing.isRead || item.isRead),
        createdAtMs: Math.max(existing.createdAtMs || 0, item.createdAtMs || 0),
        actorName: existing.actorName || item.actorName,
        actorEmail: existing.actorEmail || item.actorEmail,
        source: 'both',
      });
    }
  }

  return Array.from(merged.values())
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
    .slice(0, maxItems);
}

export function countUnreadDeveloperNotifications(items: DeveloperNotification[]): number {
  let count = 0;
  for (const item of items) {
    if (!item.isRead) count += 1;
  }
  return count;
}

export function filterDeveloperNotifications(
  items: DeveloperNotification[],
  filter: DeveloperNotificationFilter
): DeveloperNotification[] {
  if (filter === 'register') {
    return items.filter((item) => item.type === 'email_register');
  }
  if (filter === 'payment') {
    return items.filter(
      (item) => item.type === 'subscription_paid' || item.type === 'subscription_checkout'
    );
  }
  return items;
}

export function formatNotificationRelativeTime(createdAtMs: number, nowMs = Date.now()): string {
  if (!Number.isFinite(createdAtMs) || createdAtMs <= 0) {
    return 'Baru saja';
  }
  const diffSec = Math.max(0, Math.floor((nowMs - createdAtMs) / 1000));
  if (diffSec < 45) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return new Date(createdAtMs).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function buildDeveloperNotificationToastText(item: DeveloperNotification): string {
  const emailPart = item.actorEmail || item.actorName || 'Pengguna baru';
  if (item.type === 'subscription_paid') {
    const amountStr = item.amount > 0 ? ` (${formatIdrCompact(item.amount)})` : '';
    return `Langganan Lunas: ${emailPart}${amountStr}`;
  }
  if (item.type === 'subscription_checkout') {
    return `Checkout Pro Baru: ${emailPart}`;
  }
  return `Registrasi Email Baru: ${emailPart}`;
}
