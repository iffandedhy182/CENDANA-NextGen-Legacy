export const ALLOWED_VOICE_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/ogg',
  'audio/wav',
  'audio/aac',
  'audio/flac',
]);

export const MAX_VOICE_DURATION_SEC = 45;
export const MAX_VOICE_AUDIO_BASE64_LEN = 5_600_000; // ~4.2 MB binary

export function normalizeAudioMimeType(rawMime: string | undefined | null): string {
  const base = String(rawMime ?? '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  if (!base) return 'audio/webm';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/opus') return 'audio/ogg';
  return base;
}

export function isAllowedVoiceAudioMime(rawMime: string | undefined | null): boolean {
  const normalized = normalizeAudioMimeType(rawMime);
  return ALLOWED_VOICE_AUDIO_MIMES.has(normalized);
}

const PREFERRED_RECORDING_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/ogg',
];

export function pickSupportedRecordingMimeType(
  isTypeSupported?: (mime: string) => boolean
): string {
  if (!isTypeSupported) return '';
  for (const candidate of PREFERRED_RECORDING_MIMES) {
    try {
      if (isTypeSupported(candidate)) {
        return candidate;
      }
    } catch {
      // Ignore browser quirks
    }
  }
  return '';
}

export function formatRecordingDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function cleanVoiceTranscript(raw: string | undefined | null): string {
  let text = String(raw ?? '').trim();
  if (!text) return '';
  // Remove markdown code fences if a model accidentally wraps output
  text = text.replace(/^```(?:text|txt)?\s*/i, '').replace(/\s*```$/i, '').trim();
  // Strip wrapping quotation marks
  if (
    (text.startsWith('"') && text.endsWith('"')) ||
    (text.startsWith('“') && text.endsWith('”')) ||
    (text.startsWith("'") && text.endsWith("'"))
  ) {
    text = text.slice(1, -1).trim();
  }
  text = text.replace(/\s+/g, ' ').trim();
  return text.slice(0, 1000);
}

export interface SpokenTransactionHint {
  amount: number;
  type: 'expense' | 'income' | 'transfer';
  title: string;
  walletKeyword: string;
  categoryKeyword: string;
}

function parseIndonesianAmountFromText(text: string): number {
  const lower = text.toLowerCase();

  // Match juta / jt (e.g. "2,5 juta", "8jt", "1.5 jt")
  const jtMatch = lower.match(/\b(\d+(?:[.,]\d+)?)\s*(?:juta|jt)\b/);
  if (jtMatch) {
    const val = Number(jtMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000_000);
  }

  // Match ribu / rb / k (e.g. "25 ribu", "35rb", "12.5k", "50k")
  const rbMatch = lower.match(/\b(\d+(?:[.,]\d+)?)\s*(?:ribu|rb|k)\b/);
  if (rbMatch) {
    const val = Number(rbMatch[1].replace(',', '.'));
    if (Number.isFinite(val) && val > 0) return Math.round(val * 1_000);
  }

  // Match formatted Rupiah numbers like "25.000", "1.250.000", or plain >= 1000
  const plainMatch = lower.match(/(?:rp\.?\s*)?(\d{1,3}(?:\.\d{3})+|\d{4,9})\b/);
  if (plainMatch) {
    const digits = Number(plainMatch[1].replace(/\./g, ''));
    if (Number.isFinite(digits) && digits > 0) return Math.round(digits);
  }

  return 0;
}

