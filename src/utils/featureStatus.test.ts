import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE,
  DEFAULT_FEATURE_STATUS_CONFIG,
  normalizeFeatureStatusConfig,
} from './featureStatus';

test('normalizeFeatureStatusConfig defaults to ONLINE with safe maintenance note', () => {
  const normalized = normalizeFeatureStatusConfig(null);
  assert.equal(normalized.aiAdvisorMaintenance, false);
  assert.equal(normalized.aiAdvisorNote, DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE);
  assert.equal(normalized.updatedBy, DEFAULT_FEATURE_STATUS_CONFIG.updatedBy);
});

test('normalizeFeatureStatusConfig preserves maintenance toggle and clamps bounds strictly', () => {
  const longNote = 'M'.repeat(400);
  const normalized = normalizeFeatureStatusConfig({
    aiAdvisorMaintenance: true,
    aiAdvisorNote: longNote,
    updatedBy: '  KSTUDIOPROJECT182@GMAIL.COM  ',
    updatedAt: '2026-11-25T10:00:00.000Z',
  });
  assert.equal(normalized.aiAdvisorMaintenance, true);
  assert.equal(normalized.aiAdvisorNote.length, 260);
  assert.equal(normalized.updatedBy, 'kstudioproject182@gmail.com');
  assert.equal(normalized.updatedAt, '2026-11-25T10:00:00.000Z');
});

test('normalizeFeatureStatusConfig falls back to default note when blank', () => {
  const normalized = normalizeFeatureStatusConfig({
    aiAdvisorMaintenance: true,
    aiAdvisorNote: '    ',
    updatedBy: 'x',
  });
  assert.equal(normalized.aiAdvisorMaintenance, true);
  assert.equal(normalized.aiAdvisorNote, DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE);
  assert.equal(normalized.updatedBy, DEFAULT_FEATURE_STATUS_CONFIG.updatedBy);
});
