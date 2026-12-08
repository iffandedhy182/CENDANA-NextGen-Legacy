import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  parseLynkWebhookPayload,
  verifyLynkWebhookSignature,
} from './lynkWebhook';

test('verifyLynkWebhookSignature validates official Lynk.id payment.received SHA-256 signature', () => {
  const merchantKey = 'test_merchant_secret_123';
  const payload = {
    event: 'payment.received',
    data: {
      message_id: 'msg_9911',
      message_action: 'SUCCESS',
      message_data: {
        refId: 'LNK-REF-001',
        customer: {
          email: 'pembeli@example.com',
          name: 'Andi',
          phone: '+628123456789',
        },
        totals: {
          grandTotal: 225000,
        },
        items: [{ title: 'KasBon Pro Tahunan', qty: 1, price: 225000 }],
      },
    },
  };

  const validSig = crypto
    .createHash('sha256')
    .update(`225000LNK-REF-001msg_9911${merchantKey}`)
    .digest('hex');

  assert.equal(
    verifyLynkWebhookSignature({
      rawBody: JSON.stringify(payload),
      body: payload,
      signatureHeader: validSig,
      merchantKey,
    }),
    true
  );

  assert.equal(
    verifyLynkWebhookSignature({
      rawBody: JSON.stringify(payload),
      body: payload,
      signatureHeader: '0'.repeat(64),
      merchantKey,
    }),
    false
  );

  assert.equal(
    verifyLynkWebhookSignature({
      rawBody: JSON.stringify(payload),
      body: payload,
      signatureHeader: validSig,
      merchantKey: '',
    }),
    false
  );
});

test('verifyLynkWebhookSignature supports raw-body HMAC-SHA256 signature for payment.success events', () => {
  const merchantKey = 'lynk_hmac_secret';
  const payload = {
    event: 'payment.success',
    data: {
      reference: 'LNK-ABC123',
      amount: 25000,
      status: 'success',
      customer: { email: 'user@example.com', name: 'Sari' },
      items: [{ name: 'KasBon Pro Bulanan', quantity: 1, price: 25000 }],
    },
  };
  const rawBody = JSON.stringify(payload);
  const hmacSig = crypto.createHmac('sha256', merchantKey).update(rawBody).digest('hex');

  assert.equal(
    verifyLynkWebhookSignature({
      rawBody,
      body: payload,
      signatureHeader: hmacSig,
      merchantKey,
    }),
    true
  );
});

test('parseLynkWebhookPayload parses payment.received and infers lifetime vs monthly cycle cleanly', () => {
  const lifetime = parseLynkWebhookPayload(
    {
      event: 'payment.received',
      data: {
        message_id: 'msg-y-1',
        message_action: 'SUCCESS',
        message_data: {
          refId: 'LNK-LIFE-1',
          customer: { email: 'USER@Example.com ', name: 'Rina', phone: '0812' },
          totals: { grandTotal: 225000 },
          items: [{ title: 'KasBon Pro Lifetime (Sekali Bayar)' }],
        },
      },
    },
    { monthly: 25_000, yearly: 225_000 }
  );

  assert.ok(lifetime);
  assert.equal(lifetime.isPaid, true);
  assert.equal(lifetime.customerEmail, 'user@example.com');
  assert.equal(lifetime.planCycle, 'lifetime');
  assert.equal(lifetime.amount, 225000);
  assert.equal(lifetime.refId, 'LNK-LIFE-1');

  const monthlyByPrice = parseLynkWebhookPayload(
    {
      event: 'payment.success',
      data: {
        reference: 'LNK-MON-1',
        amount: 25000,
        status: 'success',
        payment_method: 'gopay',
        customer: { email: 'budi@example.com', name: 'Budi' },
        items: [{ name: 'Langganan KasBon' }],
      },
    },
    { monthly: 25_000, yearly: 225_000 }
  );

  assert.ok(monthlyByPrice);
  assert.equal(monthlyByPrice.isPaid, true);
  assert.equal(monthlyByPrice.planCycle, 'monthly');
  assert.equal(monthlyByPrice.paymentMethod, 'ewallet');

  const pendingOrFailed = parseLynkWebhookPayload({
    event: 'payment.received',
    data: {
      message_id: 'msg-fail',
      message_action: 'FAILED',
      message_data: {
        refId: 'LNK-FAIL-1',
        customer: { email: 'budi@example.com' },
        totals: { grandTotal: 25000 },
      },
    },
  });
  assert.ok(pendingOrFailed);
  assert.equal(pendingOrFailed.isPaid, false);
});
