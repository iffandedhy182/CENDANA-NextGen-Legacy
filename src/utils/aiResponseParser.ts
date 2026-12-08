import type { RawAiAdvisorDraft } from './receiptDraftHelper';

export interface ParsedAiAdvisorOutput {
  intent: 'answer' | 'create_transaction';
  reply: string;
  txDraft?: RawAiAdvisorDraft;
  wasEmpty?: boolean;
}

export interface ParsedAiFinancialAnalysisOutput {
  healthLabel?: string;
  summary?: string;
  highlights?: string[];
  recommendations?: string[];
}

export function stripMarkdownCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const exactFenceMatch = trimmed.match(/^```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```$/);
  if (exactFenceMatch && exactFenceMatch[1]) {
    return exactFenceMatch[1].trim();
  }

  const embeddedFenceMatch = trimmed.match(/```(?:json|JSON)?\s*\n?([\s\S]*?)\n?```/);
  if (embeddedFenceMatch && embeddedFenceMatch[1] && embeddedFenceMatch[1].trim().startsWith('{')) {
    return embeddedFenceMatch[1].trim();
  }

  return trimmed;
}

export function extractFirstJsonObject(raw: string): string | null {
  const start = raw.indexOf('{');
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < raw.length; i += 1) {
    const ch = raw[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return raw.slice(start, i + 1);
      }
    }
  }

  return null;
}

function tryParseJsonRecord(rawText: string | undefined): Record<string, unknown> | null {
  const cleaned = stripMarkdownCodeFences(rawText || '');
  if (!cleaned) return null;

  try {
    const direct = JSON.parse(cleaned);
    if (direct && typeof direct === 'object' && !Array.isArray(direct)) {
      return direct as Record<string, unknown>;
    }
  } catch {
    // Fall back to balanced object extraction
  }

  const extracted = extractFirstJsonObject(cleaned);
  if (extracted) {
    try {
      const parsed = JSON.parse(extracted);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Ignore malformed JSON object
    }
  }

  return null;
}

export function parseAiAdvisorResponseText(rawText: string | undefined): ParsedAiAdvisorOutput {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    return {
      intent: 'answer',
      reply: '',
      wasEmpty: true,
    };
  }

  const record = tryParseJsonRecord(trimmed);
  if (record) {
    const intent = record.intent === 'create_transaction' ? 'create_transaction' : 'answer';
    const reply =
      typeof record.reply === 'string' && record.reply.trim()
        ? record.reply.trim()
        : '';
    const txDraft =
      record.txDraft && typeof record.txDraft === 'object' && !Array.isArray(record.txDraft)
        ? (record.txDraft as RawAiAdvisorDraft)
        : undefined;

    return {
      intent,
      reply,
      txDraft,
      wasEmpty: !reply && !txDraft,
    };
  }

  // Graceful fallback if model returned plain conversational Indonesian text without JSON wrapper
  const cleanedPlain = stripMarkdownCodeFences(trimmed);
  return {
    intent: 'answer',
    reply: cleanedPlain,
  };
}

export function parseAiFinancialAnalysisText(
  rawText: string | undefined
): ParsedAiFinancialAnalysisOutput | null {
  const record = tryParseJsonRecord(rawText);
  if (!record) return null;

  return {
    healthLabel: typeof record.healthLabel === 'string' ? record.healthLabel.trim() : undefined,
    summary: typeof record.summary === 'string' ? record.summary.trim() : undefined,
    highlights: Array.isArray(record.highlights)
      ? record.highlights.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : undefined,
    recommendations: Array.isArray(record.recommendations)
      ? record.recommendations.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : undefined,
  };
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const m = (err as { message?: unknown }).message;
    if (typeof m === 'string') return m;
  }
  return String(err || '');
}

export function isRetryableGeminiError(err: unknown): boolean {
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const msg = extractErrorMessage(err).toLowerCase();
  if (
    status === 402 ||
    msg.includes('"code":402') ||
    msg.includes('prepayment credits') ||
    msg.includes('credits are depleted')
  ) {
    return false;
  }
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    msg.includes('fetch failed') ||
    msg.includes('etimedout') ||
    msg.includes('econnreset') ||
    msg.includes('unavailable') ||
    msg.includes('503') ||
    msg.includes('429')
  );
}

export function mapGeminiUpstreamError(
  err: unknown,
  contextLabel = 'Soraya AI Advisor'
): { statusCode: number; message: string; code?: string } {
  const rawStatus =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : NaN;
  const rawMsg = extractErrorMessage(err);
  const lower = rawMsg.toLowerCase();

  if (
    rawStatus === 402 ||
    lower.includes('"code":402') ||
    lower.includes('prepayment credits') ||
    lower.includes('credits are depleted') ||
    lower.includes('billing#prepay')
  ) {
    return {
      statusCode: 402,
      code: 'BILLING_CREDITS_DEPLETED',
      message: `Kredit prabayar Gemini API untuk ${contextLabel} sedang habis (402). Silakan isi ulang kredit atau cek billing proyek di AI Studio (https://ai.studio/projects) agar layanan AI aktif kembali.`,
    };
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('api key is missing') ||
    rawStatus === 403 ||
    lower.includes('permission_denied')
  ) {
    return {
      statusCode: 503,
      code: 'API_KEY_INVALID',
      message: `Kunci GEMINI_API_KEY belum valid atau tidak memiliki izin untuk ${contextLabel}. Periksa panel Settings > Secrets ya.`,
    };
  }

  if (rawStatus === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      statusCode: 429,
      code: 'RATE_LIMIT_OR_QUOTA',
      message: `Layanan ${contextLabel} lagi ramai atau kuota API Gemini sedang penuh. Tunggu sebentar lalu coba lagi, atau cek panel Settings > Secrets.`,
    };
  }

  if (rawStatus === 404 || lower.includes('not_found') || lower.includes('is not found for api version')) {
    return {
      statusCode: 502,
      code: 'MODEL_NOT_FOUND',
      message: `Model AI untuk ${contextLabel} sedang tidak tersedia (404). Silakan coba beberapa saat lagi.`,
    };
  }

  if (
    rawStatus === 400 ||
    lower.includes('invalid_argument') ||
    lower.includes('unable to process input image')
  ) {
    return {
      statusCode: 400,
      code: 'INVALID_INPUT',
      message:
        'Format foto struk atau pesan belum bisa diproses AI. Coba kirim foto struk yang lebih jelas (JPG/PNG) atau tulis ulang pertanyaanmu ya.',
    };
  }

  if (
    lower.includes('safety') ||
    lower.includes('blocked') ||
    lower.includes('prohibited')
  ) {
    return {
      statusCode: 422,
      code: 'SAFETY_BLOCKED',
      message:
        'Permintaan ini tidak bisa diproses oleh filter keamanan AI. Coba ubah kata-kata atau foto struknya ya.',
    };
  }

  if (
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('fetch failed') ||
    lower.includes('econnreset') ||
    lower.includes('network')
  ) {
    return {
      statusCode: 504,
      code: 'UPSTREAM_TIMEOUT',
      message: `Koneksi ke server AI ${contextLabel} sempat terputus. Coba kirim ulang sebentar lagi ya.`,
    };
  }

  return {
    statusCode: 502,
    code: 'UPSTREAM_ERROR',
    message: `Maaf ya, ${contextLabel} lagi mengalami gangguan sementara. Coba kirim ulang sebentar lagi ya.`,
  };
}
