import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildGodModeFeatureUpdateQueue,
  detectPendingPublishRelease,
  formatReleaseDisplayDate,
  syncLegalDocsWithRelease,
  syncOfficialGuideWithRelease,
  upsertReleaseIntoAboutConfig,
} from './releaseSync.ts';
import { DEFAULT_ABOUT_APP_CONFIG } from './changelogConfig.ts';
import { DEFAULT_LEGAL_DOCS } from '../config/legalDocs.ts';
import { DEFAULT_OFFICIAL_GUIDE } from './developerGuideData.ts';
import type { FeatureUpdateItem } from '../types/kasbon.ts';

function walkFiles(dirPath: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile() && /\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('buildGodModeFeatureUpdateQueue creates pending GOD MODE approval candidate for new AI Studio publish', () => {
  const existingVerified: FeatureUpdateItem[] = [
    {
      id: 'upd_v2_6_5_big_update',
      version: 'v2.0.1',
      title: 'Update v2.0.1',
      summary: 'Existing v2.0.1 verified update',
      highlights: ['Wallet ringkas'],
      releaseDate: '2026-11-29',
      status: 'verified',
      createdBy: 'system',
      verifiedBy: 'FOUNDER',
      createdAtMs: 1700000000000,
      verifiedAtMs: 1700000005000,
    },
  ];

  const manifest = {
    publishedVersion: 'v2.1.0',
    releaseType: 'Fitur Baru',
    candidate: {
      id: 'upd_publish_v2_1_0',
      version: 'v2.1.0',
      title: 'Update v2.1.0: Auto Sync AI Studio',
      summary: 'Deteksi publish otomatis dengan gerbang persetujuan FOUNDER',
      highlights: ['Auto deteksi publish AI Studio', 'Sinkronisasi real-time dokumen resmi'],
      releaseDate: '2026-12-01',
      displayDate: 'Desember 2026',
    },
    security: {
      apiKeyServerOnly: true,
      geminiConfigured: true,
    },
    checkedAt: '2026-12-01T00:00:00.000Z',
  };

  const queue = buildGodModeFeatureUpdateQueue({
    firestoreUpdates: existingVerified,
    manifest,
  });

  const pending = queue.find((item) => item.version === 'v2.1.0');
  assert.ok(pending, 'New published version v2.1.0 should enter GOD MODE queue');
  assert.equal(pending.status, 'pending');
  assert.equal(pending.isBuiltInDraft, true);

  const detected = detectPendingPublishRelease({
    godModeQueue: queue,
    aboutConfig: DEFAULT_ABOUT_APP_CONFIG,
    manifest,
  });
  assert.equal(detected?.version, 'v2.1.0');
});

test('buildGodModeFeatureUpdateQueue does NOT duplicate already-verified manifest version', () => {
  const existingVerified: FeatureUpdateItem[] = [
    {
      id: 'upd_v2_6_5_big_update',
      version: 'v2.0.1',
      title: 'Update v2.0.1',
      summary: 'Existing verified',
      highlights: ['Item 1'],
      releaseDate: '2026-11-29',
      status: 'verified',
      createdBy: 'system',
      verifiedBy: 'FOUNDER',
      createdAtMs: 1700000000000,
      verifiedAtMs: 1700000005000,
    },
  ];

  const queue = buildGodModeFeatureUpdateQueue({
    firestoreUpdates: existingVerified,
    manifest: {
      publishedVersion: 'v2.0.1',
      releaseType: 'Pembaruan & Maintenance',
      candidate: {
        id: 'upd_publish_v2_0_1',
        version: 'v2.0.1',
        title: 'Update v2.0.1',
        summary: 'Same version',
        highlights: ['Item 1'],
        releaseDate: '2026-11-29',
        displayDate: 'November 2026',
      },
      security: { apiKeyServerOnly: true, geminiConfigured: true },
      checkedAt: '2026-11-29T00:00:00.000Z',
    },
  });

  assert.equal(queue.length, 1);
  assert.equal(queue[0].status, 'verified');
});

test('upsertReleaseIntoAboutConfig puts approved release at top and deduplicates version case-insensitively', () => {
  const updated = upsertReleaseIntoAboutConfig(DEFAULT_ABOUT_APP_CONFIG, {
    version: 'v2.2.0',
    date: '2026-12-05',
    type: 'Fitur Baru',
    summary: 'Rilis Otomatis Terverifikasi',
    highlights: ['Poin A', 'Poin B'],
  });

  assert.equal(updated.releases[0].version, 'v2.2.0');
  assert.equal(updated.releases[0].date, 'Desember 2026');
  assert.equal(updated.releases.filter((r) => r.version === 'v2.2.0').length, 1);
  assert.ok(updated.releases.length <= 30);

  // Updating existing version in-place without adding duplicate
  const updatedAgain = upsertReleaseIntoAboutConfig(updated, {
    version: 'V2.2.0',
    date: '2026-12-06',
    type: 'Pembaruan & Maintenance',
    summary: 'Revisi Rilis',
    highlights: ['Poin C'],
  });
  assert.equal(updatedAgain.releases[0].summary, 'Revisi Rilis');
  assert.equal(
    updatedAgain.releases.filter((r) => r.version.toLowerCase() === 'v2.2.0').length,
    1
  );
});

test('syncLegalDocsWithRelease updates privacy, terms, and refund while keeping custom sections within Firestore limits', () => {
  const synced = syncLegalDocsWithRelease(DEFAULT_LEGAL_DOCS, {
    version: 'v2.2.0',
    date: '2026-12-05',
    summary: 'Sinkronisasi Kebijakan Otomatis',
    highlights: ['Tombol suara AI Soraya', 'Cloud Sync penuh'],
  });

  assert.ok(synced.privacy.some((s) => s.id === 'priv-release-sync' && s.title.includes('v2.2.0')));
  assert.ok(synced.terms.some((s) => s.id === 'terms-release-sync' && s.title.includes('v2.2.0')));
  assert.ok(synced.refund.some((s) => s.id === 'ref-release-sync' && s.title.includes('v2.2.0')));
  assert.ok(synced.privacy.some((s) => s.id === 'priv-1'));
  assert.ok(synced.terms.some((s) => s.id === 'terms-1'));
  assert.ok(synced.refund.some((s) => s.id === 'ref-1'));

  for (const list of [synced.privacy, synced.terms, synced.refund]) {
    for (const sec of list) {
      assert.ok(sec.title.length >= 1 && sec.title.length <= 200);
      assert.ok(sec.body.length >= 1);
      for (const p of sec.body) {
        assert.ok(p.length >= 1 && p.length <= 2000);
      }
    }
  }
});

test('syncOfficialGuideWithRelease updates introNote and upserts pembaruan-terbaru chapter with valid Firestore bounds', () => {
  const synced = syncOfficialGuideWithRelease(DEFAULT_OFFICIAL_GUIDE, {
    version: 'v2.2.0',
    date: '2026-12-05',
    summary: 'Sinkronisasi Panduan Resmi',
    highlights: ['Langkah update 1', 'Langkah update 2'],
  });

  assert.ok(synced.introNote.includes('v2.2.0'));
  assert.ok(synced.introNote.length <= 700);
  assert.ok(synced.chapters.length <= 20);
  assert.equal(synced.chapters[0].id, 'pembaruan-terbaru');
  assert.equal(synced.chapters[0].number, '01');
  assert.ok(synced.chapters[0].title.includes('v2.2.0'));
  assert.ok(synced.chapters[0].captureFileNames && synced.chapters[0].captureFileNames.length > 0);
  for (const ch of synced.chapters) {
    assert.ok(ch.title.length <= 140);
    assert.ok(ch.summary.length <= 600);
    assert.ok(ch.steps.length >= 1 && ch.steps.length <= 15);
    assert.ok(ch.proTip.length <= 450);
  }
});

test('formatReleaseDisplayDate formats ISO dates in Indonesian month-year', () => {
  assert.equal(formatReleaseDisplayDate('2026-11-29'), 'November 2026');
  assert.equal(formatReleaseDisplayDate('Desember 2026'), 'Desember 2026');
});

test('Security check: frontend source and vite.config.ts never expose GEMINI_API_KEY, GoogleGenAI, or hardcoded tokens', () => {
  const srcRoot = path.resolve(process.cwd(), 'src');
  const viteConfig = path.resolve(process.cwd(), 'vite.config.ts');
  const serverFile = path.resolve(process.cwd(), 'server.ts');

  const frontendFiles = [...walkFiles(srcRoot), viteConfig].filter(
    (f) => !f.endsWith('.test.ts') && !f.endsWith('.test.tsx')
  );
  for (const filePath of frontendFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.equal(
      /process\.env\.GEMINI_API_KEY|import\.meta\.env\.[A-Z0-9_]*GEMINI|@google\/genai/.test(content),
      false,
      `Frontend file must NOT access GEMINI_API_KEY or @google/genai: ${filePath}`
    );
    assert.equal(
      /GoogleGenAI/.test(content),
      false,
      `Frontend file must NOT import/use GoogleGenAI: ${filePath}`
    );
    assert.equal(
      /AIza[0-9A-Za-z_-]{20,}/.test(content),
      false,
      `Frontend file must NOT contain AIza API keys: ${filePath}`
    );
    assert.equal(
      /nSXFUhenu8upwpMUPJ6N/.test(content),
      false,
      `Frontend file must NOT contain hardcoded tokens: ${filePath}`
    );
  }

  const serverContent = fs.readFileSync(serverFile, 'utf8');
  assert.equal(
    /nSXFUhenu8upwpMUPJ6N/.test(serverContent),
    false,
    'server.ts must NOT contain hardcoded Fonnte token fallback'
  );
});