const WALLET_PATTERNS: Array<{ keyword: string; regex: RegExp }> = [
  { keyword: 'gopay', regex: /\bgopay\b|\bgo\s*pay\b/i },
  { keyword: 'ovo', regex: /\bovo\b/i },
  { keyword: 'dana', regex: /\bdana\b/i },
  { keyword: 'shopeepay', regex: /\bshopeepay\b|\bshopee\s*pay\b/i },
  { keyword: 'linkaja', regex: /\blinkaja\b|\blink\s*aja\b/i },
  { keyword: 'qris', regex: /\bqris\b/i },
  { keyword: 'bca', regex: /\bbca\b/i },
  { keyword: 'mandiri', regex: /\bmandiri\b|\blivin\b/i },
  { keyword: 'bri', regex: /\bbri\b|\bbrimo\b/i },
  { keyword: 'bni', regex: /\bbni\b/i },
  { keyword: 'seabank', regex: /\bseabank\b|\bsea\s*bank\b/i },
  { keyword: 'jago', regex: /\bjago\b/i },
  { keyword: 'tunai', regex: /\btunai\b|\bcash\b|\bdompet\b/i },
];

export function parseSpokenTransactionFallback(rawText: string): SpokenTransactionHint | null {
  const cleaned = cleanVoiceTranscript(rawText);
  if (!cleaned) return null;
  const amount = parseIndonesianAmountFromText(cleaned);
  if (amount <= 0) return null;

  const lower = cleaned.toLowerCase();
  const isIncome =
    /\b(gaji|gajian|dapat|dapet|terima|masuk|bonus|thr|transferan masuk|jual|pendapatan|fee|komisi|cuan)\b/i.test(
      lower
    );
  const isTransfer =
    /\b(transfer|pindah|top\s*up|topup)\b/i.test(lower) && /\bke\b/i.test(lower) && /\bdari\b/i.test(lower);

  const type: 'expense' | 'income' | 'transfer' = isTransfer
    ? 'transfer'
    : isIncome
      ? 'income'
      : 'expense';

  let walletKeyword = '';
  for (const w of WALLET_PATTERNS) {
    if (w.regex.test(cleaned)) {
      walletKeyword = w.keyword;
      break;
    }
  }

  let categoryKeyword = '';
  if (type === 'income') {
    categoryKeyword = /\bgaji|gajian\b/i.test(lower) ? 'gaji' : 'pemasukan';
  } else if (/\b(kopi|ngopi|makan|jajan|bakso|mie|nasi|sarapan|minum|cafe|kafe|resto|boba|teh|snack|ayam|sate)\b/i.test(lower)) {
    categoryKeyword = 'makan';
  } else if (/\b(bensin|pertamax|pertalite|parkir|tol|ojol|gojek|grab|kereta|mrt|busway|transport)\b/i.test(lower)) {
    categoryKeyword = 'transport';
  } else if (/\b(listrik|token|air|pdam|wifi|internet|pulsa|kuota|tagihan|kos|kontrakan)\b/i.test(lower)) {
    categoryKeyword = 'tagihan';
  } else if (/\b(indomaret|alfamart|supermarket|belanja|sabun|beras|groceries|minimarket)\b/i.test(lower)) {
    categoryKeyword = 'belanja';
  }

  // Build concise human title by stripping filler phrases, amounts, and wallet suffix
  let title = cleaned
    .replace(/^(?:tadi\s+|baru\s+aja\s+|barusan\s+|aku\s+|saya\s+|habis\s+|abis\s+|tolong\s+catat(?:in|kan)?\s+|catet(?:in)?\s+)/i, '')
    .replace(/\b(?:rp\.?\s*)?\d+(?:[.,]\d+)*\s*(?:juta|jt|ribu|rb|k)?\b/gi, ' ')
    .replace(/\b(?:pake|pakai|via|lewat|dengan|ke|dari)\s+(?:gopay|go\s*pay|ovo|dana|shopeepay|shopee\s*pay|linkaja|qris|bca|mandiri|bri|bni|seabank|jago|tunai|cash)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!title || title.length < 2) {
    title = type === 'income' ? 'Pemasukan Suara' : 'Transaksi Suara';
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1);
    if (title.length > 60) title = title.slice(0, 60).trim();
  }

  return {
    amount,
    type,
    title,
    walletKeyword,
    categoryKeyword,
  };
}
