import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildKasBonUserGuidePdfDoc,
  DEFAULT_OFFICIAL_GUIDE,
  DEVELOPER_GUIDE_CHAPTERS,
  normalizeOfficialGuideConfig,
} from './developerGuideData';
import { DEFAULT_LEGAL_DOCS } from '../config/legalDocs';

test('normalizeOfficialGuideConfig falls back safely to defaults when empty or invalid', () => {
  const normalized = normalizeOfficialGuideConfig(null);
  assert.equal(normalized.chapters.length, DEVELOPER_GUIDE_CHAPTERS.length);
  assert.equal(normalized.introNote, DEFAULT_OFFICIAL_GUIDE.introNote);
  assert.equal(normalized.chapters[0]?.number, '01');
});

test('normalizeOfficialGuideConfig preserves edited chapters, re-numbers cleanly, and sanitizes bounds', () => {
  const edited = normalizeOfficialGuideConfig({
    introNote: '  Panduan terbaru v2.5 untuk seluruh user Pro & Starter.  ',
    chapters: [
      {
        id: 'bab custom 1',
        number: '99',
        title: 'Cara Pakai Scan Struk Soraya',
        badge: 'Khusus Pro',
        summary: 'Upload foto struk dari kamera HP agar otomatis tercatat.',
        steps: ['Buka menu Soraya', 'Pilih foto struk', '   '],
        proTip: 'Pastikan foto terang.',
      },
      {
        id: 'invalid-empty',
        number: '02',
        title: '   ',
        badge: 'Gratis & Pro',
        summary: 'Should be skipped',
        steps: ['step'],
        proTip: '',
      },
    ],
    updatedBy: 'kstudioproject182@gmail.com',
  });

  assert.equal(edited.introNote, 'Panduan terbaru v2.5 untuk seluruh user Pro & Starter.');
  assert.equal(edited.chapters.length, 1);
  assert.equal(edited.chapters[0]?.number, '01');
  assert.equal(edited.chapters[0]?.id, 'bab-custom-1');
  assert.deepEqual(edited.chapters[0]?.steps, ['Buka menu Soraya', 'Pilih foto struk']);
});

test('default official guide chapters do not mention Apple Sign-In', () => {
  const serialized = JSON.stringify(DEVELOPER_GUIDE_CHAPTERS).toLowerCase();
  assert.equal(serialized.includes('apple'), false);
});

test('normalizeOfficialGuideConfig backfills default captureFileNames for existing chapter IDs', () => {
  const syncedWithoutCaptures = normalizeOfficialGuideConfig({
    introNote: DEFAULT_OFFICIAL_GUIDE.introNote,
    chapters: DEVELOPER_GUIDE_CHAPTERS.map(({ captureFileNames: _omit, ...rest }) => rest),
  });
  assert.deepEqual(syncedWithoutCaptures.chapters[0]?.captureFileNames, ['01-login-page.png']);
  assert.deepEqual(syncedWithoutCaptures.chapters[5]?.captureFileNames, [
    '07-nabungyuk.png',
    '09-pengingat-tagihan.png',
    '10-investasi.png',
    '11-pinjaman.png',
  ]);
  assert.deepEqual(syncedWithoutCaptures.chapters[7]?.captureFileNames, [
    '08-laporan-keuangan.png',
    '13-pilihan-avatar-2d.png',
    '14-kasbon-subscription.png',
  ]);
});

test('buildKasBonUserGuidePdfDoc renders cleanly with custom GOD MODE latestRelease and expected filename', () => {
  const { doc, fileName } = buildKasBonUserGuidePdfDoc(
    DEFAULT_OFFICIAL_GUIDE,
    'v2.0.1',
    {},
    {
      version: 'v2.0.1',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Tampilan Wallet Baru, Fitur baru di AI Soraya, Riwayat NabungYuk!!',
      highlights: [
        'Kartu Wallet lebih ringkas (kini lebih informatif dan user friendly).',
        'Kini bisa pakai tombol mikrofon untuk langsung berbicara dengan AI Soraya',
      ],
    }
  );
  assert.equal(fileName, 'Panduan-Penggunaan-CENDANA-v2.0.1.pdf');
  assert.ok(doc.getNumberOfPages() >= 1);
});

test('DEFAULT_LEGAL_DOCS matches GOD MODE v1.0.0–v2.0.1 changelog features without obsolete packages', () => {
  const serialized = JSON.stringify(DEFAULT_LEGAL_DOCS);
  assert.ok(serialized.includes('Berlangganan Bulanan'));
  assert.ok(serialized.includes('Lifetime Pro'));
  assert.ok(serialized.includes('mikrofon'));
  assert.ok(serialized.includes('Riwayat Tabungan Bulan Ini'));
  assert.ok(serialized.includes('Firebase Cloud'));
});
