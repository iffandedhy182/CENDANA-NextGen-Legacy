import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_ABOUT_APP_CONFIG,
  formatVersionSignature,
  getActiveAppVersion,
  mergeNewerBuiltInReleases,
  normalizeAboutAppConfig,
  parseHighlightsMultiline,
} from './changelogConfig';

test('DEFAULT_ABOUT_APP_CONFIG starts with latest v1.0.0 release note and matches expected versions', () => {
  assert.deepEqual(
    DEFAULT_ABOUT_APP_CONFIG.releases.map((r) => r.version),
    [
      'v1.0.0',
      'v2.1.3',
      'v2.1.2',
      'v2.0.1',
      'v1.2.4',
      'v1.2.3',
      'v1.2.2',
      'v1.2.1',
      'v1.1.2',
      'v1.1.1',
      'v1.1.0',
      'v1.0.5',
      'v1.0.4',
      'v1.0.3',
      'v1.0.2',
      'v1.0.1',
      'v1.0.0 (Legacy)',
    ]
  );
  assert.ok(DEFAULT_ABOUT_APP_CONFIG.features.length >= 5);
  assert.equal(DEFAULT_ABOUT_APP_CONFIG.releases[0].version, 'v1.0.0');
  assert.equal(getActiveAppVersion(DEFAULT_ABOUT_APP_CONFIG), 'v1.0.0');
  assert.equal(
    formatVersionSignature(getActiveAppVersion(DEFAULT_ABOUT_APP_CONFIG)),
    'v1.0.0 (DEVELOPMENT) • Powered by Kai Studio Project'
  );
});

test('normalizeAboutAppConfig preserves valid edited hero, features, and releases with strict bounds', () => {
  const longDesc = 'D'.repeat(1000);
  const longFeature = 'F'.repeat(350);
  const longSummary = 'S'.repeat(260);
  const longHighlight = 'H'.repeat(400);

  const normalized = normalizeAboutAppConfig({
    tagline: '  Kas & Budgeting Cloud  ',
    description: longDesc,
    features: [longFeature, '   ', 'Fitur Kedua'],
    releases: [
      {
        version: '  v2.5.0  ',
        date: 'Desember 2026',
        type: 'Rilis Mayor',
        summary: longSummary,
        highlights: [longHighlight, '   ', 'Poin kedua'],
      },
    ],
    updatedBy: 'iffandedhy182@gmail.com',
    updatedAt: '2026-11-25T10:00:00.000Z',
  });

  assert.equal(normalized.tagline, 'Kas & Budgeting Cloud');
  assert.equal(normalized.description.length, 900);
  assert.equal(normalized.features.length, 2);
  assert.equal(normalized.features[0].length, 300);
  assert.equal(normalized.features[1], 'Fitur Kedua');

  assert.equal(normalized.releases.length, 1);
  assert.equal(normalized.releases[0].version, 'v2.5.0');
  assert.equal(normalized.releases[0].type, 'Rilis Mayor');
  assert.equal(normalized.releases[0].summary.length, 200);
  assert.equal(normalized.releases[0].highlights.length, 2);
  assert.equal(normalized.releases[0].highlights[0].length, 320);
  assert.equal(normalized.updatedBy, 'iffandedhy182@gmail.com');
  assert.equal(getActiveAppVersion(normalized), 'v2.5.0');
});

test('normalizeAboutAppConfig falls back safely to defaults when fields are empty or invalid', () => {
  const normalized = normalizeAboutAppConfig({
    tagline: '   ',
    description: '',
    features: ['   '],
    releases: [
      {
        version: '',
        date: 'November 2026',
        type: '',
        summary: 'Invalid empty version',
        highlights: ['Test'],
      },
    ],
    updatedBy: 'x',
  });

  assert.equal(normalized.tagline, DEFAULT_ABOUT_APP_CONFIG.tagline);
  assert.equal(normalized.description, DEFAULT_ABOUT_APP_CONFIG.description);
  assert.equal(normalized.features.length, DEFAULT_ABOUT_APP_CONFIG.features.length);
  assert.equal(normalized.releases.length, DEFAULT_ABOUT_APP_CONFIG.releases.length);
  assert.equal(normalized.releases[0].version, 'v1.0.0');
  assert.equal(normalized.updatedBy, 'kstudioproject182@gmail.com');
});

test('mergeNewerBuiltInReleases prepends v1.0.0, v2.1.2 and v2.0.1 onto unedited legacy configs without updatedAt, but preserves GOD MODE edits', () => {
  const uneditedLegacy = normalizeAboutAppConfig({
    releases: [
      {
        version: 'v1.2.4',
        date: 'November 2026',
        type: 'Fitur Baru',
        summary: 'Versi lama tanpa updatedAt',
        highlights: ['Fitur lama'],
      },
    ],
    updatedAt: '',
  });
  const merged = mergeNewerBuiltInReleases(uneditedLegacy);
  assert.equal(merged.releases[0].version, 'v1.0.0');
  assert.equal(merged.releases[1].version, 'v2.1.3');
  assert.equal(merged.releases[2].version, 'v2.1.2');
  assert.equal(merged.releases[3].version, 'v2.0.1');
  assert.equal(merged.releases[4].version, 'v1.2.4');

  const godModeEdited = normalizeAboutAppConfig({
    releases: [
      {
        version: 'v1.9.9',
        date: 'November 2026',
        type: 'Fitur Baru',
        summary: 'Diedit GOD MODE',
        highlights: ['Custom GOD MODE'],
      },
    ],
    updatedBy: 'iffandedhy182@gmail.com',
    updatedAt: '2026-11-29T12:14:45.702Z',
  });
  const preserved = mergeNewerBuiltInReleases(godModeEdited);
  assert.equal(preserved.releases.length, 1);
  assert.equal(preserved.releases[0].version, 'v1.9.9');
});

test('parseHighlightsMultiline splits bullet lines cleanly and strips bullet prefixes', () => {
  const parsed = parseHighlightsMultiline('- Fitur satu\n• Fitur dua\n\n* Fitur tiga\n');
  assert.deepEqual(parsed, ['Fitur satu', 'Fitur dua', 'Fitur tiga']);
});
