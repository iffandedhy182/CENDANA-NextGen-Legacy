import assert from 'node:assert/strict';
import test from 'node:test';
import {
  cleanVoiceTranscript,
  formatRecordingDuration,
  isAllowedVoiceAudioMime,
  normalizeAudioMimeType,
  parseSpokenTransactionFallback,
  pickSupportedRecordingMimeType,
} from './voiceInputHelper';

test('normalizeAudioMimeType strips codecs and normalizes mobile MIME variants', () => {
  assert.equal(normalizeAudioMimeType('audio/webm;codecs=opus'), 'audio/webm');
  assert.equal(normalizeAudioMimeType('audio/x-m4a'), 'audio/mp4');
  assert.equal(normalizeAudioMimeType('audio/x-wav'), 'audio/wav');
  assert.equal(isAllowedVoiceAudioMime('audio/webm;codecs=opus'), true);
  assert.equal(isAllowedVoiceAudioMime('audio/mp4'), true);
  assert.equal(isAllowedVoiceAudioMime('application/javascript'), false);
});

test('pickSupportedRecordingMimeType picks preferred supported codec safely', () => {
  const picked = pickSupportedRecordingMimeType((m) => m === 'audio/mp4');
  assert.equal(picked, 'audio/mp4');
  assert.equal(pickSupportedRecordingMimeType(() => false), '');
});

test('formatRecordingDuration and cleanVoiceTranscript sanitize formatting', () => {
  assert.equal(formatRecordingDuration(0), '0:00');
  assert.equal(formatRecordingDuration(9), '0:09');
  assert.equal(formatRecordingDuration(45), '0:45');
  assert.equal(cleanVoiceTranscript('  "Abis jajan kopi 25 ribu pake GoPay"  '), 'Abis jajan kopi 25 ribu pake GoPay');
  assert.equal(cleanVoiceTranscript('```txt\nMakan siang 35rb\n```'), 'Makan siang 35rb');
});

test('parseSpokenTransactionFallback extracts Indonesian voice transaction phrases accurately', () => {
  const kopi = parseSpokenTransactionFallback('Abis jajan kopi 25 ribu pake GoPay');
  assert.ok(kopi);
  assert.equal(kopi.amount, 25000);
  assert.equal(kopi.type, 'expense');
  assert.equal(kopi.walletKeyword, 'gopay');
  assert.equal(kopi.categoryKeyword, 'makan');
  assert.match(kopi.title.toLowerCase(), /jajan kopi/);

  const gaji = parseSpokenTransactionFallback('Gaji masuk 7,5 juta ke BCA');
  assert.ok(gaji);
  assert.equal(gaji.amount, 7_500_000);
  assert.equal(gaji.type, 'income');
  assert.equal(gaji.walletKeyword, 'bca');

  assert.equal(parseSpokenTransactionFallback('Total saldo dompetku tinggal berapa?'), null);
});
