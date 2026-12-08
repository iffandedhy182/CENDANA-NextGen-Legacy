import test from 'node:test';
import assert from 'node:assert/strict';
import type { FeatureUpdateItem } from '../types/kasbon';
import {
  buildFeatureUpdateToastText,
  countUnreadFeatureUpdates,
  getPendingFeatureUpdates,
  getVerifiedFeatureUpdates,
  mergeFeatureUpdatesWithBuiltIns,
  sanitizeFeatureUpdateId,
} from './featureUpdates';

test('featureUpdates verification gate separates pending GOD MODE queue from verified user feed', () => {
  const builtIns = [
    {
      id: 'upd_v2_6_2',
      version: 'v2.6.2',
      title: 'Riwayat NabungYuk!! & Notif Real-Time',
      summary: 'Update terbaru menunggu verifikasi GOD MODE.',
      highlights: ['Riwayat tabungan bulanan'],
      releaseDate: '2026-11-29',
    },
  ];

  // Before GOD MODE verifies, built-in update appears strictly as pending (NOT visible to regular users)
  const beforeVerify = mergeFeatureUpdatesWithBuiltIns([], builtIns);
  assert.equal(getPendingFeatureUpdates(beforeVerify).length, 1);
  assert.equal(getVerifiedFeatureUpdates(beforeVerify).length, 0);

  // After GOD MODE verifies in Firestore, it moves out of pending and into verified user feed
  const firestoreVerified: FeatureUpdateItem[] = [
    {
      id: 'upd_v2_6_2',
      version: 'v2.6.2',
      title: 'Riwayat NabungYuk!! & Notif Real-Time',
      summary: 'Update terbaru sudah diverifikasi.',
      highlights: ['Riwayat tabungan bulanan'],
      releaseDate: '2026-11-29',
      status: 'verified',
      createdBy: 'GOD MODE',
      verifiedBy: 'GOD MODE',
      createdAtMs: 1_700_000_000_000,
      verifiedAtMs: 1_700_000_050_000,
    },
    {
      id: 'upd_v2_6_3_draft',
      version: 'v2.6.3',
      title: 'Draft Update Berikutnya',
      summary: 'Masih pending.',
      highlights: [],
      releaseDate: '2026-12-01',
      status: 'pending',
      createdBy: 'GOD MODE',
      verifiedBy: '',
      createdAtMs: 1_700_000_100_000,
      verifiedAtMs: 0,
    },
  ];

  const afterVerify = mergeFeatureUpdatesWithBuiltIns(firestoreVerified, builtIns);
  assert.equal(getPendingFeatureUpdates(afterVerify).length, 1);
  assert.equal(getPendingFeatureUpdates(afterVerify)[0].id, 'upd_v2_6_3_draft');

  const verifiedForUsers = getVerifiedFeatureUpdates(afterVerify);
  assert.equal(verifiedForUsers.length, 1);
  assert.equal(verifiedForUsers[0].id, 'upd_v2_6_2');

  // Unread counting tracks seen IDs accurately
  assert.equal(countUnreadFeatureUpdates(verifiedForUsers, new Set()), 1);
  assert.equal(countUnreadFeatureUpdates(verifiedForUsers, new Set(['upd_v2_6_2'])), 0);

  // Sanitization & toast text helpers
  assert.equal(sanitizeFeatureUpdateId('upd v2.6.2!! / test'), 'upd_v2_6_2_test');
  assert.equal(
    buildFeatureUpdateToastText({ version: 'v2.6.2', title: 'Update Baru' }),
    'Update Fitur Baru (v2.6.2 · Update Baru)'
  );
});
