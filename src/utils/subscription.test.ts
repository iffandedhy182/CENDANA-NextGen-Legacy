import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateFirestoreRestProAccess,
  isActiveServerEntitlement,
} from './proEntitlement';
import {
  isAllowedLynkPaymentUrl,
  isDefaultPlaceholderPaymentLink,
  isSuperuserEmail,
  normalizePricingConfig,
  PAYWALL_FEATURE_COPY,
  PRO_PRICING,
  sanitizeLynkPaymentUrl,
  resolveSubscriptionState,
  SUPERUSER_EMAIL,
  SUPERUSER_EMAILS,
} from './subscription';
import type { UserProfile } from '../types/kasbon';

const baseProfile: UserProfile = {
  uid: 'user-1',
  displayName: 'Budi',
  workspaceName: 'KasBon Budi',
  email: 'budi@example.com',
  reminderLeadDays: 3,
  autoReminderEnabled: true,
  plan: 'free',
  planStatus: 'active',
  planCycle: 'starter',
  expiresAt: '',
};

test('evaluateFirestoreRestProAccess denies Starter Free, missing, cancelled, and expired Pro users', () => {
  const now = Date.parse('2026-11-24T12:00:00.000Z');

  assert.equal(evaluateFirestoreRestProAccess(null, now), false);
  assert.equal(evaluateFirestoreRestProAccess({}, now), false);

  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'free' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'starter' },
      },
      now
    ),
    false
  );

  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'cancelled' },
        planCycle: { stringValue: 'monthly' },
        expiresAt: { stringValue: '2026-12-24T12:00:00.000Z' },
      },
      now
    ),
    false
  );

  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'monthly' },
        expiresAt: { stringValue: '2026-11-20T00:00:00.000Z' },
      },
      now
    ),
    false
  );
});

test('evaluateFirestoreRestProAccess allows active paid Pro and caps 7-day trial strictly', () => {
  const now = Date.parse('2026-11-24T12:00:00.000Z');

  // Active monthly Pro
  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'monthly' },
        expiresAt: { stringValue: '2026-12-24T12:00:00.000Z' },
      },
      now
    ),
    true
  );

  // Active lifetime Pro
  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'lifetime' },
        expiresAt: { stringValue: '' },
      },
      now
    ),
    true
  );

  // Active trial within 7 days
  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'trial' },
        createdAt: { timestampValue: '2026-11-20T12:00:00.000Z' },
        expiresAt: { stringValue: '2026-11-27T12:00:00.000Z' },
      },
      now
    ),
    true
  );

  // Trial older than 7 days is denied even if expiresAt was pushed far in future
  assert.equal(
    evaluateFirestoreRestProAccess(
      {
        plan: { stringValue: 'pro' },
        planStatus: { stringValue: 'active' },
        planCycle: { stringValue: 'trial' },
        createdAt: { timestampValue: '2026-11-10T12:00:00.000Z' },
        expiresAt: { stringValue: '2027-01-01T00:00:00.000Z' },
      },
      now
    ),
    false
  );
});

test('isActiveServerEntitlement validates active Pro server entitlements accurately', () => {
  const now = Date.parse('2026-11-24T12:00:00.000Z');
  assert.equal(isActiveServerEntitlement(null, now), false);
  assert.equal(
    isActiveServerEntitlement({ plan: 'free', planStatus: 'active', planCycle: 'starter', expiresAt: '' }, now),
    false
  );
  assert.equal(
    isActiveServerEntitlement(
      { plan: 'pro', planStatus: 'active', planCycle: 'yearly', expiresAt: '2027-11-24T12:00:00.000Z' },
      now
    ),
    true
  );
  assert.equal(
    isActiveServerEntitlement(
      { plan: 'pro', planStatus: 'active', planCycle: 'monthly', expiresAt: '2026-11-01T00:00:00.000Z' },
      now
    ),
    false
  );
});

