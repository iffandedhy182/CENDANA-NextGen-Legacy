import crypto from 'node:crypto';

export type LynkPlanCycle = 'monthly' | 'lifetime';
export type LynkPaymentMethod = 'qris' | 'ewallet' | 'va';

export interface ParsedLynkWebhook {
  isPaid: boolean;
  event: string;
  action: string;
  refId: string;
  messageId: string;
  customerEmail: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  planCycle: LynkPlanCycle;
  paymentMethod: LynkPaymentMethod;
  itemTitles: string[];
}

function safeEqualHex(a: string, b: string): boolean {
  const cleanA = a.trim().toLowerCase();
  const cleanB = b.trim().toLowerCase();
  if (!cleanA || !cleanB || cleanA.length !== cleanB.length) {
    return false;
  }
  const bufA = Buffer.from(cleanA, 'utf8');
  const bufB = Buffer.from(cleanB, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function asRecord(val: unknown): Record<string, unknown> | null {
  return val && typeof val === 'object' && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function readString(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' && Number.isFinite(val)) return String(val);
  return '';
}

function readAmount(val: unknown): number {
  if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
    return Math.round(val);
  }
  if (typeof val === 'string') {
    const num = Number(val.replace(/[^\d.-]/g, ''));
    if (Number.isFinite(num) && num >= 0) return Math.round(num);
  }
  return 0;
}

/**
 * Verifies Lynk.id `X-Lynk-Signature` header against `LYNK_MERCHANT_KEY`.
 * Supports:
 * 1) Official Lynk.id `payment.received` SHA-256 signature:
 *    SHA256(`${grandTotal}${refId}${message_id}${merchantKey}`)
 * 2) Raw-body HMAC-SHA256 signature (used by some Lynk Pay events):
 *    HMAC-SHA256(rawBody, merchantKey)
 */
export function verifyLynkWebhookSignature(params: {
  rawBody?: string | Buffer;
  body: unknown;
  signatureHeader: string;
  merchantKey: string;
}): boolean {
  const { rawBody, body, signatureHeader, merchantKey } = params;
  const cleanKey = (merchantKey || '').trim();
  const givenSig = (signatureHeader || '').trim().replace(/^sha256=/i, '');
  if (!cleanKey || !givenSig) return false;

  const root = asRecord(body);
  const data = asRecord(root?.data);
  const msgData = asRecord(data?.message_data);
  const totals = asRecord(msgData?.totals);

  // Format 1: Official Lynk.id `payment.received` signature
  const rawGrandTotal = totals?.grandTotal ?? msgData?.grandTotal ?? data?.amount;
  const rawRefId = msgData?.refId ?? msgData?.ref_id ?? data?.reference ?? data?.refId;
  const rawMessageId = data?.message_id ?? root?.message_id ?? '';

  if (rawGrandTotal !== undefined && rawRefId !== undefined && rawMessageId !== undefined) {
    const grandTotalStr =
      typeof rawGrandTotal === 'number' || typeof rawGrandTotal === 'string'
        ? String(rawGrandTotal).trim()
        : '';
    const refIdStr = readString(rawRefId);
    const messageIdStr = readString(rawMessageId);

    if (refIdStr) {
      const concatenated = `${grandTotalStr}${refIdStr}${messageIdStr}${cleanKey}`;
      const expectedSha256 = crypto.createHash('sha256').update(concatenated, 'utf8').digest('hex');
      if (safeEqualHex(expectedSha256, givenSig)) {
        return true;
      }
      const expectedConcatHmac = crypto
        .createHmac('sha256', cleanKey)
        .update(concatenated, 'utf8')
        .digest('hex');
      if (safeEqualHex(expectedConcatHmac, givenSig)) {
        return true;
      }
    }
  }

  // Format 2: Raw-body HMAC-SHA256
  if (rawBody !== undefined && rawBody !== null) {
    const rawBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), 'utf8');
    if (rawBuf.length > 0) {
      const expectedRawHmac = crypto.createHmac('sha256', cleanKey).update(rawBuf).digest('hex');
      if (safeEqualHex(expectedRawHmac, givenSig)) {
        return true;
      }
    }
  }

  return false;
}

