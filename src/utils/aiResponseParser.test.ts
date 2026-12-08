import assert from 'node:assert/strict';
import test from 'node:test';
import {
  extractFirstJsonObject,
  isRetryableGeminiError,
  mapGeminiUpstreamError,
  parseAiAdvisorResponseText,
  parseAiFinancialAnalysisText,
  stripMarkdownCodeFences,
} from './aiResponseParser.ts';

test('stripMarkdownCodeFences removes json markdown code blocks safely', () => {
  const wrapped = '```json\n{"intent":"answer","reply":"Halo!"}\n```';
  assert.equal(stripMarkdownCodeFences(wrapped), '{"intent":"answer","reply":"Halo!"}');
});

test('extractFirstJsonObject ignores braces inside quoted strings', () => {
  const text = 'Berikut hasilnya: {"intent":"answer","reply":"Saldo {BCA} kamu aman"} selesai.';
  assert.equal(
    extractFirstJsonObject(text),
    '{"intent":"answer","reply":"Saldo {BCA} kamu aman"}'
  );
});

test('parseAiAdvisorResponseText handles fenced JSON, embedded JSON, plain text, and empty strings', () => {
  const fenced = parseAiAdvisorResponseText(
    '```json\n{"intent":"create_transaction","reply":"Sip!","txDraft":{"title":"Kopi","amount":25000}}\n```'
  );
  assert.equal(fenced.intent, 'create_transaction');
  assert.equal(fenced.reply, 'Sip!');
  assert.equal((fenced.txDraft as { amount?: number })?.amount, 25000);

  const plain = parseAiAdvisorResponseText('Total saldo kamu Rp 1.500.000 ya.');
  assert.equal(plain.intent, 'answer');
  assert.equal(plain.reply, 'Total saldo kamu Rp 1.500.000 ya.');

  const empty = parseAiAdvisorResponseText('   ');
  assert.equal(empty.wasEmpty, true);
});

test('parseAiFinancialAnalysisText parses fenced JSON report cleanly', () => {
  const parsed = parseAiFinancialAnalysisText(
    '```json\n{"healthLabel":"Sehat","summary":"Arus kas positif.","highlights":["Hemat 20%"],"recommendations":["Lanjutkan"]}\n```'
  );
  assert.equal(parsed?.healthLabel, 'Sehat');
  assert.equal(parsed?.highlights?.length, 1);
  assert.equal(parseAiFinancialAnalysisText('bukan json'), null);
});

test('mapGeminiUpstreamError maps billing 402, API key, quota, image, and network errors cleanly', () => {
  const billingErr = mapGeminiUpstreamError(
    {
      status: 402,
      message:
        '{"error":{"code":402,"message":"Your prepayment credits are depleted. Please go to AI Studio at https://ai.studio/projects","status":"RESOURCE_EXHAUSTED"}}',
    },
    'Soraya AI Advisor'
  );
  assert.equal(billingErr.statusCode, 402);
  assert.equal(billingErr.code, 'BILLING_CREDITS_DEPLETED');
  assert.match(billingErr.message, /ai\.studio\/projects/);
  assert.equal(
    isRetryableGeminiError({
      status: 402,
      message: 'Your prepayment credits are depleted',
    }),
    false
  );

  const keyErr = mapGeminiUpstreamError({ status: 400, message: 'API_KEY_INVALID' }, 'Soraya');
  assert.equal(keyErr.statusCode, 503);
  assert.match(keyErr.message, /Settings > Secrets/);

  const quotaErr = mapGeminiUpstreamError({ status: 429, message: 'RESOURCE_EXHAUSTED' }, 'Soraya');
  assert.equal(quotaErr.statusCode, 429);

  const imgErr = mapGeminiUpstreamError({ status: 400, message: 'Unable to process input image' }, 'Soraya');
  assert.equal(imgErr.statusCode, 400);

  assert.equal(isRetryableGeminiError({ status: 503, message: 'UNAVAILABLE' }), true);
  assert.equal(isRetryableGeminiError({ status: 400, message: 'API_KEY_INVALID' }), false);
});
