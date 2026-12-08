import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isStaticNoBackendHttpStatus,
  normalizeBackendApiUrl,
  resolveApiUrl,
} from './apiBase';
import { buildLocalFinancialAnalysis } from '../utils/localFinancialAnalysis';

test('normalizeBackendApiUrl validates https/localhost URLs and strips trailing slashes or /api', () => {
  assert.equal(normalizeBackendApiUrl(''), '');
  assert.equal(normalizeBackendApiUrl('   '), '');
  assert.equal(normalizeBackendApiUrl('https://api.kstudioproject.com/'), 'https://api.kstudioproject.com');
  assert.equal(normalizeBackendApiUrl('https://api.kstudioproject.com/api/'), 'https://api.kstudioproject.com');
  assert.equal(normalizeBackendApiUrl('http://localhost:3000/'), 'http://localhost:3000');
  assert.equal(normalizeBackendApiUrl('http://insecure-remote.com'), '');
  assert.equal(normalizeBackendApiUrl('javascript:alert(1)'), '');
});

test('resolveApiUrl switches cleanly between same-origin and remote backend URL', () => {
  assert.equal(resolveApiUrl('/api/ai/advisor', ''), '/api/ai/advisor');
  assert.equal(
    resolveApiUrl('/api/ai/advisor', 'https://backend.kstudioproject.com/'),
    'https://backend.kstudioproject.com/api/ai/advisor'
  );
  assert.equal(isStaticNoBackendHttpStatus(404), true);
  assert.equal(isStaticNoBackendHttpStatus(405), true);
  assert.equal(isStaticNoBackendHttpStatus(403), false);
});

test('buildLocalFinancialAnalysis computes accurate surplus, overbudget highlights, and recommendations', () => {
  const analysis = buildLocalFinancialAnalysis({
    periodLabel: 'November 2026',
    totalInflow: 10_000_000,
    totalOutflow: 7_500_000,
    netCashflow: 2_500_000,
    totalNetWorth: 18_500_000,
    topExpenseCategories: [
      { name: 'Belanja Kebutuhan', total: 4_200_000, budget: 3_500_000 },
      { name: 'Makan & Minum', total: 2_100_000, budget: 2_500_000 },
    ],
    trendSummary: [
      { label: 'Okt', inflow: 10_000_000, outflow: 6_000_000 },
      { label: 'Nov', inflow: 10_000_000, outflow: 7_500_000 },
    ],
  });

  assert.equal(analysis.healthLabel, 'Arus Kas Sehat');
  assert.match(analysis.summary, /surplus/i);
  assert.equal(analysis.highlights.length, 3);
  assert.equal(analysis.recommendations.length, 3);
});