function inferPlanCycle(
  itemTitles: string[],
  amount: number,
  livePrices: { monthly: number; yearly: number }
): LynkPlanCycle {
  const joined = itemTitles.join(' ').toLowerCase();
  if (
    /(lifetime|seumur\s*hidup|permanen|selamanya|tahunan|yearly|annual|1\s*tahun|365\s*hari|year)/i.test(
      joined
    )
  ) {
    return 'lifetime';
  }
  if (/(bulanan|monthly|1\s*bulan|30\s*hari|month|berlangganan)/i.test(joined)) {
    return 'monthly';
  }
  const monthlyPrice = Math.max(0, livePrices.monthly || 25_000);
  const lifetimePrice = Math.max(monthlyPrice + 1, livePrices.yearly || 225_000);
  const midpoint = Math.round((monthlyPrice + lifetimePrice) / 2);
  return amount >= midpoint ? 'lifetime' : 'monthly';
}

function inferPaymentMethod(rawMethod: string): LynkPaymentMethod {
  const lower = rawMethod.toLowerCase();
  if (/(va|virtual|bank|bca|bni|bri|mandiri|permata|transfer)/i.test(lower)) {
    return 'va';
  }
  if (/(gopay|ovo|dana|shopeepay|linkaja|ewallet|e-wallet)/i.test(lower)) {
    return 'ewallet';
  }
  return 'qris';
}

export function parseLynkWebhookPayload(
  body: unknown,
  livePrices: { monthly: number; yearly: number } = { monthly: 25_000, yearly: 225_000 }
): ParsedLynkWebhook | null {
  const root = asRecord(body);
  if (!root) return null;

  const event = readString(root.event).toLowerCase();
  const data = asRecord(root.data);
  if (!data) return null;

  const msgData = asRecord(data.message_data);
  const totals = asRecord(msgData?.totals);

  const action = readString(
    data.message_action || data.status || msgData?.status || root.status
  ).toUpperCase();

  const refId =
    readString(msgData?.refId || msgData?.ref_id || data.reference || data.refId) ||
    `LNK-${Date.now().toString(36).toUpperCase()}`;
  const messageId = readString(data.message_id || root.message_id);

  const customer = asRecord(msgData?.customer) || asRecord(data.customer);
  const customerEmail = readString(
    customer?.email || msgData?.email || data.customer_email || data.email
  ).toLowerCase();
  const customerName = readString(
    customer?.name || msgData?.name || data.customer_name
  );
  const customerPhone = readString(
    customer?.phone || customer?.whatsapp || msgData?.phone
  );

  const amount =
    readAmount(totals?.grandTotal) ||
    readAmount(msgData?.grandTotal) ||
    readAmount(data.amount) ||
    readAmount(data.net_amount);

  const rawItems = Array.isArray(msgData?.items)
    ? msgData.items
    : Array.isArray(data.items)
      ? data.items
      : [];
  const itemTitles = rawItems
    .map((item) => {
      const obj = asRecord(item);
      return readString(obj?.title || obj?.name);
    })
    .filter(Boolean);

  const rawMethod = readString(
    msgData?.payment_method || msgData?.paymentMethod || data.payment_method || data.channel
  );

  const isSuccessEvent =
    event === 'payment.received' ||
    event === 'payment.success' ||
    event === 'order.paid';

  const isSuccessStatus =
    action === 'SUCCESS' ||
    action === 'PAID' ||
    action === 'SETTLED' ||
    action === 'SETTLEMENT' ||
    action === 'COMPLETED';

  const isPaid = Boolean(isSuccessEvent && isSuccessStatus && customerEmail);

  return {
    isPaid,
    event: event || 'unknown',
    action: action || 'UNKNOWN',
    refId,
    messageId,
    customerEmail,
    customerName,
    customerPhone,
    amount,
    planCycle: inferPlanCycle(itemTitles, amount, livePrices),
    paymentMethod: inferPaymentMethod(rawMethod),
    itemTitles,
  };
}
