import assert from 'node:assert/strict';
import test from 'node:test';
import type { DeveloperNotification } from '../types/kasbon';
import {
  buildCheckoutNotificationId,
  buildDeveloperNotificationToastText,
  buildEmailRegisterNotificationDraft,
  buildPaidNotificationId,
  buildRegistrationNotificationId,
  buildSubscriptionCheckoutNotificationDraft,
  buildSubscriptionPaidNotificationDraft,
  countUnreadDeveloperNotifications,
  filterDeveloperNotifications,
  formatNotificationRelativeTime,
  mergeDeveloperNotifications,
} from './devNotifications';

test('deterministic notification IDs are sanitized and Firestore-safe', () => {
  assert.equal(buildRegistrationNotificationId('uid-123/abc'), 'reg_uid-123_abc');
  assert.equal(buildCheckoutNotificationId('KBPRO-123!@#'), 'chk_KBPRO-123');
  assert.equal(buildPaidNotificationId('LYNK-REF-99'), 'paid_LYNK-REF-99');
});

test('buildEmailRegisterNotificationDraft normalizes email and display name', () => {
  const draft = buildEmailRegisterNotificationDraft({
    uid: 'user_abc123',
    email: '  Budi@Example.COM  ',
    displayName: 'Budi Santoso',
    providerLabel: 'Email & Kata Sandi',
  });
  assert.equal(draft.id, 'reg_user_abc123');
  assert.equal(draft.type, 'email_register');
  assert.equal(draft.actorEmail, 'budi@example.com');
  assert.equal(draft.actorName, 'Budi Santoso');
  assert.equal(draft.amount, 0);
  assert.match(draft.message, /Budi Santoso/);
  assert.match(draft.message, /budi@example\.com/);
});

test('buildSubscriptionCheckoutNotificationDraft & buildSubscriptionPaidNotificationDraft format Rupiah and cycle', () => {
  const chk = buildSubscriptionCheckoutNotificationDraft({
    uid: 'u1',
    email: 'rani@mail.com',
    planCycle: 'monthly',
    amount: 25000,
    orderId: 'KBPRO-001',
    paymentMethod: 'QRIS',
  });
  assert.equal(chk.id, 'chk_KBPRO-001');
  assert.equal(chk.type, 'subscription_checkout');
  assert.match(chk.title, /Pro Bulanan/);
  assert.match(chk.message, /25\.000/);

  const paid = buildSubscriptionPaidNotificationDraft({
    uid: 'u1',
    email: 'rani@mail.com',
    planCycle: 'lifetime',
    amount: 225000,
    orderId: 'LYNK-900',
    paymentMethod: 'QRIS Lynk.id',
  });
  assert.equal(paid.id, 'paid_LYNK-900');
  assert.equal(paid.type, 'subscription_paid');
  assert.match(paid.title, /Pro Lifetime Lunas/);
  assert.match(paid.message, /225\.000/);
});

test('mergeDeveloperNotifications deduplicates by id, preserves read state, and sorts newest first', () => {
  const fsItems: DeveloperNotification[] = [
    {
      id: 'reg_u1',
      type: 'email_register',
      title: 'Registrasi Akun Baru',
      message: 'u1',
      actorUid: 'u1',
      actorEmail: 'u1@example.com',
      actorName: 'User Satu',
      planCycle: '',
      amount: 0,
      orderId: '',
      paymentMethod: 'Email',
      isRead: true,
      createdAtMs: 1000,
    },
    {
      id: 'chk_o1',
      type: 'subscription_checkout',
      title: 'Checkout Pro Bulanan',
      message: 'chk',
      actorUid: 'u1',
      actorEmail: 'u1@example.com',
      actorName: 'User Satu',
      planCycle: 'monthly',
      amount: 25000,
      orderId: 'o1',
      paymentMethod: 'QRIS',
      isRead: false,
      createdAtMs: 2000,
    },
  ];
  const srvItems: DeveloperNotification[] = [
    {
      id: 'reg_u1',
      type: 'email_register',
      title: 'Registrasi Akun Baru',
      message: 'u1',
      actorUid: 'u1',
      actorEmail: 'u1@example.com',
      actorName: 'User Satu',
      planCycle: '',
      amount: 0,
      orderId: '',
      paymentMethod: 'Email',
      isRead: false,
      createdAtMs: 1005,
    },
    {
      id: 'paid_o1',
      type: 'subscription_paid',
      title: 'Pembayaran Pro Bulanan Lunas',
      message: 'paid',
      actorUid: 'u1',
      actorEmail: 'u1@example.com',
      actorName: 'User Satu',
      planCycle: 'monthly',
      amount: 25000,
      orderId: 'o1',
      paymentMethod: 'QRIS',
      isRead: false,
      createdAtMs: 3000,
    },
  ];

  const merged = mergeDeveloperNotifications(fsItems, srvItems);
  assert.equal(merged.length, 3);
  assert.deepEqual(
    merged.map((m) => m.id),
    ['paid_o1', 'chk_o1', 'reg_u1']
  );
  // reg_u1 was marked read in Firestore so merged copy remains read
  assert.equal(merged[2].isRead, true);
  assert.equal(merged[2].source, 'both');
  assert.equal(countUnreadDeveloperNotifications(merged), 2);
  assert.equal(filterDeveloperNotifications(merged, 'register').length, 1);
  assert.equal(filterDeveloperNotifications(merged, 'payment').length, 2);
});

test('formatNotificationRelativeTime and toast builder output clear Indonesian labels', () => {
  const now = 1_700_000_000_000;
  assert.equal(formatNotificationRelativeTime(now - 10_000, now), 'Baru saja');
  assert.equal(formatNotificationRelativeTime(now - 5 * 60_000, now), '5 menit lalu');
  assert.equal(formatNotificationRelativeTime(now - 3 * 3600_000, now), '3 jam lalu');
  assert.equal(formatNotificationRelativeTime(now - 2 * 86_400_000, now), '2 hari lalu');

  const paidToast = buildDeveloperNotificationToastText({
    id: 'paid_1',
    type: 'subscription_paid',
    title: 'Lunas',
    message: 'Lunas',
    actorUid: 'u1',
    actorEmail: 'andi@mail.com',
    actorName: 'Andi',
    planCycle: 'monthly',
    amount: 25000,
    orderId: 'o1',
    paymentMethod: 'QRIS',
    isRead: false,
    createdAtMs: now,
  });
  assert.match(paidToast, /Langganan Lunas: andi@mail\.com/);
  assert.match(paidToast, /25\.000/);
});
