import { auth } from './firebase';
import type { ServerEntitlementState } from '../utils/subscription';
import type { DeveloperNotification } from '../types/kasbon';
import {
  isStaticNoBackendHttpStatus,
  resolveRuntimeApiUrl,
} from './apiBase';
import { buildLocalFinancialAnalysis, buildLocalAdvisorResponse } from '../utils/localFinancialAnalysis';

export interface GatewayCapabilitiesResponse {
  domain: string;
  plans: {
    monthly: { cycle: 'monthly'; amount: number; days: number };
    lifetime?: { cycle: 'lifetime'; amount: number; days: number };
    yearly?: { cycle: 'yearly' | 'lifetime'; amount: number; days: number };
  };
  supportedMethods?: Array<'qris' | 'ewallet' | 'va'>;
  ewalletProviders?: string[];
  gateways: {
    lynk?: { configured: boolean; webhookPath?: string };
  };
}

export interface CheckoutOrderResponse {
  orderId: string;
  uid: string;
  email: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  gateway: 'lynk';
  paymentMethod: 'qris' | 'ewallet' | 'va';
  mode: 'live' | 'sandbox';
  status: 'pending' | 'paid' | 'expired' | 'cancelled';
  checkoutUrl: string;
  paymentCode: string;
  createdAt: string;
  paidAt: string;
  expiresAt: string;
}

export interface ServerEntitlementResponse extends ServerEntitlementState {
  uid: string;
  orders: CheckoutOrderResponse[];
}

export interface AiFinancialAnalysisResponse {
  healthLabel: string;
  summary: string;
  highlights: string[];
  recommendations: string[];
}

