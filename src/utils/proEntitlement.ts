export const PRO_TRIAL_WINDOW_MS = 7 * 86_400_000;

export interface FirestoreRestValue {
  stringValue?: string;
  timestampValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
}

export interface FirestoreRestUserFields {
  plan?: FirestoreRestValue;
  planStatus?: FirestoreRestValue;
  planCycle?: FirestoreRestValue;
  expiresAt?: FirestoreRestValue;
  createdAt?: FirestoreRestValue;
}

export interface ServerEntitlementLike {
  plan?: string;
  planStatus?: string;
  planCycle?: string;
  expiresAt?: string;
}

export function isActiveServerEntitlement(
  entitlement: ServerEntitlementLike | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!entitlement) return false;
  if (entitlement.plan !== 'pro' || entitlement.planStatus !== 'active') {
    return false;
  }
  const expiry = (entitlement.expiresAt || '').trim();
  if (entitlement.planCycle === 'lifetime' && !expiry) {
    return true;
  }
  if (!expiry) {
    return entitlement.planCycle !== 'trial';
  }
  const expMs = Date.parse(expiry);
  return Number.isFinite(expMs) && expMs > nowMs;
}

export function evaluateFirestoreRestProAccess(
  fields: FirestoreRestUserFields | null | undefined,
  nowMs: number = Date.now()
): boolean {
  if (!fields) return false;
  const plan = (fields.plan?.stringValue || '').trim().toLowerCase();
  const planStatus = (fields.planStatus?.stringValue || 'active').trim().toLowerCase();
  const planCycle = (fields.planCycle?.stringValue || (plan === 'pro' ? 'monthly' : 'starter'))
    .trim()
    .toLowerCase();
  let expiresAt = (
    fields.expiresAt?.stringValue ||
    fields.expiresAt?.timestampValue ||
    ''
  ).trim();

  if (plan !== 'pro' || planStatus !== 'active') {
    return false;
  }

  // Enforce 7-day maximum window for self-registered email trial based on profile creation timestamp
  if (planCycle === 'trial') {
    const rawCreated = (
      fields.createdAt?.timestampValue ||
      fields.createdAt?.stringValue ||
      ''
    ).trim();
    const createdMs = rawCreated ? Date.parse(rawCreated) : NaN;
    const maxTrialExpiryMs = Number.isFinite(createdMs)
      ? createdMs + PRO_TRIAL_WINDOW_MS
      : NaN;
    const parsedExpiryMs = expiresAt ? Date.parse(expiresAt) : NaN;
    if (Number.isFinite(maxTrialExpiryMs)) {
      const cappedMs = Number.isFinite(parsedExpiryMs)
        ? Math.min(parsedExpiryMs, maxTrialExpiryMs)
        : maxTrialExpiryMs;
      expiresAt = new Date(cappedMs).toISOString();
    }
    const trialExpMs = expiresAt ? Date.parse(expiresAt) : NaN;
    return Number.isFinite(trialExpMs) && trialExpMs > nowMs;
  }

  if (planCycle === 'lifetime' && !expiresAt) {
    return true;
  }

  if (!expiresAt) {
    return true;
  }

  const expiryMs = Date.parse(expiresAt);
  return Number.isFinite(expiryMs) && expiryMs > nowMs;
}