test('resolveSubscriptionState restricts Starter Free & Demo users and exposes ai_advisor paywall copy', () => {
  const starterState = resolveSubscriptionState({
    profile: baseProfile,
    authEmail: 'budi@example.com',
    emailVerified: true,
    isDemoMode: false,
  });
  assert.equal(starterState.isPro, false);
  assert.equal(starterState.plan, 'free');

  const demoState = resolveSubscriptionState({
    profile: baseProfile,
    authEmail: SUPERUSER_EMAIL,
    emailVerified: true,
    isDemoMode: true,
  });
  assert.equal(demoState.isPro, false);

  for (const devEmail of SUPERUSER_EMAILS) {
    assert.equal(isSuperuserEmail(devEmail), true);
    assert.equal(isSuperuserEmail(`  ${devEmail.toUpperCase()}  `), true);

    const unverifiedDev = resolveSubscriptionState({
      profile: { ...baseProfile, email: devEmail },
      authEmail: devEmail,
      emailVerified: false,
      isDemoMode: false,
    });
    assert.equal(unverifiedDev.isPro, false);
    assert.equal(unverifiedDev.isSuperuser, false);

    const verifiedDev = resolveSubscriptionState({
      profile: { ...baseProfile, email: devEmail },
      authEmail: devEmail,
      emailVerified: true,
      isDemoMode: false,
    });
    if (devEmail === 'iffandedhy182@gmail.com') {
      assert.equal(verifiedDev.isConcierge, true);
      assert.equal(verifiedDev.isFounder, false);
      assert.equal(verifiedDev.isSuperuser, false);
      // Commercial entitlement separation: baseProfile without Pro entitlement defaults to starter
      assert.equal(verifiedDev.isPro, false);
    } else {
      assert.equal(verifiedDev.isFounder, true);
      assert.equal(verifiedDev.isSuperuser, true);
      assert.equal(verifiedDev.isConcierge, false);
      assert.equal(verifiedDev.isPro, true);
      assert.equal(verifiedDev.planCycle, 'lifetime');
    }
  }

  assert.deepEqual([...SUPERUSER_EMAILS], [
    'kstudioproject182@gmail.com',
    'iffandedhy182@gmail.com',
  ]);
  assert.equal(isSuperuserEmail('founder@kstudioproject.com'), false);
  assert.equal(isSuperuserEmail('budi@example.com'), false);

  assert.ok(PAYWALL_FEATURE_COPY.ai_advisor.title.includes('AI Advisor'));
  assert.match(PAYWALL_FEATURE_COPY.ai_advisor.subtitle, /CENDANA Pro/i);
});

test('normalizePricingConfig enforces Lynk.id payment links and detects placeholders', () => {
  assert.equal(isAllowedLynkPaymentUrl('https://lynk.id/kasbonofficial/kasbon-pro-monthly'), true);
  assert.equal(isAllowedLynkPaymentUrl('https://pay.lynk.id/kasbon/pro'), true);
  assert.equal(isAllowedLynkPaymentUrl('https://example.com/payment-links/KasBonPRO'), false);
  assert.equal(isAllowedLynkPaymentUrl('http://lynk.id/insecure'), false);

  const nonLynkNormalized = normalizePricingConfig({
    monthlyPaymentLink: 'https://example.com/payment-links/non-lynk-monthly',
    yearlyPaymentLink: 'https://checkout.othergateway.co.id/yearly',
  });

  assert.equal(nonLynkNormalized.monthlyPaymentLink, PRO_PRICING.monthlyPaymentLink);
  assert.equal(nonLynkNormalized.yearlyPaymentLink, PRO_PRICING.yearlyPaymentLink);
  assert.equal(isDefaultPlaceholderPaymentLink(nonLynkNormalized.monthlyPaymentLink), true);
  assert.equal(isDefaultPlaceholderPaymentLink('https://example.com/non-lynk'), true);
  assert.equal(
    sanitizeLynkPaymentUrl('https://example.com/invalid', PRO_PRICING.monthlyPaymentLink),
    PRO_PRICING.monthlyPaymentLink
  );

  const validLynk = normalizePricingConfig({
    monthlyPaymentLink: 'https://lynk.id/kasbonofficial/kasbon-pro-monthly',
    yearlyPaymentLink: 'https://lynk.id/kasbonofficial/kasbon-pro-lifetime',
    yearlyBadge: 'Gratis 3 Bulan',
  });
  assert.equal(validLynk.monthlyPaymentLink, 'https://lynk.id/kasbonofficial/kasbon-pro-monthly');
  assert.equal(validLynk.yearlyPaymentLink, 'https://lynk.id/kasbonofficial/kasbon-pro-lifetime');
  assert.equal(validLynk.yearlyBadge, 'SEKALI BAYAR • LIFETIME PRO');
  assert.equal(isDefaultPlaceholderPaymentLink('https://lynk.id/kasbonofficial/kasbon-pro-monthly'), false);
  assert.equal(isDefaultPlaceholderPaymentLink('https://lynk.id/kasbon/pro-tahunan'), true);
});