async function getBearerHeaders(forceRefresh = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken(forceRefresh);
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function fetchWithAuthRetry(endpointPath: string, init: RequestInit): Promise<Response> {
  const url = await resolveRuntimeApiUrl(endpointPath);
  const headers = await getBearerHeaders(false);
  let resp = await fetch(url, {
    ...init,
    headers: {
      ...headers,
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  if (resp.status === 401 && auth.currentUser) {
    const refreshedHeaders = await getBearerHeaders(true);
    resp = await fetch(url, {
      ...init,
      headers: {
        ...refreshedHeaders,
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  }
  return resp;
}

async function parseJsonResponseSafe<T>(resp: Response): Promise<{ data: T | null; rawText: string }> {
  const rawText = await resp.text();
  if (!rawText) {
    return { data: null, rawText: '' };
  }
  try {
    return { data: JSON.parse(rawText) as T, rawText };
  } catch {
    return { data: null, rawText };
  }
}

function mapHttpFallbackError(status: number, fallback: string): string {
  if (status === 401) {
    return 'Sesi masukmu sudah habis. Silakan keluar lalu masuk lagi ya.';
  }
  if (status === 403) {
    return 'Fitur ini khusus pengguna CENDANA Pro aktif.';
  }
  if (status === 413) {
    return 'Ukuran foto struk terlalu besar. Coba pilih foto lain yang lebih ringan ya.';
  }
  if (status === 429) {
    return 'Terlalu banyak permintaan dalam waktu singkat. Tunggu sebentar lalu coba lagi ya.';
  }
  if (status === 502 || status === 503 || status === 504) {
    return 'Server AI lagi sibuk atau sedang disiapkan. Coba kirim ulang sebentar lagi ya.';
  }
  return fallback;
}

export async function fetchGatewayCapabilities(): Promise<GatewayCapabilitiesResponse> {
  const url = await resolveRuntimeApiUrl('/api/billing/gateways');
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error('Gagal memeriksa status payment gateway.');
  }
  return (await resp.json()) as GatewayCapabilitiesResponse;
}

export interface PublishedReleaseManifest {
  publishedVersion: string;
  releaseType: string;
  candidate: {
    id: string;
    version: string;
    title: string;
    summary: string;
    highlights: string[];
    releaseDate: string;
    displayDate: string;
  };
  security: {
    apiKeyServerOnly: boolean;
    geminiConfigured: boolean;
  };
  checkedAt: string;
}

export async function fetchPublishedReleaseManifest(): Promise<PublishedReleaseManifest | null> {
  try {
    const url = await resolveRuntimeApiUrl('/api/app/release-manifest');
    const resp = await fetch(url, { cache: 'no-store' });
    if (!resp.ok) return null;
    const { data } = await parseJsonResponseSafe<PublishedReleaseManifest>(resp);
    if (!data || typeof data.publishedVersion !== 'string' || !data.candidate) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export interface FounderLoginProvisionResult {
  status: 'provisioned' | 'needs_claim' | 'unavailable';
  email?: string;
}

export async function requestFounderLoginProvision(
  username: string,
  password: string
): Promise<FounderLoginProvisionResult> {
  try {
    const url = await resolveRuntimeApiUrl('/api/auth/founder-login');
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const { data, rawText } = await parseJsonResponseSafe<{
      ok?: boolean;
      configured?: boolean;
      needsClaim?: boolean;
      email?: string;
      error?: string;
    }>(resp);

    if (
      isStaticNoBackendHttpStatus(resp.status) ||
      (!data && rawText.trim().startsWith('<'))
    ) {
      return { status: 'unavailable' };
    }
    if (resp.status === 400 || resp.status === 401 || resp.status === 429) {
      throw new Error(data?.error || 'Username atau kata sandi Founder tidak sesuai.');
    }
    if (!resp.ok) {
      throw new Error(data?.error || 'Gagal menyiapkan sesi Founder.');
    }
    if (data?.needsClaim && !data?.configured) {
      return { status: 'needs_claim', email: data.email };
    }
    return { status: 'provisioned', email: data?.email };
  } catch (err) {
    if (err instanceof TypeError) {
      return { status: 'unavailable' };
    }
    throw err;
  }
}

export async function claimFounderInitialPassword(
  username: string,
  password: string
): Promise<{ email: string }> {
  const url = await resolveRuntimeApiUrl('/api/auth/founder-claim');
  const resp = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const { data } = await parseJsonResponseSafe<{
    ok?: boolean;
    email?: string;
    error?: string;
  }>(resp);
  if (!resp.ok || !data?.ok) {
    throw new Error(data?.error || 'Gagal mengaktifkan kata sandi awal Founder.');
  }
  return { email: data.email || 'kstudioproject182@gmail.com' };
}

export async function fetchServerEntitlement(): Promise<ServerEntitlementResponse | null> {
  if (!auth.currentUser) return null;
  const resp = await fetchWithAuthRetry('/api/billing/entitlement', { method: 'GET' });
  if (!resp.ok) return null;
  const { data } = await parseJsonResponseSafe<ServerEntitlementResponse>(resp);
  return data;
}

export async function createCheckoutInvoice(params: {
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  gateway?: 'lynk';
  paymentMethod: 'qris' | 'ewallet' | 'va';
}): Promise<CheckoutOrderResponse> {
  const resp = await fetchWithAuthRetry('/api/billing/create-invoice', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  const { data } = await parseJsonResponseSafe<CheckoutOrderResponse & { error?: string }>(resp);
  if (!resp.ok || !data) {
    throw new Error(
      data?.error || mapHttpFallbackError(resp.status, 'Gagal membuat transaksi pembayaran.')
    );
  }
  return data;
}

export async function confirmSandboxCheckout(orderId: string): Promise<{
  order: CheckoutOrderResponse;
  entitlement: ServerEntitlementState;
}> {
  const resp = await fetchWithAuthRetry('/api/billing/sandbox-settle', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
  const { data } = await parseJsonResponseSafe<{
    order: CheckoutOrderResponse;
    entitlement: ServerEntitlementState;
    error?: string;
  }>(resp);
  if (!resp.ok || !data) {
    throw new Error(
      data?.error || mapHttpFallbackError(resp.status, 'Gagal memverifikasi pembayaran.')
    );
  }
  return data;
}

export async function deleteServerBillingOrder(orderId: string): Promise<void> {
  if (!auth.currentUser) return;
  await fetchWithAuthRetry(`/api/billing/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
  });
}

export interface DeveloperAuthUserSummary {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  disabled: boolean;
  creationTime: string;
  lastSignInTime: string;
  providers: string[];
}

export interface DeveloperAuthUsersResponse {
  available: boolean;
  reason?: string;
  users: DeveloperAuthUserSummary[];
}

export interface DeleteDeveloperUserResponse {
  deleted?: boolean;
  cleared?: boolean;
  uid: string;
  authDeleted: boolean;
  iamRequired: boolean;
}

export interface BulkDeleteDeveloperUsersResponse {
  deletedUids: string[];
  failedCount: number;
  skippedCount: number;
  authDeleted: boolean;
  iamRequired: boolean;
}

export interface DeveloperServerEntitlement {
  uid: string;
  email?: string;
  plan: 'free' | 'pro';
  planStatus: 'active' | 'expired' | 'cancelled';
  planCycle: 'starter' | 'monthly' | 'yearly' | 'lifetime';
  expiresAt: string;
  updatedAt: string;
  lastOrderId: string;
  gateway: string;
  amount?: number;
  paymentMethod?: string;
}

export async function fetchDeveloperAuthUsers(): Promise<DeveloperAuthUsersResponse> {
  if (!auth.currentUser) {
    return { available: false, reason: 'UNAUTHENTICATED', users: [] };
  }
  try {
    const resp = await fetchWithAuthRetry('/api/developer/auth-users', {
      method: 'GET',
    });
    const { data } = await parseJsonResponseSafe<
      DeveloperAuthUsersResponse & { error?: string }
    >(resp);
    if (!resp.ok || !data) {
      return { available: false, reason: 'UNAVAILABLE', users: [] };
    }
    return data;
  } catch {
    return { available: false, reason: 'UNAVAILABLE', users: [] };
  }
}

export async function fetchDeveloperServerEntitlements(): Promise<DeveloperServerEntitlement[]> {
  if (!auth.currentUser) return [];
  try {
    const resp = await fetchWithAuthRetry('/api/developer/entitlements', {
      method: 'GET',
    });
    if (!resp.ok) return [];
    const { data } = await parseJsonResponseSafe<{
      entitlements?: DeveloperServerEntitlement[];
    }>(resp);
    return Array.isArray(data?.entitlements) ? data.entitlements : [];
  } catch {
    return [];
  }
}

export async function syncDeveloperServerEntitlement(params: {
  uid: string;
  email?: string;
  makePro: boolean;
  planCycle?: 'monthly' | 'yearly' | 'lifetime' | 'trial';
  expiresAt?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await fetchWithAuthRetry('/api/developer/entitlements/sync', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  } catch {
    // Non-fatal on static hosting or offline
  }
}

export async function deleteServerAuthUser(
  targetUid: string
): Promise<DeleteDeveloperUserResponse | null> {
  if (!auth.currentUser) return null;
  const resp = await fetchWithAuthRetry(
    `/api/developer/users/${encodeURIComponent(targetUid)}`,
    {
      method: 'DELETE',
    }
  );
  const { data } = await parseJsonResponseSafe<
    DeleteDeveloperUserResponse & { error?: string }
  >(resp);
  if (!resp.ok) {
    throw new Error(
      data?.error ||
        mapHttpFallbackError(
          resp.status,
          'Gagal menghapus email dari Firebase Authentication.'
        )
    );
  }
  return data;
}

export async function clearServerUserBilling(targetUid: string): Promise<void> {
  await deleteServerAuthUser(targetUid);
}

export async function bulkDeleteServerAuthUsers(
  uids: string[]
): Promise<BulkDeleteDeveloperUsersResponse> {
  if (!auth.currentUser) {
    throw new Error('Autentikasi developer diperlukan.');
  }
  const resp = await fetchWithAuthRetry('/api/developer/auth-users/bulk-delete', {
    method: 'POST',
    body: JSON.stringify({ uids }),
  });
  const { data } = await parseJsonResponseSafe<
    BulkDeleteDeveloperUsersResponse & { error?: string }
  >(resp);
  if (!resp.ok || !data) {
    throw new Error(
      data?.error ||
        mapHttpFallbackError(
          resp.status,
          'Gagal menghapus akun secara massal dari server.'
        )
    );
  }
  return data;
}

export async function reportServerEmailRegistration(params: {
  displayName?: string;
  providerLabel?: string;
}): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await fetchWithAuthRetry('/api/notifications/register-event', {
      method: 'POST',
      body: JSON.stringify({
        displayName: params.displayName || '',
        providerLabel: params.providerLabel || 'Email & Kata Sandi',
      }),
    });
  } catch {
    // Non-fatal on static hosting or offline
  }
}

export async function fetchServerDeveloperNotifications(): Promise<DeveloperNotification[]> {
  if (!auth.currentUser) return [];
  try {
    const resp = await fetchWithAuthRetry('/api/developer/notifications', { method: 'GET' });
    if (!resp.ok) return [];
    const { data } = await parseJsonResponseSafe<{ notifications?: DeveloperNotification[] }>(resp);
    if (!data || !Array.isArray(data.notifications)) return [];
    return data.notifications.map((item) => ({
      ...item,
      source: 'server',
    }));
  } catch {
    return [];
  }
}

export async function markServerDeveloperNotificationRead(id: string): Promise<void> {
  if (!auth.currentUser || !id) return;
  try {
    await fetchWithAuthRetry(`/api/developer/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  } catch {
    // Non-fatal if server unavailable
  }
}

export async function markAllServerDeveloperNotificationsRead(): Promise<void> {
  if (!auth.currentUser) return;
  try {
    await fetchWithAuthRetry('/api/developer/notifications/read-all', {
      method: 'POST',
    });
  } catch {
    // Non-fatal if server unavailable
  }
}

export async function deleteServerDeveloperNotification(id: string): Promise<void> {
  if (!auth.currentUser || !id) return;
  try {
    await fetchWithAuthRetry(`/api/developer/notifications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    // Non-fatal if server unavailable
  }
}

export async function requestAiFinancialAnalysis(payload: {
  periodLabel: string;
  totalInflow: number;
  totalOutflow: number;
  netCashflow: number;
  totalNetWorth: number;
  topExpenseCategories: Array<{ name: string; total: number; budget: number }>;
  trendSummary: Array<{ label: string; inflow: number; outflow: number }>;
}): Promise<AiFinancialAnalysisResponse> {
  try {
    const resp = await fetchWithAuthRetry('/api/ai/financial-analysis', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const { data, rawText } = await parseJsonResponseSafe<
      AiFinancialAnalysisResponse & { error?: string }
    >(resp);

    // Never bypass auth (401) or Pro plan enforcement (403)
    if (resp.status === 401 || resp.status === 403) {
      throw new Error(
        data?.error ||
          mapHttpFallbackError(resp.status, 'Gagal menganalisis laporan keuangan dengan AI.')
      );
    }

    // If static hosting returned SPA index.html (data === null) or 404/405 (no backend connected yet),
    // seamlessly compute accurate real-time smart analysis locally in the browser.
    if (
      isStaticNoBackendHttpStatus(resp.status) ||
      (!data && rawText.trim().startsWith('<'))
    ) {
      return buildLocalFinancialAnalysis(payload);
    }

    if (!resp.ok || !data) {
      throw new Error(
        data?.error ||
          mapHttpFallbackError(resp.status, 'Gagal menganalisis laporan keuangan dengan AI.')
      );
    }
    return data;
  } catch (err) {
    // Only fall back on pure network failure when static host cannot reach a backend
    if (err instanceof TypeError) {
      return buildLocalFinancialAnalysis(payload);
    }
    throw err;
  }
}

export interface AiAdvisorTxDraft {
  title: string;
  amount: number;
  type: 'expense' | 'income' | 'transfer';
  walletId: string;
  walletName: string;
  toWalletId: string;
  toWalletName: string;
  categoryId: string;
  categoryName: string;
  date: string;
  time: string;
  place: string;
  needOrWant: 'need' | 'want' | 'none' | 'qris' | 'virtual_account' | 'transfer_bank';
  note: string;
}

export interface AiAdvisorDailyQuota {
  dateKey: string;
  used: number;
  limit: number;
  remaining: number;
}

export interface AiAdvisorResponse {
  intent: 'answer' | 'create_transaction';
  reply: string;
  transcript?: string;
  txDraft?: AiAdvisorTxDraft;
  dailyQuota?: AiAdvisorDailyQuota;
}

export async function fetchAiAdvisorQuota(): Promise<AiAdvisorDailyQuota | null> {
  try {
    if (!auth.currentUser) return null;
    const resp = await fetchWithAuthRetry('/api/ai/advisor/quota', { method: 'GET' });
    if (!resp.ok) return null;
    const { data } = await parseJsonResponseSafe<AiAdvisorDailyQuota>(resp);
    return data;
  } catch {
    return null;
  }
}

export async function requestAiAdvisor(payload: {
  prompt: string;
  image?: { mimeType: string; data: string } | null;
  audio?: { mimeType: string; data: string } | null;
  history: Array<{ role: 'user' | 'ai'; text: string }>;
  context: {
    todayIso: string;
    currentTime: string;
    displayName: string;
    wallets: Array<{
      id: string;
      name: string;
      bankType?: string;
      balance: number;
      isPrimary?: boolean;
    }>;
    categories: Array<{
      id: string;
      name: string;
      type: 'expense' | 'income';
      monthlyBudget?: number;
    }>;
    summary: Record<string, unknown>;
    recentTransactions: Array<Record<string, unknown>>;
    bills: Array<Record<string, unknown>>;
    savingsGoals: Array<Record<string, unknown>>;
    investments: Array<Record<string, unknown>>;
    debts: Array<Record<string, unknown>>;
  };
}): Promise<AiAdvisorResponse> {
  if (!auth.currentUser) {
    throw new Error('Kamu harus masuk dengan akun Firebase aktif dulu untuk ngobrol bareng Soraya.');
  }
  try {
    const resp = await fetchWithAuthRetry('/api/ai/advisor', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const { data, rawText } = await parseJsonResponseSafe<
      AiAdvisorResponse & { error?: string; dailyQuota?: AiAdvisorDailyQuota }
    >(resp);
    if (isStaticNoBackendHttpStatus(resp.status) || (!data && rawText.trim().startsWith('<'))) {
      if (payload.audio && !payload.prompt.trim()) {
        throw new Error(
          'Mode hosting statis belum terhubung ke server transkripsi suara. Coba pastikan izin Speech Recognition browser aktif atau hubungkan server backend.'
        );
      }
      return buildLocalAdvisorResponse(payload as any);
    }
    if (!resp.ok || !data) {
      const apiErr = new Error(
        data?.error || mapHttpFallbackError(resp.status, 'Soraya belum bisa memproses pesanmu barusan.')
      ) as Error & { dailyQuota?: AiAdvisorDailyQuota };
      if (data?.dailyQuota) {
        apiErr.dailyQuota = data.dailyQuota;
      }
      throw apiErr;
    }
    return data;
  } catch (err) {
    if (err instanceof TypeError) {
      if (payload.audio && !payload.prompt.trim()) {
        throw new Error(
          'Koneksi ke server suara terputus. Coba cek internetmu atau ulangi rekaman lagi ya.'
        );
      }
      return buildLocalAdvisorResponse(payload as any);
    }
    throw err;
  }
}

