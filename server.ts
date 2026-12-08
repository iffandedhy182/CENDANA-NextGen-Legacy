import 'dotenv/config';
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import { ZipArchive, type Archiver, type ArchiverError } from 'archiver';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import {
  evaluateFirestoreRestProAccess,
  isActiveServerEntitlement,
  type FirestoreRestUserFields,
} from './src/utils/proEntitlement.ts';
import {
  normalizeAiAdvisorDraft,
  type RawAiAdvisorDraft,
  type ReceiptCategoryLite,
  type ReceiptWalletLite,
} from './src/utils/receiptDraftHelper.ts';
import {
  isRetryableGeminiError,
  mapGeminiUpstreamError,
  parseAiAdvisorResponseText,
  parseAiFinancialAnalysisText,
} from './src/utils/aiResponseParser.ts';
import { normalizeBackendApiUrl } from './src/services/apiBase.ts';
import {
  parseLynkWebhookPayload,
  verifyLynkWebhookSignature,
} from './src/utils/lynkWebhook.ts';
import {
  buildEmailRegisterNotificationDraft,
  buildSubscriptionCheckoutNotificationDraft,
  buildSubscriptionPaidNotificationDraft,
  type DeveloperNotificationDraft,
} from './src/utils/devNotifications.ts';
import {
  cleanVoiceTranscript,
  isAllowedVoiceAudioMime,
  MAX_VOICE_AUDIO_BASE64_LEN,
  normalizeAudioMimeType,
} from './src/utils/voiceInputHelper.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const firebaseConfigPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as {
  projectId: string;
  firestoreDatabaseId?: string;
};

const SINGLE_FOUNDER_EMAIL = 'kstudioproject182@gmail.com';

const FOUNDER_EMAILS = new Set([
  SINGLE_FOUNDER_EMAIL,
]);

const CONCIERGE_EMAILS = new Set([
  'iffandedhy182@gmail.com',
]);

function isVerifiedFounderUser(user?: { email?: string; emailVerified?: boolean } | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return FOUNDER_EMAILS.has(user.email.trim().toLowerCase());
}

function isConciergeUser(user?: { email?: string; emailVerified?: boolean } | null): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  return CONCIERGE_EMAILS.has(user.email.trim().toLowerCase());
}

function isVerifiedSuperuserUser(user?: { email?: string; emailVerified?: boolean } | null): boolean {
  return isVerifiedFounderUser(user) || isConciergeUser(user);
}

const FOUNDER_AUTH_RATE_WINDOW_MS = 15 * 60 * 1000;
const FOUNDER_AUTH_MAX_ATTEMPTS = 12;
const founderAuthAttemptsByIp = new Map<string, number[]>();
let claimedFounderHashMemoryCache: string | null = null;

function isFounderAuthRateLimited(ipKey: string): boolean {
  const now = Date.now();
  const prev = founderAuthAttemptsByIp.get(ipKey) || [];
  const recent = prev.filter((ts) => now - ts < FOUNDER_AUTH_RATE_WINDOW_MS);
  if (recent.length >= FOUNDER_AUTH_MAX_ATTEMPTS) {
    founderAuthAttemptsByIp.set(ipKey, recent);
    return true;
  }
  recent.push(now);
  founderAuthAttemptsByIp.set(ipKey, recent);
  if (founderAuthAttemptsByIp.size > 500) {
    for (const [key, list] of founderAuthAttemptsByIp.entries()) {
      const kept = list.filter((ts) => now - ts < FOUNDER_AUTH_RATE_WINDOW_MS);
      if (kept.length === 0) founderAuthAttemptsByIp.delete(key);
      else founderAuthAttemptsByIp.set(key, kept);
    }
  }
  return false;
}

function isAllowedFounderUsername(rawUsername: string): boolean {
  const normalized = rawUsername.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!normalized) return false;
  const configured = (process.env.FOUNDER_LOGIN_USERNAME || 'founder').trim().toLowerCase();
  return (
    normalized === 'founder' ||
    normalized === 'developer' ||
    normalized === configured ||
    normalized === SINGLE_FOUNDER_EMAIL
  );
}

function verifySecretSha256TimingSafe(candidate: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(candidate, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

function hashFounderPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyFounderPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

async function readClaimedFounderPasswordHash(): Promise<string | null> {
  if (claimedFounderHashMemoryCache) return claimedFounderHashMemoryCache;
  try {
    const adminDb = getFirebaseAdminFirestore();
    const snap = await adminDb.doc('systemInternal/founderAuth').get();
    const data = snap.exists ? (snap.data() as { passwordHash?: unknown } | undefined) : undefined;
    if (data && typeof data.passwordHash === 'string' && data.passwordHash.startsWith('scrypt$')) {
      claimedFounderHashMemoryCache = data.passwordHash;
      return data.passwordHash;
    }
  } catch {
    // Non-fatal fallback to memory cache
  }
  return claimedFounderHashMemoryCache;
}

async function claimFounderPasswordHashOnce(hash: string): Promise<boolean> {
  if (claimedFounderHashMemoryCache) return false;
  try {
    const adminDb = getFirebaseAdminFirestore();
    await adminDb.doc('systemInternal/founderAuth').create({
      passwordHash: hash,
      email: SINGLE_FOUNDER_EMAIL,
      claimedAt: FieldValue.serverTimestamp(),
    });
    claimedFounderHashMemoryCache = hash;
    return true;
  } catch (err) {
    const anyErr = err as { code?: string | number; message?: string } | null;
    const code = String(anyErr?.code || '').toLowerCase();
    const msg = String(anyErr?.message || '').toLowerCase();
    if (code === '6' || code.includes('already-exists') || msg.includes('already exists')) {
      return false;
    }
    if (claimedFounderHashMemoryCache) return false;
    claimedFounderHashMemoryCache = hash;
    return true;
  }
}

async function ensureFounderFirebaseAuthAccount(password: string): Promise<void> {
  const adminAuth = getFirebaseAdminAuth();
  try {
    const existing = await adminAuth.getUserByEmail(SINGLE_FOUNDER_EMAIL);
    await adminAuth.updateUser(existing.uid, {
      password,
      emailVerified: true,
      disabled: false,
      displayName: existing.displayName || 'Founder CENDANA',
    });
  } catch (err) {
    if (isUserNotFoundAuthError(err)) {
      await adminAuth.createUser({
        email: SINGLE_FOUNDER_EMAIL,
        password,
        emailVerified: true,
        displayName: 'Founder CENDANA',
      });
      return;
    }
    throw err;
  }
}

function getFirebaseAdminApp() {
  return getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseConfig.projectId });
}

function getFirebaseAdminAuth() {
  return getAdminAuth(getFirebaseAdminApp());
}

function getFirebaseAdminFirestore() {
  const app = getFirebaseAdminApp();
  const dbId = (firebaseConfig.firestoreDatabaseId || '').trim();
  return dbId && dbId !== '(default)'
    ? getAdminFirestore(app, dbId)
    : getAdminFirestore(app);
}

function isProtectedDeveloperEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return FOUNDER_EMAILS.has(normalized) || CONCIERGE_EMAILS.has(normalized);
}

function isValidFirebaseUid(uid: string): boolean {
  return /^[a-zA-Z0-9_-]{1,128}$/.test(uid);
}

function isAdminIamError(err: unknown): boolean {
  const anyErr = err as {
    code?: string | number;
    message?: string;
    errorInfo?: { code?: string };
  } | null;
  const code = String(anyErr?.errorInfo?.code || anyErr?.code || '').toLowerCase();
  const msg = String(anyErr?.message || '').toLowerCase();
  return (
    code.includes('insufficient-permission') ||
    code.includes('permission-denied') ||
    code.includes('credential') ||
    code === '7' ||
    msg.includes('permission_denied') ||
    msg.includes('insufficient permission') ||
    msg.includes('could not load the default credentials') ||
    msg.includes('caller does not have permission') ||
    msg.includes('identitytoolkit')
  );
}

function isUserNotFoundAuthError(err: unknown): boolean {
  const anyErr = err as {
    code?: string;
    errorInfo?: { code?: string };
    message?: string;
  } | null;
  const code = String(anyErr?.errorInfo?.code || anyErr?.code || '').toLowerCase();
  const msg = String(anyErr?.message || '').toLowerCase();
  return code === 'auth/user-not-found' || msg.includes('no user record corresponding');
}

const PLAN_PRICES_IDR: Record<'monthly' | 'yearly', number> = {
  monthly: 25000,
  yearly: 225000,
};

function parseFirestoreNumberField(field?: {
  integerValue?: string;
  doubleValue?: number;
}): number | null {
  if (!field) return null;
  if (typeof field.doubleValue === 'number' && Number.isFinite(field.doubleValue) && field.doubleValue >= 0) {
    return Math.round(field.doubleValue);
  }
  if (typeof field.integerValue === 'string') {
    const parsed = Number(field.integerValue);
    if (Number.isFinite(parsed) && parsed >= 0) {
      return Math.round(parsed);
    }
  }
  return null;
}

function parseFirestoreStringField(field?: { stringValue?: string }): string | null {
  if (!field || typeof field.stringValue !== 'string') return null;
  const trimmed = field.stringValue.trim();
  if (!trimmed.startsWith('https://')) return null;
  try {
    const host = new URL(trimmed).hostname.toLowerCase();
    if (host !== 'lynk.id' && !host.endsWith('.lynk.id')) {
      return null;
    }
  } catch {
    return null;
  }
  return trimmed;
}

async function fetchLivePricingConfig(): Promise<{
  monthly: number;
  yearly: number;
  monthlyPaymentLink: string;
  yearlyPaymentLink: string;
}> {
  const fallback = {
    monthly: PLAN_PRICES_IDR.monthly,
    yearly: PLAN_PRICES_IDR.yearly,
    monthlyPaymentLink: 'https://lynk.id/kasbon/pro-bulanan',
    yearlyPaymentLink: 'https://lynk.id/kasbon/pro-lifetime',
  };
  try {
    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${dbId}/documents/appConfig/pricing`;
    const resp = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!resp.ok) return fallback;
    const docJson = (await resp.json()) as {
      fields?: {
        monthlyAmount?: { integerValue?: string; doubleValue?: number };
        yearlyAmount?: { integerValue?: string; doubleValue?: number };
        monthlyPaymentLink?: { stringValue?: string };
        yearlyPaymentLink?: { stringValue?: string };
      };
    };
    const monthly = parseFirestoreNumberField(docJson.fields?.monthlyAmount);
    const yearly = parseFirestoreNumberField(docJson.fields?.yearlyAmount);
    const monthlyPaymentLink = parseFirestoreStringField(docJson.fields?.monthlyPaymentLink);
    const yearlyPaymentLink = parseFirestoreStringField(docJson.fields?.yearlyPaymentLink);
    return {
      monthly: monthly ?? fallback.monthly,
      yearly: yearly ?? fallback.yearly,
      monthlyPaymentLink: monthlyPaymentLink ?? fallback.monthlyPaymentLink,
      yearlyPaymentLink: yearlyPaymentLink ?? fallback.yearlyPaymentLink,
    };
  } catch {
    return fallback;
  }
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface BillingOrderRecord {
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

interface ServerEntitlementRecord {
  uid: string;
  email?: string;
  plan: 'free' | 'pro';
  planStatus: 'active' | 'expired' | 'cancelled';
  planCycle: 'starter' | 'monthly' | 'yearly' | 'lifetime';
  expiresAt: string;
  updatedAt: string;
  lastOrderId: string;
  gateway: string;
}

interface ServerDevNotificationRecord {
  id: string;
  type: 'email_register' | 'subscription_checkout' | 'subscription_paid';
  title: string;
  message: string;
  actorUid: string;
  actorEmail: string;
  actorName: string;
  planCycle: '' | 'monthly' | 'yearly' | 'lifetime';
  amount: number;
  orderId: string;
  paymentMethod: string;
  isRead: boolean;
  createdAtMs: number;
  createdAt: string;
}

// Server billing & entitlement store (persisted to a durable directory with /tmp fallback)
function resolveBillingStateFilePath(): string {
  const legacyTmpFile = path.join(os.tmpdir(), 'kasbon-lynk-billing-state.json');
  const preferredDir = (process.env.BILLING_STATE_DIR || '').trim() || path.resolve(process.cwd(), '.kasbon-data');
  try {
    fs.mkdirSync(preferredDir, { recursive: true });
    const targetFile = path.join(preferredDir, 'kasbon-lynk-billing-state.json');
    if (!fs.existsSync(targetFile) && fs.existsSync(legacyTmpFile)) {
      fs.copyFileSync(legacyTmpFile, targetFile);
    }
    return targetFile;
  } catch {
    return legacyTmpFile;
  }
}
const BILLING_STATE_FILE = resolveBillingStateFilePath();
const billingOrders = new Map<string, BillingOrderRecord>();
const serverEntitlements = new Map<string, ServerEntitlementRecord>();
const serverEntitlementsByEmail = new Map<string, ServerEntitlementRecord>();
const processedLynkRefs = new Set<string>();
const serverDevNotifications = new Map<string, ServerDevNotificationRecord>();

try {
  if (fs.existsSync(BILLING_STATE_FILE)) {
    const rawState = JSON.parse(fs.readFileSync(BILLING_STATE_FILE, 'utf8')) as {
      orders?: BillingOrderRecord[];
      entitlementsByUid?: Array<[string, ServerEntitlementRecord]>;
      entitlementsByEmail?: Array<[string, ServerEntitlementRecord]>;
      processedRefs?: string[];
      devNotifications?: ServerDevNotificationRecord[];
    };
    for (const ord of rawState.orders || []) {
      if (ord?.orderId) billingOrders.set(ord.orderId, ord);
    }
    for (const [k, v] of rawState.entitlementsByUid || []) {
      if (k && v) serverEntitlements.set(k, v);
    }
    for (const [k, v] of rawState.entitlementsByEmail || []) {
      if (k && v) serverEntitlementsByEmail.set(k.toLowerCase(), v);
    }
    for (const ref of rawState.processedRefs || []) {
      if (ref) processedLynkRefs.add(ref);
    }
    for (const notif of rawState.devNotifications || []) {
      if (notif?.id) serverDevNotifications.set(notif.id, notif);
    }
  }
} catch {
  // Ignore missing or unreadable temp billing state
}

function persistBillingStateToDisk(): void {
  try {
    const sortedNotifs = Array.from(serverDevNotifications.values())
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 200);
    const payload = {
      orders: Array.from(billingOrders.values()).slice(-500),
      entitlementsByUid: Array.from(serverEntitlements.entries()),
      entitlementsByEmail: Array.from(serverEntitlementsByEmail.entries()),
      processedRefs: Array.from(processedLynkRefs.values()).slice(-1000),
      devNotifications: sortedNotifs,
    };
    fs.writeFileSync(BILLING_STATE_FILE, JSON.stringify(payload), 'utf8');
  } catch {
    // Non-fatal if temp directory is read-only
  }
}

function recordServerDevNotification(
  draft: DeveloperNotificationDraft,
  options?: { overwrite?: boolean }
): ServerDevNotificationRecord {
  const existing = serverDevNotifications.get(draft.id);
  if (existing && !options?.overwrite) {
    return existing;
  }
  const nowMs = Date.now();
  const record: ServerDevNotificationRecord = {
    ...draft,
    isRead: existing?.isRead ?? false,
    createdAtMs: existing?.createdAtMs ?? nowMs,
    createdAt: existing?.createdAt ?? new Date(nowMs).toISOString(),
  };
  serverDevNotifications.set(record.id, record);
  if (serverDevNotifications.size > 250) {
    const oldest = Array.from(serverDevNotifications.values())
      .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0))
      .slice(0, serverDevNotifications.size - 200);
    for (const item of oldest) {
      serverDevNotifications.delete(item.id);
    }
  }
  persistBillingStateToDisk();
  return record;
}

// Cached Google public x509 certs for zero-IAM Firebase ID token verification
let cachedCerts: Record<string, string> = {};
let certsFetchedAt = 0;

async function getGooglePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && Object.keys(cachedCerts).length > 0 && now - certsFetchedAt < 3600_000) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
    { signal: AbortSignal.timeout(6000) }
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public verification certificates');
  }
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsFetchedAt = now;
  return cachedCerts;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const json = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(json) as T;
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid Firebase ID token format');
  }
  const [headerB64, payloadB64, signatureB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  }>(payloadB64);

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token algorithm');
  }

  let certs = await getGooglePublicCerts(false);
  let cert = certs[header.kid];
  if (!cert) {
    certs = await getGooglePublicCerts(true);
    cert = certs[header.kid];
  }
  if (!cert) {
    throw new Error('Signing certificate not found for token');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();

  const sigBuffer = Buffer.from(signatureB64.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  if (!verifier.verify(cert, sigBuffer)) {
    throw new Error('Invalid Firebase ID token signature');
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${firebaseConfig.projectId}`;
  if (
    payload.aud !== firebaseConfig.projectId ||
    payload.iss !== expectedIssuer ||
    !payload.sub ||
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSec
  ) {
    throw new Error('Expired or mismatched Firebase ID token claims');
  }

  return {
    uid: payload.sub,
    email: (payload.email || '').toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
  };
}

function addDaysIso(baseIso: string | undefined, days: number): string {
  const now = Date.now();
  const baseMs = baseIso ? Date.parse(baseIso) : now;
  const effectiveStart = Number.isFinite(baseMs) && baseMs > now ? baseMs : now;
  return new Date(effectiveStart + days * 86_400_000).toISOString();
}

function activateProForOrder(order: BillingOrderRecord): ServerEntitlementRecord {
  const isLifetimeOrder = order.planCycle === 'lifetime' || order.planCycle === 'yearly';
  const effectiveCycle: 'monthly' | 'lifetime' = isLifetimeOrder ? 'lifetime' : 'monthly';
  const cleanEmail = (order.email || '').trim().toLowerCase();
  const current =
    (order.uid ? serverEntitlements.get(order.uid) : undefined) ||
    (cleanEmail ? serverEntitlementsByEmail.get(cleanEmail) : undefined);
  const nextExpiry = isLifetimeOrder ? '' : addDaysIso(current?.expiresAt, 30);
  const nowIso = new Date().toISOString();

  order.planCycle = effectiveCycle;
  order.status = 'paid';
  order.paidAt = nowIso;
  order.expiresAt = nextExpiry;

  const entitlement: ServerEntitlementRecord = {
    uid: order.uid,
    email: cleanEmail,
    plan: 'pro',
    planStatus: 'active',
    planCycle: effectiveCycle,
    expiresAt: nextExpiry,
    updatedAt: nowIso,
    lastOrderId: order.orderId,
    gateway: order.gateway,
  };
  if (order.uid) {
    serverEntitlements.set(order.uid, entitlement);
  }
  if (cleanEmail) {
    serverEntitlementsByEmail.set(cleanEmail, entitlement);
  }
  const methodLabel =
    order.paymentMethod === 'ewallet'
      ? 'E-Wallet Lynk.id'
      : order.paymentMethod === 'va'
        ? 'VA Lynk.id'
        : 'QRIS Lynk.id';
  recordServerDevNotification(
    buildSubscriptionPaidNotificationDraft({
      uid: order.uid,
      email: cleanEmail || 'pelanggan@kasbon.app',
      planCycle: order.planCycle,
      amount: order.amount,
      orderId: order.orderId,
      paymentMethod: order.mode === 'sandbox' ? `${methodLabel} (Sandbox)` : methodLabel,
    })
  );
  persistBillingStateToDisk();
  return entitlement;
}

async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Token autentikasi Firebase diperlukan.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const user = await verifyFirebaseIdToken(token);
    res.locals.user = user;
    res.locals.idToken = token;
    next();
  } catch (err) {
    res.status(401).json({
      error: err instanceof Error ? err.message : 'Sesi autentikasi tidak valid.',
    });
  }
}

async function verifyUserProEntitlement(
  user: VerifiedFirebaseUser,
  idToken: string
): Promise<boolean> {
  // 1. Verified Superuser permanently has Pro access
  if (isVerifiedSuperuserUser(user)) {
    return true;
  }

  // 2. Active server-verified payment entitlement (by UID or verified email from Lynk.id webhook)
  if (isActiveServerEntitlement(serverEntitlements.get(user.uid))) {
    return true;
  }
  if (
    user.emailVerified &&
    user.email &&
    isActiveServerEntitlement(serverEntitlementsByEmail.get(user.email.toLowerCase()))
  ) {
    return true;
  }

  // 3. Authoritative Firestore user document check using the caller's verified Firebase ID token
  if (!idToken || !user.uid || user.uid.length > 128) {
    return false;
  }
  try {
    const dbId = encodeURIComponent(firebaseConfig.firestoreDatabaseId || '(default)');
    const safeUid = encodeURIComponent(user.uid);
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${dbId}/documents/users/${safeUid}`;
    const resp = await fetch(url, {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) {
      if (resp.status !== 404) {
        console.warn(`[Pro Check] Firestore REST status ${resp.status} for uid ${user.uid}`);
      }
      return false;
    }
    const docJson = (await resp.json()) as { fields?: FirestoreRestUserFields };
    return evaluateFirestoreRestProAccess(docJson.fields);
  } catch (err) {
    console.warn('[Pro Check] Firestore REST lookup failed:', err instanceof Error ? err.message : err);
    // Fail closed if Firestore check fails
    return false;
  }
}

function isConfiguredGeminiKey(rawKey: string | undefined): rawKey is string {
  const trimmed = (rawKey || '').trim();
  return Boolean(trimmed && trimmed !== 'MY_GEMINI_API_KEY');
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  request: Parameters<GoogleGenAI['models']['generateContent']>[0],
  maxAttempts = 2
) {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await ai.models.generateContent(request);
    } catch (err) {
      lastErr = err;
      if (attempt >= maxAttempts || !isRetryableGeminiError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 650 * attempt));
    }
  }
  throw lastErr;
}

function createRequireProMiddleware(featureLabel: string) {
  return async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
    const user = res.locals.user as VerifiedFirebaseUser | undefined;
    const idToken = typeof res.locals.idToken === 'string' ? res.locals.idToken : '';
    if (!user) {
      res.status(401).json({ error: 'Token autentikasi Firebase diperlukan.' });
      return;
    }
    const hasPro = await verifyUserProEntitlement(user, idToken);
    if (!hasPro) {
      res.status(403).json({
        error: `Fitur ${featureLabel} khusus untuk pengguna CENDANA Pro. Paket Starter Free tidak dapat menggunakan layanan ini.`,
        code: 'PRO_REQUIRED',
      });
      return;
    }
    next();
  };
}

const requireAiAdvisorPro = createRequireProMiddleware('AI Advisor');
const requireAiAnalysisPro = createRequireProMiddleware('Analisis Keuangan AI');

let pendingDistBuild: Promise<void> | null = null;
let lastDistBuildMs = 0;
interface LiveCaptureRefreshResult {
  refreshed: boolean;
  error?: string;
}

let pendingCaptureRefresh: Promise<LiveCaptureRefreshResult> | null = null;
let lastCaptureRefreshMs = 0;

const PORTFOLIO_CAPTURE_EXPORT_MAP: ReadonlyArray<{ srcFile: string; exportName: string }> = [
  { srcFile: '01-login-page.png', exportName: 'kasbon-01-login-page.png' },
  { srcFile: '02-dashboard-beranda.png', exportName: 'kasbon-02-dashboard-beranda.png' },
  { srcFile: '03-wallet.png', exportName: 'kasbon-03-wallet.png' },
  { srcFile: '04-catat-transaksi.png', exportName: 'kasbon-04-catat-transaksi.png' },
  { srcFile: '05-transaksi.png', exportName: 'kasbon-05-transaksi.png' },
  { srcFile: '06-budget-kategori.png', exportName: 'kasbon-06-budget-kategori.png' },
  { srcFile: '07-nabungyuk.png', exportName: 'kasbon-07-nabungyuk.png' },
  { srcFile: '08-laporan-keuangan.png', exportName: 'kasbon-08-laporan-keuangan.png' },
  { srcFile: '09-pengingat-tagihan.png', exportName: 'kasbon-09-pengingat-tagihan.png' },
  { srcFile: '10-investasi.png', exportName: 'kasbon-10-investasi.png' },
  { srcFile: '11-pinjaman.png', exportName: 'kasbon-11-pinjaman.png' },
  { srcFile: '12-soraya-ai.png', exportName: 'kasbon-12-soraya-ai.png' },
  { srcFile: '13-pilihan-avatar-2d.png', exportName: 'kasbon-13-pilihan-avatar-2d.png' },
  { srcFile: '14-kasbon-subscription.png', exportName: 'kasbon-14-kasbon-subscription.png' },
  { srcFile: '15-panel-akun.png', exportName: 'kasbon-15-panel-akun.png' },
];

interface PortfolioCapturesManifest {
  capturedAt: string;
  revision: string;
  count: number;
}

function readCapturesManifest(): PortfolioCapturesManifest {
  const capturesDir = path.resolve(process.cwd(), 'public', 'assets', 'portfolio-captures');
  const manifestPath = path.join(capturesDir, 'captures-manifest.json');
  try {
    if (fs.existsSync(manifestPath)) {
      const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Partial<PortfolioCapturesManifest>;
      if (parsed && typeof parsed.revision === 'string' && typeof parsed.capturedAt === 'string') {
        return {
          capturedAt: parsed.capturedAt,
          revision: parsed.revision,
          count: typeof parsed.count === 'number' ? parsed.count : PORTFOLIO_CAPTURE_EXPORT_MAP.length,
        };
      }
    }
  } catch {
    // Fall back to latest PNG mtime
  }

  let latestMtimeMs = 0;
  let existingCount = 0;
  for (const item of PORTFOLIO_CAPTURE_EXPORT_MAP) {
    const filePath = path.join(capturesDir, item.srcFile);
    if (fs.existsSync(filePath)) {
      existingCount += 1;
      const mtimeMs = fs.statSync(filePath).mtimeMs;
      if (mtimeMs > latestMtimeMs) latestMtimeMs = mtimeMs;
    }
  }
  const ts = latestMtimeMs > 0 ? new Date(latestMtimeMs) : new Date();
  return {
    capturedAt: ts.toISOString(),
    revision: Math.floor(ts.getTime() / 1000).toString(36),
    count: existingCount,
  };
}

function readActiveAppVersion(): string {
  try {
    const appInfoPath = path.resolve(process.cwd(), 'src', 'config', 'appInfo.ts');
    const content = fs.readFileSync(appInfoPath, 'utf8');
    const match = content.match(/ACTIVE_APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
    return match?.[1] || 'v2.0.1';
  } catch {
    return 'v2.0.1';
  }
}

interface VerifiedReleaseSyncPayload {
  version: string;
  date?: string;
  type?: string;
  summary: string;
  highlights?: string[];
}

interface SanitizedVerifiedRelease {
  version: string;
  date: string;
  type: '' | 'Fitur Baru' | 'Pembaruan & Maintenance' | 'Rilis Mayor';
  summary: string;
  highlights: string[];
}

const VERIFIED_RELEASE_STATE_FILE = path.resolve(
  process.cwd(),
  '.kasbon-data',
  'verified-release-state.json'
);

function normalizeServerVersionKey(raw: string): string {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^v+\.?/i, 'v');
}

function stripControlChars(raw: string): string {
  return raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

function formatServerReleaseDisplayDate(rawDate?: string): string {
  const clean = typeof rawDate === 'string' ? stripControlChars(rawDate).slice(0, 40) : '';
  if (!clean) {
    return new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const monthIdx = Number(isoMatch[2]) - 1;
    const day = Number(isoMatch[3]);
    const parsed = new Date(
      Date.UTC(year, Math.max(0, Math.min(11, monthIdx)), Math.max(1, day))
    );
    if (Number.isFinite(parsed.getTime())) {
      return new Intl.DateTimeFormat('id-ID', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
        .format(parsed)
        .slice(0, 40);
    }
  }
  return clean;
}

function sanitizeVerifiedReleasePayload(
  raw: unknown
): SanitizedVerifiedRelease | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<VerifiedReleaseSyncPayload>;
  const rawVer = typeof obj.version === 'string' ? obj.version.trim() : '';
  const cleanedVer = rawVer.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24);
  if (!cleanedVer) return null;
  const version = /^\d/.test(cleanedVer) ? `v${cleanedVer}` : cleanedVer;

  const allowedTypes: ReadonlySet<string> = new Set([
    'Fitur Baru',
    'Pembaruan & Maintenance',
    'Rilis Mayor',
    '',
  ]);
  const rawType = typeof obj.type === 'string' ? stripControlChars(obj.type) : 'Fitur Baru';
  const type = (
    allowedTypes.has(rawType) ? rawType : 'Fitur Baru'
  ) as SanitizedVerifiedRelease['type'];

  const summary =
    (typeof obj.summary === 'string' ? stripControlChars(obj.summary).slice(0, 240) : '') ||
    `Pembaruan rilis ${version} telah diverifikasi FOUNDER.`;

  const highlightsRaw = Array.isArray(obj.highlights) ? obj.highlights : [];
  const highlights = highlightsRaw
    .filter((h): h is string => typeof h === 'string')
    .map((h) => stripControlChars(h).slice(0, 280))
    .filter((h) => h.length > 0)
    .slice(0, 12);
  if (highlights.length === 0) {
    highlights.push(summary);
  }

  return {
    version,
    date: formatServerReleaseDisplayDate(obj.date),
    type,
    summary,
    highlights,
  };
}

function splitTopLevelObjectBlocks(arrayBody: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = -1;
  let inQuote: "'" | '"' | '`' | null = null;
  let escaped = false;

  for (let i = 0; i < arrayBody.length; i += 1) {
    const ch = arrayBody[i];
    if (inQuote) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === inQuote) {
        inQuote = null;
      }
      continue;
    }

    if (ch === "'" || ch === '"' || ch === '`') {
      inQuote = ch;
      continue;
    }

    if (ch === '{') {
      if (depth === 0) start = i;
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0 && start !== -1) {
        blocks.push(arrayBody.slice(start, i + 1));
        start = -1;
      }
    }
  }
  return blocks;
}

function formatTsReleaseObjectBlock(release: SanitizedVerifiedRelease): string {
  const hlLines = release.highlights
    .map((h) => `        ${JSON.stringify(h)},`)
    .join('\n');
  return [
    '    {',
    `      version: ${JSON.stringify(release.version)},`,
    `      date: ${JSON.stringify(release.date)},`,
    `      type: ${JSON.stringify(release.type)},`,
    `      summary: ${JSON.stringify(release.summary)},`,
    '      highlights: [',
    hlLines,
    '      ],',
    '    }',
  ].join('\n');
}

function syncVerifiedReleaseToSourceFiles(
  raw: unknown
): { updated: boolean; release: SanitizedVerifiedRelease } | null {
  const release = sanitizeVerifiedReleasePayload(raw);
  if (!release) return null;

  const rootDir = process.cwd();
  const appInfoPath = path.resolve(rootDir, 'src', 'config', 'appInfo.ts');
  if (!appInfoPath.startsWith(rootDir + path.sep) || !fs.existsSync(appInfoPath)) {
    throw new Error('Berkas src/config/appInfo.ts tidak ditemukan.');
  }

  const original = fs.readFileSync(appInfoPath, 'utf8');
  const activeVersionRegex = /(const\s+ACTIVE_APP_VERSION\s*=\s*)(['"])[^'"]*\2(\s*;)/;
  if (!activeVersionRegex.test(original)) {
    throw new Error('Konstanta ACTIVE_APP_VERSION tidak ditemukan pada src/config/appInfo.ts.');
  }

  let nextContent = original.replace(
    activeVersionRegex,
    `$1${JSON.stringify(release.version)}$3`
  );

  const changelogStartMatch = nextContent.match(/changelog:\s*\[/);
  const changelogEndMarker = '] as AppReleaseNote[],';
  if (changelogStartMatch && changelogStartMatch.index !== undefined) {
    const openBracketIdx =
      changelogStartMatch.index + changelogStartMatch[0].length;
    const closeMarkerIdx = nextContent.indexOf(changelogEndMarker, openBracketIdx);
    if (closeMarkerIdx !== -1) {
      const existingBody = nextContent.slice(openBracketIdx, closeMarkerIdx);
      const existingBlocks = splitTopLevelObjectBlocks(existingBody);
      const targetKey = normalizeServerVersionKey(release.version);
      const retainedBlocks = existingBlocks.filter((block) => {
        const verMatch = block.match(/version:\s*(['"])([^'"]+)\1/);
        const blockVer = verMatch?.[2] || '';
        return normalizeServerVersionKey(blockVer) !== targetKey;
      });

      const newTopBlock = formatTsReleaseObjectBlock(release);
      const formattedExisting = retainedBlocks.map((b) => `    ${b.trim()}`);
      const allBlocks = [newTopBlock, ...formattedExisting];
      const rebuiltArray = `\n${allBlocks.join(',\n')},\n  `;

      nextContent =
        nextContent.slice(0, openBracketIdx) +
        rebuiltArray +
        nextContent.slice(closeMarkerIdx);
    }
  }

  const changed = nextContent !== original;
  if (changed) {
    const tmpPath = `${appInfoPath}.tmp-${process.pid}-${Date.now()}`;
    fs.writeFileSync(tmpPath, nextContent, 'utf8');
    fs.renameSync(tmpPath, appInfoPath);
    // Invalidate dist build cache so the next hosting ZIP build compiles the updated version & changelog
    lastDistBuildMs = 0;
  }

  try {
    const stateDir = path.dirname(VERIFIED_RELEASE_STATE_FILE);
    if (stateDir.startsWith(rootDir + path.sep)) {
      fs.mkdirSync(stateDir, { recursive: true });
      fs.writeFileSync(
        VERIFIED_RELEASE_STATE_FILE,
        JSON.stringify(
          {
            syncedAt: new Date().toISOString(),
            activeVersion: release.version,
            release,
          },
          null,
          2
        ) + '\n',
        'utf8'
      );
    }
  } catch (err) {
    console.warn(
      'Failed to persist verified release state snapshot:',
      err instanceof Error ? err.message : err
    );
  }

  return { updated: changed, release };
}

interface ServerReleaseManifest {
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
    apiKeyServerOnly: true;
    geminiConfigured: boolean;
  };
  checkedAt: string;
}

function unescapeTsQuotedString(raw: string): string {
  return raw
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTsStringArrayItems(block: string): string[] {
  const items: string[] = [];
  const regex = /(['"])((?:\\.|(?!\1).)+)\1/g;
  let m: RegExpExecArray | null = null;
  while ((m = regex.exec(block)) !== null) {
    const val = unescapeTsQuotedString(m[2] || '');
    if (val) items.push(val);
    if (items.length >= 10) break;
  }
  return items;
}

function readPublishedAppReleaseManifest(): ServerReleaseManifest {
  const activeVersion = readActiveAppVersion();
  const todayIso = new Date().toISOString().slice(0, 10);
  let releaseType = 'Fitur Baru';
  let displayDate = new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());
  let summary = `Pembaruan rilis ${activeVersion} telah dipublikasikan di AI Studio.`;
  let highlights: string[] = [
    `Pembaruan aplikasi CENDANA versi ${activeVersion} siap diverifikasi FOUNDER.`,
  ];

  try {
    const appInfoPath = path.resolve(process.cwd(), 'src', 'config', 'appInfo.ts');
    const content = fs.readFileSync(appInfoPath, 'utf8');
    const changelogIdx = content.indexOf('changelog:');
    if (changelogIdx !== -1) {
      const slice = content.slice(changelogIdx, changelogIdx + 4000);
      const firstBlockMatch = slice.match(/changelog:\s*\[\s*\{([\s\S]*?)\}\s*,/);
      const firstBlock = firstBlockMatch?.[1] || slice;

      const verMatch = firstBlock.match(/version:\s*['"]([^'"]+)['"]/);
      const topVersion = verMatch?.[1]?.trim() || '';
      // Prefer top changelog details only when it matches ACTIVE_APP_VERSION (or no mismatch)
      if (!topVersion || topVersion.toLowerCase() === activeVersion.toLowerCase()) {
        const dateMatch = firstBlock.match(/date:\s*['"]([^'"]+)['"]/);
        if (dateMatch?.[1]) displayDate = unescapeTsQuotedString(dateMatch[1]);

        const typeMatch = firstBlock.match(/type:\s*['"]([^'"]*)['"]/);
        if (typeMatch && typeMatch[1] !== undefined) {
          releaseType = unescapeTsQuotedString(typeMatch[1]) || 'Fitur Baru';
        }

        const summaryMatch = firstBlock.match(
          /summary:\s*(?:\r?\n\s*)?(['"])((?:\\.|(?!\1).)+)\1/
        );
        if (summaryMatch?.[2]) {
          summary = unescapeTsQuotedString(summaryMatch[2]);
        }

        const hlMatch = firstBlock.match(/highlights:\s*\[([\s\S]*?)\]/);
        if (hlMatch?.[1]) {
          const parsedHl = extractTsStringArrayItems(hlMatch[1]);
          if (parsedHl.length > 0) {
            highlights = parsedHl;
          }
        }
      }
    }
  } catch {
    // Keep clean fallback metadata above
  }

  let seedId = '';
  let seedTitle = '';
  let seedReleaseDate = todayIso;
  try {
    const updatesPath = path.resolve(process.cwd(), 'src', 'utils', 'featureUpdates.ts');
    const updatesContent = fs.readFileSync(updatesPath, 'utf8');
    const firstSeedMatch = updatesContent.match(
      /BUILT_IN_FEATURE_UPDATES[\s\S]*?\[\s*\{([\s\S]*?)\}\s*,/
    );
    const seedBlock = firstSeedMatch?.[1] || '';
    const seedVer = seedBlock.match(/version:\s*['"]([^'"]+)['"]/)?.[1]?.trim() || '';
    if (seedVer.toLowerCase() === activeVersion.toLowerCase()) {
      seedId = seedBlock.match(/id:\s*['"]([^'"]+)['"]/)?.[1]?.trim() || '';
      const rawSeedTitle = seedBlock.match(/title:\s*(['"])((?:\\.|(?!\1).)+)\1/)?.[2];
      if (rawSeedTitle) seedTitle = unescapeTsQuotedString(rawSeedTitle);
      const rawSeedDate = seedBlock.match(/releaseDate:\s*['"]([^'"]+)['"]/)?.[1];
      if (rawSeedDate) seedReleaseDate = rawSeedDate.trim();
    }
  } catch {
    // Ignore optional seed enrichment
  }

  const normalizedSlug = activeVersion
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const candidateId = seedId || `upd_publish_${normalizedSlug || 'latest'}`;
  const candidateTitle =
    seedTitle || `Update ${activeVersion}: ${summary}`.slice(0, 120);

  return {
    publishedVersion: activeVersion,
    releaseType,
    candidate: {
      id: candidateId,
      version: activeVersion,
      title: candidateTitle,
      summary: summary.slice(0, 400),
      highlights: highlights.slice(0, 10),
      releaseDate: seedReleaseDate,
      displayDate,
    },
    security: {
      apiKeyServerOnly: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 10),
    },
    checkedAt: new Date().toISOString(),
  };
}

function isExcludedAistudioAsset(fileName: string): boolean {
  return (
    fileName.startsWith('image_') ||
    fileName.startsWith('IMG_') ||
    fileName.startsWith('Gemini_') ||
    fileName.startsWith('WhatsApp_')
  );
}

function shouldSkipHostingFile(relPosixPath: string): boolean {
  const base = path.posix.basename(relPosixPath);
  if (
    relPosixPath.includes('/assets/aistudio/') &&
    (isExcludedAistudioAsset(base) || /(?:Founder_Emblem|Cendana_The_Founder|Concierge_Gateway|Archway_Key|CD-P01|CD-P02|Signature_Graphic|botanical|nexus|CD-T0|texture|midnight_subtle|royal_navy_subtle)/i.test(base))
  ) {
    return true;
  }
  if (
    base === '.env' ||
    base === '.env.local' ||
    (base.startsWith('.env.') && base !== '.env.example') ||
    base === '.DS_Store' ||
    base === 'Thumbs.db'
  ) {
    return true;
  }
  return false;
}

function collectDirectoryStats(
  absDir: string,
  relPrefix = ''
): { fileCount: number; totalBytes: number } {
  if (!fs.existsSync(absDir)) {
    return { fileCount: 0, totalBytes: 0 };
  }
  let fileCount = 0;
  let totalBytes = 0;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const absEntry = path.resolve(absDir, entry.name);
    if (!absEntry.startsWith(absDir + path.sep)) continue;
    const relPosix = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      const sub = collectDirectoryStats(absEntry, relPosix);
      fileCount += sub.fileCount;
      totalBytes += sub.totalBytes;
    } else if (entry.isFile()) {
      if (shouldSkipHostingFile(`/${relPosix}`)) continue;
      fileCount += 1;
      totalBytes += fs.statSync(absEntry).size;
    }
  }
  return { fileCount, totalBytes };
}

function appendDirToArchive(
  archive: Archiver,
  absDir: string,
  zipPrefix: string
): void {
  appendDirToArchiveExcluding(archive, absDir, zipPrefix, new Set());
}

function appendDirToArchiveExcluding(
  archive: Archiver,
  absDir: string,
  zipPrefix: string,
  excludedRootFiles: Set<string>
): void {
  if (!fs.existsSync(absDir)) return;
  const entries = fs.readdirSync(absDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const absEntry = path.resolve(absDir, entry.name);
    if (!absEntry.startsWith(absDir + path.sep)) continue;
    const zipEntryPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      appendDirToArchiveExcluding(archive, absEntry, zipEntryPath, excludedRootFiles);
    } else if (entry.isFile()) {
      if (zipPrefix === '' && excludedRootFiles.has(entry.name)) continue;
      if (shouldSkipHostingFile(`/${zipEntryPath}`)) continue;
      archive.file(absEntry, { name: zipEntryPath });
    }
  }
}

function appendLatestPortfolioCapturesFolder(archive: Archiver, rootDir: string): void {
  const capturesDir = path.resolve(rootDir, 'public', 'assets', 'portfolio-captures');
  if (!fs.existsSync(capturesDir)) return;
  for (const item of PORTFOLIO_CAPTURE_EXPORT_MAP) {
    const absCapture = path.join(capturesDir, item.srcFile);
    if (fs.existsSync(absCapture)) {
      archive.file(absCapture, { name: `kasbon-capture-fitur/${item.exportName}` });
    }
  }
  const manifest = readCapturesManifest();
  archive.append(JSON.stringify(manifest, null, 2) + '\n', {
    name: 'kasbon-capture-fitur/captures-manifest.json',
  });
}

async function refreshLivePortfolioCaptures(
  forceRefresh = false
): Promise<LiveCaptureRefreshResult> {
  const scriptPath = path.resolve(process.cwd(), 'scripts', 'capture-guide-screenshots.mjs');
  if (!fs.existsSync(scriptPath)) {
    return {
      refreshed: false,
      error: 'Script capture fitur (scripts/capture-guide-screenshots.mjs) tidak ditemukan di server.',
    };
  }
  const manifestPath = path.resolve(
    process.cwd(),
    'public',
    'assets',
    'portfolio-captures',
    'captures-manifest.json'
  );
  const now = Date.now();
  if (
    !forceRefresh &&
    fs.existsSync(manifestPath) &&
    now - lastCaptureRefreshMs < 90_000
  ) {
    return { refreshed: true };
  }
  if (pendingCaptureRefresh) {
    return pendingCaptureRefresh;
  }
  pendingCaptureRefresh = new Promise<LiveCaptureRefreshResult>((resolve) => {
    execFile(
      process.execPath,
      [scriptPath],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          PLAYWRIGHT_BROWSERS_PATH: process.env.PLAYWRIGHT_BROWSERS_PATH || '/ms-playwright',
          CAPTURE_BASE_URL: `http://localhost:${PORT}`,
        },
        timeout: 120_000,
        maxBuffer: 4 * 1024 * 1024,
      },
      (err, _stdout, stderr) => {
        if (!err) {
          lastCaptureRefreshMs = Date.now();
          resolve({ refreshed: true });
        } else {
          const detail = (stderr || err.message || '').trim().split('\n').slice(-4).join(' | ');
          console.warn('Live portfolio capture refresh failed:', detail || err.message);
          resolve({
            refreshed: false,
            error: detail || err.message || 'Gagal menjalankan pemotretan ulang 15 fitur.',
          });
        }
      }
    );
  }).finally(() => {
    pendingCaptureRefresh = null;
  });
  return pendingCaptureRefresh;
}

async function ensureFreshDistBuild(forceRebuild: boolean): Promise<void> {
  const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
  const now = Date.now();
  if (!forceRebuild && fs.existsSync(distIndex) && now - lastDistBuildMs < 15_000) {
    return;
  }
  if (pendingDistBuild) {
    await pendingDistBuild;
    return;
  }
  pendingDistBuild = (async () => {
    try {
      const { build } = await import('vite');
      await build({ logLevel: 'silent' });
      lastDistBuildMs = Date.now();
    } catch (err) {
      if (!fs.existsSync(distIndex)) {
        throw err;
      }
    } finally {
      pendingDistBuild = null;
    }
  })();
  await pendingDistBuild;
}

const HOSTING_HTACCESS = `# KasBon · Kas & Budgeting Online (kstudioproject.com)
# Konfigurasi Apache / cPanel / Hostinger / LiteSpeed SPA & PWA

DirectoryIndex index.html

<IfModule mod_mime.c>
  AddType application/manifest+json .webmanifest
  AddType application/javascript .mjs
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # Pastikan HTTPS aktif (aktifkan jika SSL sudah terpasang di domain)
  # RewriteCond %{HTTPS} !=on
  # RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # Jangan rewrite file atau folder yang benar-benar ada
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  # SPA Fallback ke index.html
  RewriteRule ^ index.html [L]
</IfModule>

<IfModule mod_headers.c>
  # Pastikan pembaruan versi aplikasi, api-config.json, manifest capture & Service Worker langsung terbaca tanpa nyangkut cache
  <FilesMatch "^(index\\.html|api-config\\.json|captures-manifest\\.json|sw\\.js|registerSW\\.js|manifest\\.webmanifest)$">
    Header set Cache-Control "no-store, no-cache, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
  </FilesMatch>

  # Pastikan 15 foto capture fitur aplikasi & scene promo terbaru selalu ter-update saat upload ZIP baru
  <FilesMatch "^(0[1-9]-.*|1[0-5]-.*|kasbon-[01][0-9]-.*|scene-.*)\\.png$">
    Header set Cache-Control "no-store, no-cache, must-revalidate, max-age=0"
    Header set Pragma "no-cache"
    Header set Expires "0"
  </FilesMatch>
</IfModule>
`;

const HOSTING_REDIRECTS = `/* /index.html 200
`;

function isAllowedCorsOrigin(origin: string | undefined): origin is string {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'kstudioproject.com' ||
      host === 'www.kstudioproject.com' ||
      host.endsWith('.kstudioproject.com') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app') ||
      host.endsWith('.web.app') ||
      host.endsWith('.firebaseapp.com') ||
      host.endsWith('.pages.dev') ||
      host.endsWith('.vercel.app')
    ) {
      return parsed.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1';
    }
    const appOrigin = process.env.APP_URL ? new URL(process.env.APP_URL).origin : '';
    if (appOrigin && parsed.origin === appOrigin) {
      return true;
    }
    const extraOrigins = (process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return extraOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}

function buildHostingGuideText(
  version: string,
  projectId: string,
  backendApiUrl = ''
): string {
  const cleanBackend = normalizeBackendApiUrl(backendApiUrl);
  return `====================================================================
PANDUAN PUBLIKASI CENDANA (${version}) KE DOMAIN KSTUDIOPROJECT.COM
====================================================================

1. JIKA MENGGUNAKAN PAKET STATIC HOSTING (Arenhost / cPanel / Hostinger / Niagahoster / Cloudflare Pages):
   a. Login ke cPanel / File Manager hosting Anda.
   b. Buka folder domain tujuan:
      - Untuk domain utama kstudioproject.com -> masuk ke folder "public_html/"
      - Untuk subdomain (misal kasbon.kstudioproject.com) -> masuk ke folder subdomain tersebut.
   c. Upload file ZIP paket static ini, lalu klik kanan -> Extract (langsung di dalam folder root domain).
   d. Pastikan file "index.html", "api-config.json", ".htaccess", dan folder "assets/" berada langsung di dalam folder root.

2. OPSI 1 (PENTING JIKA ARENHOST TIDAK MENDUKUNG NODE.JS):
   Hubungkan Paket Static ini ke Server Backend API terpisah agar fitur:
   - Analisis Keuangan AI (Gemini)
   - Soraya AI Advisor (Chat & Scan Foto Struk)
   - Aktivasi Pro Otomatis via Webhook Lynk.id
   berjalan penuh 100% di website static Anda!

   Cara mengatur:
   - Status di file ZIP ini: ${
     cleanBackend
       ? `SUDAH TERHUBUNG ke ${cleanBackend}`
       : 'Belum diisi (mode static mandiri; Analisis Laporan memakai kalkulator cerdas lokal).'
   }
   - Anda bisa mengisi atau mengubah URL server backend kapan saja dengan mengedit file "api-config.json" di folder public_html/:
     {
       "apiBaseUrl": "https://url-backend-node-anda.com"
     }
   - Server backend bisa dijalankan gratis/murah di Railway, Render, Cloud Run, atau VPS mana pun tanpa menyentuh hosting static Arenhost.

3. WAJIB: IZINKAN DOMAIN BARU DI FIREBASE AUTHENTICATION
   Agar Login Google & Email/Sandi berfungsi saat dibuka melalui kstudioproject.com:
   a. Buka https://console.firebase.google.com/project/${projectId}/authentication/settings
   b. Pilih tab "Settings" -> bagian "Authorized domains".
   c. Klik "Add domain" dan tambahkan:
      - kstudioproject.com
      - www.kstudioproject.com
      (atau subdomain yang Anda pakai, misalnya kasbon.kstudioproject.com)

4. JIKA MENGGUNAKAN PAKET FULL-STACK NODE.JS (Railway / Render / Cloud Run / VPS / cPanel Node.js):
   a. Jalankan server.ts / cpanel-server.mjs dengan Environment Variables:
      - NODE_ENV=production
      - GEMINI_API_KEY=isi_api_key_gemini_anda
      - APP_URL=https://url-backend-atau-domain-anda.com
      - ALLOWED_ORIGINS=https://kstudioproject.com,https://www.kstudioproject.com
      - LYNK_MERCHANT_KEY=isi_merchant_key_webhook_lynk_id_anda
   b. Di Lynk.id Dashboard -> Settings -> Integrations -> Webhooks, arahkan ke:
      https://url-backend-anda.com/api/webhooks/lynk

5. CATATAN KEAMANAN:
   - File .env (kunci API rahasia) sengaja TIDAK disertakan dalam file ZIP ini demi keamanan.
   - Seluruh data catatan keuangan & aturan keamanan Firestore sudah terhubung ke project Firebase "${projectId}".
`;
}

async function buildCpanelServerBundle(rootDir: string): Promise<string | null> {
  try {
    const esbuild = await import('esbuild');
    const result = await esbuild.build({
      entryPoints: [path.resolve(rootDir, 'server.ts')],
      bundle: true,
      platform: 'node',
      format: 'esm',
      target: 'node18',
      packages: 'external',
      write: false,
      logLevel: 'silent',
    });
    return result.outputFiles?.[0]?.text || null;
  } catch (err) {
    console.warn('Could not bundle cpanel-server.mjs:', err);
    return null;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Allow cross-origin API calls from Arenhost static hosting (kstudioproject.com) and preview domains
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (isAllowedCorsOrigin(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(
    express.json({
      limit: '10mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  // Public health check for Cloud Run, Firebase App Hosting, and Hybrid cPanel diagnostics
  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      service: 'kasbon-api',
      version: readActiveAppVersion(),
      projectId: firebaseConfig.projectId,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      lynkConfigured: Boolean(process.env.LYNK_MERCHANT_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  // Public version endpoint for PWA cache invalidation & auto-update
  app.get('/api/version', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      version: readActiveAppVersion(),
      timestamp: Date.now(),
    });
  });

  // Public release manifest for real-time AI Studio publish detection -> GOD MODE approval gate
  app.get('/api/app/release-manifest', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(readPublishedAppReleaseManifest());
  });

  // Server-side Founder fixed username session provisioning (never exposes secrets in client code)
  app.post('/api/auth/founder-login', async (req: Request, res: Response) => {
    const ipKey = req.ip || 'unknown';
    if (isFounderAuthRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan masuk Founder. Tunggu beberapa menit lalu coba lagi.',
      });
      return;
    }

    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isAllowedFounderUsername(username)) {
      res.status(401).json({ error: 'Username atau kata sandi Founder tidak sesuai.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Kata sandi minimal terdiri dari 6 karakter.' });
      return;
    }

    const envSecret = (process.env.FOUNDER_LOGIN_PASSWORD || '').trim();
    if (envSecret) {
      if (!verifySecretSha256TimingSafe(password, envSecret)) {
        res.status(401).json({ error: 'Username atau kata sandi Founder tidak sesuai.' });
        return;
      }
    } else {
      const claimedHash = await readClaimedFounderPasswordHash();
      if (!claimedHash) {
        res.json({
          ok: false,
          configured: false,
          needsClaim: true,
          email: SINGLE_FOUNDER_EMAIL,
        });
        return;
      }
      if (!verifyFounderPasswordScrypt(password, claimedHash)) {
        res.status(401).json({ error: 'Username atau kata sandi Founder tidak sesuai.' });
        return;
      }
    }

    try {
      await ensureFounderFirebaseAuthAccount(password);
      res.json({
        ok: true,
        configured: true,
        email: SINGLE_FOUNDER_EMAIL,
      });
    } catch (err) {
      if (isAdminIamError(err)) {
        res.status(503).json({
          ok: false,
          iamRequired: true,
          error:
            'Provisioning akun Founder otomatis membutuhkan role Firebase Authentication Admin di IAM.',
        });
        return;
      }
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyiapkan sesi autentikasi Founder.',
      });
    }
  });

  // One-time initial Founder password claim when FOUNDER_LOGIN_PASSWORD env var is not yet set
  app.post('/api/auth/founder-claim', async (req: Request, res: Response) => {
    const ipKey = req.ip || 'unknown';
    if (isFounderAuthRateLimited(ipKey)) {
      res.status(429).json({
        error: 'Terlalu banyak percobaan aktivasi Founder. Tunggu beberapa menit lalu coba lagi.',
      });
      return;
    }

    const envSecret = (process.env.FOUNDER_LOGIN_PASSWORD || '').trim();
    const existingClaim = await readClaimedFounderPasswordHash();
    if (envSecret || existingClaim) {
      res.status(409).json({
        error: 'Akun Founder sudah dikonfigurasi. Silakan masuk menggunakan form login standar.',
      });
      return;
    }

    const body = (req.body || {}) as { username?: unknown; password?: unknown };
    const username = typeof body.username === 'string' ? body.username : 'founder';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isAllowedFounderUsername(username)) {
      res.status(400).json({ error: 'Username Founder harus berupa "founder".' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Kata sandi Founder harus terdiri dari 6 hingga 128 karakter.' });
      return;
    }

    const newHash = hashFounderPasswordScrypt(password);
    const claimedNow = await claimFounderPasswordHashOnce(newHash);
    if (!claimedNow) {
      res.status(409).json({
        error: 'Akun Founder sudah pernah diklaim. Silakan masuk menggunakan kata sandi tersebut.',
      });
      return;
    }

    try {
      await ensureFounderFirebaseAuthAccount(password);
      res.json({
        ok: true,
        claimed: true,
        email: SINGLE_FOUNDER_EMAIL,
      });
    } catch (err) {
      if (isAdminIamError(err)) {
        res.status(503).json({
          ok: false,
          iamRequired: true,
          error:
            'Provisioning akun Founder otomatis membutuhkan role Firebase Authentication Admin di IAM.',
        });
        return;
      }
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Gagal membuat akun Founder di Firebase Authentication.',
      });
    }
  });

  // Public gateway capabilities (never exposes server keys)
  app.get('/api/billing/gateways', async (_req: Request, res: Response) => {
    const lynkConfigured = Boolean(process.env.LYNK_MERCHANT_KEY);
    const livePrices = await fetchLivePricingConfig();
    res.json({
      domain: 'kstudioproject.com',
      plans: {
        monthly: { cycle: 'monthly', amount: livePrices.monthly, days: 30 },
        lifetime: { cycle: 'lifetime', amount: livePrices.yearly, days: 0 },
        yearly: { cycle: 'yearly', amount: livePrices.yearly, days: 0 },
      },
      supportedMethods: ['qris', 'ewallet', 'va'],
      ewalletProviders: ['QRIS', 'GoPay', 'OVO', 'DANA', 'ShopeePay', 'Virtual Account'],
      gateways: {
        lynk: { configured: lynkConfigured, webhookPath: '/api/webhooks/lynk' },
      },
    });
  });

  // Fetch server-verified entitlement for current user (matched by UID or verified email)
  app.get('/api/billing/entitlement', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    const cleanEmail = (user.email || '').toLowerCase();
    const userOrders = Array.from(billingOrders.values()).filter(
      (o) => o.uid === user.uid || (user.emailVerified && cleanEmail && o.email === cleanEmail)
    );

    if (isVerifiedSuperuserUser(user)) {
      res.json({
        uid: user.uid,
        plan: 'pro',
        planStatus: 'active',
        planCycle: 'lifetime',
        expiresAt: '',
        role: 'superuser',
        orders: userOrders,
      });
      return;
    }

    const uidEntitlement = serverEntitlements.get(user.uid) || null;
    const emailEntitlement =
      user.emailVerified && cleanEmail
        ? serverEntitlementsByEmail.get(cleanEmail) || null
        : null;
    const entitlement =
      (isActiveServerEntitlement(uidEntitlement) ? uidEntitlement : null) ||
      (isActiveServerEntitlement(emailEntitlement) ? emailEntitlement : null) ||
      uidEntitlement ||
      emailEntitlement;
    const activeByServer = isActiveServerEntitlement(entitlement);

    res.json({
      uid: user.uid,
      plan: activeByServer ? 'pro' : 'free',
      planStatus: activeByServer ? 'active' : entitlement?.planStatus || 'active',
      planCycle: activeByServer && entitlement ? entitlement.planCycle : 'starter',
      expiresAt: entitlement?.expiresAt || '',
      role: 'user',
      orders: userOrders,
    });
  });

  // Create Lynk.id checkout invoice record (QRIS, E-Wallet & Virtual Account)
  app.post('/api/billing/create-invoice', requireAuth, async (req: Request, res: Response) => {
    try {
      const user = res.locals.user as VerifiedFirebaseUser;
      const body = (req.body || {}) as {
        planCycle?: string;
        gateway?: string;
        paymentMethod?: string;
      };

      const planCycle: 'monthly' | 'lifetime' =
        body.planCycle === 'lifetime' || body.planCycle === 'yearly' ? 'lifetime' : 'monthly';
      if (body.gateway && body.gateway !== 'lynk') {
        res.status(400).json({
          error: 'Saat ini pembayaran Upgrade Pro menggunakan gateway Lynk.id.',
        });
        return;
      }
      if (
        body.paymentMethod &&
        body.paymentMethod !== 'qris' &&
        body.paymentMethod !== 'ewallet' &&
        body.paymentMethod !== 'va'
      ) {
        res.status(400).json({
          error: 'Metode pembayaran hanya mendukung QRIS, E-Wallet, atau Virtual Account.',
        });
        return;
      }

      const gateway = 'lynk' as const;
      const paymentMethod =
        body.paymentMethod === 'ewallet'
          ? 'ewallet'
          : body.paymentMethod === 'va'
            ? 'va'
            : 'qris';

      const livePrices = await fetchLivePricingConfig();
      const amount = planCycle === 'lifetime' ? livePrices.yearly : livePrices.monthly;
      const orderId = `KBPRO-${Date.now().toString(36).toUpperCase()}-${crypto
        .randomBytes(3)
        .toString('hex')
        .toUpperCase()}`;

      const checkoutUrl =
        planCycle === 'lifetime' ? livePrices.yearlyPaymentLink : livePrices.monthlyPaymentLink;
      const mode: 'live' | 'sandbox' = process.env.LYNK_MERCHANT_KEY ? 'live' : 'sandbox';
      const paymentCode = orderId;

      const record: BillingOrderRecord = {
        orderId,
        uid: user.uid,
        email: (user.email || '').toLowerCase(),
        planCycle,
        amount,
        gateway,
        paymentMethod,
        mode,
        status: 'pending',
        checkoutUrl,
        paymentCode,
        createdAt: new Date().toISOString(),
        paidAt: '',
        expiresAt: '',
      };
      billingOrders.set(orderId, record);
      if (!isVerifiedSuperuserUser(user)) {
        const methodLabel =
          paymentMethod === 'ewallet'
            ? 'E-Wallet Lynk.id'
            : paymentMethod === 'va'
              ? 'VA Lynk.id'
              : 'QRIS Lynk.id';
        recordServerDevNotification(
          buildSubscriptionCheckoutNotificationDraft({
            uid: user.uid,
            email: (user.email || '').toLowerCase(),
            planCycle,
            amount,
            orderId,
            paymentMethod: methodLabel,
          })
        );
      } else {
        persistBillingStateToDisk();
      }

      res.json(record);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal membuat tagihan pembayaran Lynk.id.',
      });
    }
  });

  // Sandbox verification endpoint (disabled in production unless verified superuser or explicitly allowed)
  app.post('/api/billing/sandbox-settle', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    const isVerifiedSuperuser = isVerifiedSuperuserUser(user);
    if (IS_PROD && !isVerifiedSuperuser && process.env.ALLOW_SANDBOX_BILLING !== 'true') {
      res.status(403).json({
        error: 'Simulasi pembayaran sandbox dinonaktifkan di lingkungan produksi.',
      });
      return;
    }
    const { orderId } = (req.body || {}) as { orderId?: string };
    if (!orderId || typeof orderId !== 'string') {
      res.status(400).json({ error: 'orderId wajib diisi.' });
      return;
    }
    const order = billingOrders.get(orderId);
    if (!order || order.uid !== user.uid) {
      res.status(404).json({ error: 'Order tidak ditemukan untuk akun Anda.' });
      return;
    }
    if (order.mode !== 'sandbox') {
      res.status(403).json({
        error: 'Order gateway live harus dikonfirmasi melalui webhook resmi Lynk.id.',
      });
      return;
    }
    const entitlement = activateProForOrder(order);
    res.json({ order, entitlement });
  });

  // Developer-only: delete a billing order from server history
  app.delete('/api/billing/orders/:orderId', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat menghapus riwayat transaksi.' });
      return;
    }
    const { orderId } = req.params;
    const removed = billingOrders.delete(orderId);
    if (removed) {
      persistBillingStateToDisk();
    }
    res.json({ deleted: removed, orderId });
  });

  // Signed-in user event backup: report newly created email registration to developer feed
  app.post('/api/notifications/register-event', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (isVerifiedSuperuserUser(user)) {
      res.json({ recorded: false, skipped: 'superuser' });
      return;
    }
    const body = (req.body || {}) as { displayName?: string; providerLabel?: string };
    const cleanName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 100) : '';
    const providerLabel =
      typeof body.providerLabel === 'string' && body.providerLabel.trim()
        ? body.providerLabel.trim().slice(0, 40)
        : 'Email & Kata Sandi';
    const record = recordServerDevNotification(
      buildEmailRegisterNotificationDraft({
        uid: user.uid,
        email: user.email || '',
        displayName: cleanName,
        providerLabel,
      })
    );
    res.json({ recorded: true, id: record.id });
  });

  // Developer-only: list server-recorded notifications (especially Lynk.id paid webhooks)
  app.get('/api/developer/notifications', requireAuth, (_req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat melihat notifikasi.' });
      return;
    }
    const notifications = Array.from(serverDevNotifications.values())
      .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
      .slice(0, 100);
    res.json({ notifications });
  });

  // Developer-only: mark a server notification as read
  app.patch('/api/developer/notifications/:id/read', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat memperbarui notifikasi.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      res.status(400).json({ error: 'ID notifikasi tidak valid.' });
      return;
    }
    const target = serverDevNotifications.get(id);
    if (target) {
      target.isRead = true;
      serverDevNotifications.set(id, target);
      persistBillingStateToDisk();
    }
    res.json({ updated: Boolean(target), id });
  });

  // Developer-only: mark all server notifications as read
  app.post('/api/developer/notifications/read-all', requireAuth, (_req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat memperbarui notifikasi.' });
      return;
    }
    let updatedCount = 0;
    for (const [id, item] of serverDevNotifications.entries()) {
      if (!item.isRead) {
        item.isRead = true;
        serverDevNotifications.set(id, item);
        updatedCount += 1;
      }
    }
    if (updatedCount > 0) {
      persistBillingStateToDisk();
    }
    res.json({ updatedCount });
  });

  // Developer-only: delete a server notification
  app.delete('/api/developer/notifications/:id', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat menghapus notifikasi.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
      res.status(400).json({ error: 'ID notifikasi tidak valid.' });
      return;
    }
    const deleted = serverDevNotifications.delete(id);
    if (deleted) {
      persistBillingStateToDisk();
    }
    res.json({ deleted, id });
  });

  // Developer-only: list all active server-verified payment entitlements (Lynk.id webhooks / checkouts)
  app.get('/api/developer/entitlements', requireAuth, (_req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat melihat entitlement server.' });
      return;
    }
    const dedup = new Map<string, ServerEntitlementRecord>();
    const addCandidate = (rec?: ServerEntitlementRecord | null) => {
      if (!rec || !isActiveServerEntitlement(rec)) return;
      const key = rec.uid ? `uid:${rec.uid}` : `email:${(rec.email || '').toLowerCase()}`;
      if (!key || key === 'email:') return;
      const existing = dedup.get(key);
      if (!existing || Date.parse(rec.updatedAt || '') >= Date.parse(existing.updatedAt || '')) {
        dedup.set(key, rec);
      }
    };
    for (const rec of serverEntitlements.values()) addCandidate(rec);
    for (const rec of serverEntitlementsByEmail.values()) addCandidate(rec);

    res.json({
      entitlements: Array.from(dedup.values()).map((rec) => {
        const matchedOrder = rec.lastOrderId ? billingOrders.get(rec.lastOrderId) : undefined;
        return {
          ...rec,
          amount: matchedOrder?.amount,
          paymentMethod: matchedOrder?.paymentMethod,
        };
      }),
    });
  });

  // Developer-only: keep server entitlement store in sync when GOD MODE changes or revokes a user's plan
  app.post('/api/developer/entitlements/sync', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat menyinkronkan paket pengguna.' });
      return;
    }
    const body = (req.body || {}) as {
      uid?: string;
      email?: string;
      makePro?: boolean;
      planCycle?: string;
      expiresAt?: string;
    };
    const uid = typeof body.uid === 'string' ? body.uid.trim() : '';
    const cleanEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!uid && !cleanEmail) {
      res.status(400).json({ error: 'uid atau email wajib diisi.' });
      return;
    }
    if (uid && !isValidFirebaseUid(uid)) {
      res.status(400).json({ error: 'UID pengguna tidak valid.' });
      return;
    }

    if (!body.makePro) {
      if (uid) {
        const existingByUid = serverEntitlements.get(uid);
        if (existingByUid?.email) {
          serverEntitlementsByEmail.delete(existingByUid.email.toLowerCase());
        }
        serverEntitlements.delete(uid);
      }
      if (cleanEmail) {
        const existingByEmail = serverEntitlementsByEmail.get(cleanEmail);
        if (existingByEmail?.uid) {
          serverEntitlements.delete(existingByEmail.uid);
        }
        serverEntitlementsByEmail.delete(cleanEmail);
      }
      persistBillingStateToDisk();
      res.json({ synced: true, active: false });
      return;
    }

    const cycle: 'monthly' | 'yearly' | 'lifetime' =
      body.planCycle === 'lifetime'
        ? 'lifetime'
        : body.planCycle === 'yearly'
          ? 'yearly'
          : 'monthly';
    const expiresAt = typeof body.expiresAt === 'string' ? body.expiresAt.trim().slice(0, 40) : '';

    // If developer grants trial, clear any old server payment override so Firestore trial rules stay authoritative
    if (body.planCycle === 'trial') {
      if (uid) serverEntitlements.delete(uid);
      if (cleanEmail) serverEntitlementsByEmail.delete(cleanEmail);
      persistBillingStateToDisk();
      res.json({ synced: true, active: false });
      return;
    }

    const updatedRecord: ServerEntitlementRecord = {
      uid,
      email: cleanEmail,
      plan: 'pro',
      planStatus: 'active',
      planCycle: cycle,
      expiresAt: cycle === 'lifetime' ? '' : expiresAt,
      updatedAt: new Date().toISOString(),
      lastOrderId: `DEV-${Date.now().toString(36).toUpperCase()}`,
      gateway: 'superuser',
    };
    if (uid) serverEntitlements.set(uid, updatedRecord);
    if (cleanEmail) serverEntitlementsByEmail.set(cleanEmail, updatedRecord);
    persistBillingStateToDisk();
    res.json({ synced: true, active: true, entitlement: updatedRecord });
  });

  // Developer-only: list registered Firebase Authentication users (including unverified / Auth-only anomalies)
  app.get('/api/developer/auth-users', requireAuth, async (_req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat melihat daftar email terdaftar.' });
      return;
    }
    try {
      const adminAuth = getFirebaseAdminAuth();
      const users: Array<{
        uid: string;
        email: string;
        displayName: string;
        emailVerified: boolean;
        disabled: boolean;
        creationTime: string;
        lastSignInTime: string;
        providers: string[];
      }> = [];
      let nextPageToken: string | undefined;
      let pageGuard = 0;
      do {
        const page = await adminAuth.listUsers(1000, nextPageToken);
        for (const rec of page.users) {
          users.push({
            uid: rec.uid,
            email: rec.email || '',
            displayName: rec.displayName || '',
            emailVerified: Boolean(rec.emailVerified),
            disabled: Boolean(rec.disabled),
            creationTime: rec.metadata?.creationTime || '',
            lastSignInTime: rec.metadata?.lastSignInTime || '',
            providers: (rec.providerData || []).map((p) => p.providerId).filter(Boolean),
          });
        }
        nextPageToken = page.pageToken;
        pageGuard += 1;
      } while (nextPageToken && pageGuard < 5);

      res.json({ available: true, users });
    } catch (err) {
      if (isAdminIamError(err)) {
        res.json({ available: false, reason: 'IAM_ROLE_REQUIRED', users: [] });
        return;
      }
      res.status(500).json({
        available: false,
        reason: 'ERROR',
        error: err instanceof Error ? err.message : 'Gagal memuat daftar user Firebase Auth.',
        users: [],
      });
    }
  });

  // Developer-only: delete user from Firebase Authentication + clear server billing & entitlement state
  app.delete('/api/developer/users/:uid', requireAuth, async (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat menghapus akun.' });
      return;
    }
    const uid = String(req.params.uid || '').trim();
    if (!isValidFirebaseUid(uid)) {
      res.status(400).json({ error: 'UID pengguna tidak valid.' });
      return;
    }
    if (uid === user.uid) {
      res.status(400).json({ error: 'Akun developer tidak dapat dihapus.' });
      return;
    }

    let authDeleted = false;
    let iamRequired = false;

    try {
      const adminAuth = getFirebaseAdminAuth();
      const targetRecord = await adminAuth.getUser(uid);
      if (isProtectedDeveloperEmail(targetRecord.email)) {
        res.status(400).json({ error: 'Akun developer tidak dapat dihapus.' });
        return;
      }
      await adminAuth.deleteUser(uid);
      authDeleted = true;
    } catch (err) {
      if (isUserNotFoundAuthError(err)) {
        authDeleted = true;
      } else if (isAdminIamError(err)) {
        iamRequired = true;
      } else {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Gagal menghapus email dari Firebase Authentication.',
        });
        return;
      }
    }

    const deletedEntitlement = serverEntitlements.get(uid);
    if (deletedEntitlement?.email) {
      serverEntitlementsByEmail.delete(deletedEntitlement.email.toLowerCase());
    }
    serverEntitlements.delete(uid);
    for (const [emailKey, rec] of serverEntitlementsByEmail.entries()) {
      if (rec.uid === uid) {
        serverEntitlementsByEmail.delete(emailKey);
      }
    }
    for (const [ordId, ord] of billingOrders.entries()) {
      if (ord.uid === uid) {
        billingOrders.delete(ordId);
      }
    }
    persistBillingStateToDisk();
    res.json({ deleted: true, cleared: true, uid, authDeleted, iamRequired });
  });

  // Developer-only: bulk delete inactive / anomaly users from Firebase Authentication + server billing
  app.post('/api/developer/auth-users/bulk-delete', requireAuth, async (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat menghapus akun secara massal.' });
      return;
    }

    const body = (req.body || {}) as { uids?: unknown };
    const rawUids = Array.isArray(body.uids) ? body.uids : [];
    const candidateUids = Array.from(
      new Set(
        rawUids
          .map((item) => (typeof item === 'string' ? item.trim() : ''))
          .filter((id) => isValidFirebaseUid(id) && id !== user.uid)
      )
    ).slice(0, 50);

    if (candidateUids.length === 0) {
      res.status(400).json({ error: 'Pilih minimal satu akun valid untuk dihapus.' });
      return;
    }

    let deletedUids: string[] = [];
    let failedCount = 0;
    let skippedCount = rawUids.length - candidateUids.length;
    let authDeleted = false;
    let iamRequired = false;

    try {
      const adminAuth = getFirebaseAdminAuth();
      const lookupRes = await adminAuth.getUsers(candidateUids.map((id) => ({ uid: id })));
      const protectedUids = new Set(
        lookupRes.users
          .filter((u) => isProtectedDeveloperEmail(u.email))
          .map((u) => u.uid)
      );
      skippedCount += protectedUids.size;

      const safeUids = candidateUids.filter((id) => !protectedUids.has(id));
      if (safeUids.length === 0) {
        res.json({
          deletedUids: [],
          failedCount: 0,
          skippedCount,
          authDeleted: true,
          iamRequired: false,
        });
        return;
      }

      const bulkRes = await adminAuth.deleteUsers(safeUids);
      const failedIndexSet = new Set<number>();
      for (const errItem of bulkRes.errors) {
        if (!isUserNotFoundAuthError(errItem.error)) {
          failedIndexSet.add(errItem.index);
        }
      }
      deletedUids = safeUids.filter((_, idx) => !failedIndexSet.has(idx));
      failedCount = failedIndexSet.size;
      authDeleted = deletedUids.length > 0 || failedCount === 0;
    } catch (err) {
      if (isAdminIamError(err)) {
        iamRequired = true;
        deletedUids = candidateUids;
      } else {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Gagal menghapus akun secara massal di Firebase Authentication.',
        });
        return;
      }
    }

    const deletedSet = new Set(deletedUids);
    for (const id of deletedUids) {
      serverEntitlements.delete(id);
    }
    for (const [ordId, ord] of billingOrders.entries()) {
      if (deletedSet.has(ord.uid)) {
        billingOrders.delete(ordId);
      }
    }
    persistBillingStateToDisk();

    res.json({
      deletedUids,
      failedCount,
      skippedCount: Math.max(0, skippedCount),
      authDeleted,
      iamRequired,
    });
  });

  // Secure private build delivery endpoint for Founder modules
  app.get('/api/private/admin-payload', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedFounderUser(user)) {
      res.status(403).json({ error: 'Akses ditolak. Modul privat Founder memerlukan otorisasi Founder terverifikasi.' });
      return;
    }

    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.json({
      status: 'authorized',
      message: 'Authorized private build payload granted.',
      version: readActiveAppVersion(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/private/founder-bundle.js', requireAuth, async (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedFounderUser(user)) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({ error: 'Akses ditolak. Modul privat Founder memerlukan otorisasi Founder terverifikasi.' });
      return;
    }

    try {
      const rootDir = process.cwd();
      const privateBundlePath = path.resolve(rootDir, '.private-dist', 'founder-bundle.js');
      if (!fs.existsSync(privateBundlePath)) {
        const { buildFounderPrivateBundle } = await import('./scripts/build-private-bundle.mjs');
        await buildFounderPrivateBundle();
      }
      const bundleContent = fs.readFileSync(privateBundlePath, 'utf8');
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(bundleContent);
    } catch (err) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal memuat private build Founder.',
      });
    }
  });

  // Developer-only: inspect hosting export package readiness
  app.get('/api/developer/hosting-package/info', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat mengakses fitur ini.' });
      return;
    }

    const rootDir = process.cwd();
    const distDir = path.resolve(rootDir, 'dist');
    const distReady = fs.existsSync(path.join(distDir, 'index.html'));
    const distStats = distReady ? collectDirectoryStats(distDir) : { fileCount: 0, totalBytes: 0 };

    const hostHeader = req.get('host') || '';
    const protoHeader = (req.get('x-forwarded-proto') || req.protocol || 'https').split(',')[0].trim();
    const requestOrigin =
      hostHeader && !hostHeader.startsWith('localhost') && !hostHeader.startsWith('127.0.0.1')
        ? `${protoHeader}://${hostHeader}`
        : '';
    const rawOrigin =
      process.env.CLOUD_RUN_URL || process.env.APP_URL || requestOrigin;
    const normalizedOrigin = normalizeBackendApiUrl(rawOrigin);
    let suggestedBackendUrl = normalizedOrigin;
    if (normalizedOrigin) {
      try {
        const parsedOrigin = new URL(normalizedOrigin);
        if (
          (parsedOrigin.hostname.startsWith('ais-dev-') ||
            parsedOrigin.hostname.startsWith('ais-pre-')) &&
          parsedOrigin.hostname.endsWith('.run.app')
        ) {
          // AI Studio preview/shared URLs sit behind a Google auth proxy (HTTP 302 to external requests)
          // so never auto-embed them into static Arenhost api-config.json.
          suggestedBackendUrl = '';
        }
      } catch {
        // keep normalizedOrigin
      }
    }

    res.json({
      version: readActiveAppVersion(),
      suggestedDomain: 'kstudioproject.com',
      suggestedBackendUrl,
      firebaseProjectId: firebaseConfig.projectId,
      distReady,
      distFileCount: distStats.fileCount,
      distSizeBytes: distStats.totalBytes,
      capturesManifest: readCapturesManifest(),
    });
  });

  // Developer-only: re-capture all 15 live application screenshots + promo scenes in real-time
  app.post('/api/developer/captures/refresh', requireAuth, async (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat memperbarui capture aplikasi.' });
      return;
    }

    try {
      const result = await refreshLivePortfolioCaptures(true);
      if (!result.refreshed) {
        res.status(500).json({
          error: result.error || 'Gagal memotret ulang 15 fitur aplikasi secara otomatis.',
        });
        return;
      }
      // Keep dist/index.html fresh in background if dist/ was not yet built; PNGs & manifest were already mirrored synchronously
      const distIndex = path.resolve(process.cwd(), 'dist', 'index.html');
      if (!fs.existsSync(distIndex)) {
        void ensureFreshDistBuild(false).catch(() => {});
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        refreshed: true,
        manifest: readCapturesManifest(),
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Gagal memperbarui capture aplikasi.',
      });
    }
  });

  // Developer-only: synchronize verified Founder release directly to src/config/appInfo.ts & ZIP build pipeline
  app.post('/api/developer/release/sync', requireAuth, (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({
        error: 'Hanya akun developer terverifikasi yang dapat menyinkronkan versi rilis.',
      });
      return;
    }

    try {
      const synced = syncVerifiedReleaseToSourceFiles(req.body);
      if (!synced) {
        res.status(400).json({
          error: 'Payload rilis tidak valid. Sertakan nomor versi dan ringkasan pembaruan.',
        });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        updated: synced.updated,
        version: synced.release.version,
        release: synced.release,
      });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Gagal menyinkronkan versi rilis terbaru ke sumber & ZIP.',
      });
    }
  });

  // Developer-only: build & stream ready-to-extract hosting ZIP archive
  app.post('/api/developer/hosting-package/download', requireAuth, async (req: Request, res: Response) => {
    const user = res.locals.user as VerifiedFirebaseUser;
    if (!isVerifiedSuperuserUser(user)) {
      res.status(403).json({ error: 'Hanya akun developer terverifikasi yang dapat mengunduh paket hosting.' });
      return;
    }

    const body = (req.body || {}) as {
      packageType?: string;
      rebuild?: boolean;
      refreshCaptures?: boolean;
      backendApiUrl?: string;
      appVersion?: string;
      verifiedRelease?: VerifiedReleaseSyncPayload | null;
    };
    const packageType = body.packageType === 'fullstack' ? 'fullstack' : body.packageType === 'static' ? 'static' : null;
    if (!packageType) {
      res.status(400).json({ error: 'Tipe paket tidak valid. Pilih "static" atau "fullstack".' });
      return;
    }

    const cleanBackendApiUrl = normalizeBackendApiUrl(body.backendApiUrl);
    const requestedVersion =
      typeof body.appVersion === 'string'
        ? body.appVersion.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 32)
        : '';

    try {
      let releaseSyncedBeforeBuild = false;
      if (body.verifiedRelease) {
        const synced = syncVerifiedReleaseToSourceFiles(body.verifiedRelease);
        if (synced?.updated) {
          releaseSyncedBeforeBuild = true;
        }
      }
      if (body.refreshCaptures !== false) {
        await refreshLivePortfolioCaptures(Boolean(body.refreshCaptures));
      }
      await ensureFreshDistBuild(body.rebuild !== false || releaseSyncedBeforeBuild);

      const rootDir = process.cwd();
      const distDir = path.resolve(rootDir, 'dist');
      if (!fs.existsSync(path.join(distDir, 'index.html'))) {
        res.status(500).json({ error: 'Folder build produksi (dist/) belum tersedia.' });
        return;
      }

      const version = requestedVersion || readActiveAppVersion();
      const safeVer = version.replace(/[^a-zA-Z0-9._-]/g, '');
      const fileName = `kasbon-kstudioproject-${packageType}-${safeVer}.zip`;

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Cache-Control', 'no-store');

      const archive = new ZipArchive({ zlib: { level: 9 } });

      archive.on('warning', (warnErr: ArchiverError) => {
        if (warnErr.code !== 'ENOENT') {
          console.warn('Hosting ZIP warning:', warnErr.message);
        }
      });

      archive.on('error', (zipErr: ArchiverError) => {
        if (!res.headersSent) {
          res.status(500).json({ error: zipErr.message || 'Gagal membuat arsip ZIP.' });
        } else {
          res.end();
        }
      });

      archive.pipe(res);

      const guideText = buildHostingGuideText(
        version,
        firebaseConfig.projectId,
        cleanBackendApiUrl
      );

      if (packageType === 'static') {
        appendDirToArchiveExcluding(archive, distDir, '', new Set(['api-config.json']));
        appendLatestPortfolioCapturesFolder(archive, rootDir);
        archive.append(
          JSON.stringify({ apiBaseUrl: cleanBackendApiUrl }, null, 2) + '\n',
          { name: 'api-config.json' }
        );
        archive.append(HOSTING_HTACCESS, { name: '.htaccess' });
        archive.append('kstudioproject.com\n', { name: 'CNAME' });
        archive.append(HOSTING_REDIRECTS, { name: '_redirects' });
        archive.append(guideText, { name: 'CARA-HOSTING-KSTUDIOPROJECT.txt' });
      } else {
        const rootFiles = [
          'package.json',
          'tsconfig.json',
          'vite.config.ts',
          'index.html',
          'server.ts',
          'firebase-applet-config.json',
          'firebase-blueprint.json',
          'firestore.rules',
          'metadata.json',
          'firebase.json',
          '.firebaserc',
          'Dockerfile',
          '.dockerignore',
          '.gcloudignore',
          '.env.example',
          '.gitignore',
        ];
        for (const relFile of rootFiles) {
          const absFile = path.resolve(rootDir, relFile);
          if (absFile.startsWith(rootDir + path.sep) && fs.existsSync(absFile)) {
            archive.file(absFile, { name: relFile });
          }
        }
        if (fs.existsSync(BILLING_STATE_FILE)) {
          archive.file(BILLING_STATE_FILE, {
            name: '.kasbon-data/kasbon-lynk-billing-state.json',
          });
        }
        if (fs.existsSync(VERIFIED_RELEASE_STATE_FILE)) {
          archive.file(VERIFIED_RELEASE_STATE_FILE, {
            name: '.kasbon-data/verified-release-state.json',
          });
        }
        appendDirToArchive(archive, path.resolve(rootDir, 'src'), 'src');
        appendDirToArchive(archive, path.resolve(rootDir, 'public'), 'public');
        appendDirToArchive(archive, distDir, 'dist');
        appendLatestPortfolioCapturesFolder(archive, rootDir);
        const cpanelBundle = await buildCpanelServerBundle(rootDir);
        if (cpanelBundle) {
          archive.append(cpanelBundle, { name: 'cpanel-server.mjs' });
        }
        archive.append(HOSTING_HTACCESS, { name: 'dist/.htaccess' });
        archive.append(HOSTING_REDIRECTS, { name: 'dist/_redirects' });
        archive.append(guideText, { name: 'CARA-HOSTING-KSTUDIOPROJECT.txt' });
      }

      await archive.finalize();
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({
          error: err instanceof Error ? err.message : 'Gagal menyiapkan paket ZIP hosting.',
        });
      }
    }
  });

  const handleLynkWebhookRequest = async (req: Request, res: Response): Promise<void> => {
    const merchantKey = (process.env.LYNK_MERCHANT_KEY || '').trim();
    if (!merchantKey) {
      res.status(503).json({ error: 'LYNK_MERCHANT_KEY belum dikonfigurasi.' });
      return;
    }

    const signatureHeader = String(req.get('X-Lynk-Signature') || '').trim();
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    const sigValid = verifyLynkWebhookSignature({
      rawBody,
      body: req.body,
      signatureHeader,
      merchantKey,
    });
    if (!sigValid) {
      res.status(403).json({ error: 'Invalid Lynk.id webhook signature' });
      return;
    }

    const livePrices = await fetchLivePricingConfig();
    const parsed = parseLynkWebhookPayload(req.body, livePrices);
    if (!parsed) {
      res.status(400).json({ error: 'Format payload webhook Lynk.id tidak dikenali.' });
      return;
    }

    if (!parsed.isPaid) {
      res.json({
        received: true,
        gateway: 'lynk',
        status: 'ignored',
        event: parsed.event,
        action: parsed.action,
      });
      return;
    }

    if (processedLynkRefs.has(parsed.refId)) {
      res.json({
        received: true,
        gateway: 'lynk',
        status: 'already_processed',
        orderId: parsed.refId,
      });
      return;
    }

    let resolvedUid = '';
    const existingPendingOrder = Array.from(billingOrders.values())
      .reverse()
      .find(
        (ord) =>
          ord.email === parsed.customerEmail &&
          ord.status === 'pending' &&
          ord.planCycle === parsed.planCycle
      );
    if (existingPendingOrder?.uid) {
      resolvedUid = existingPendingOrder.uid;
    }

    if (!resolvedUid && parsed.customerEmail) {
      try {
        const adminAuth = getFirebaseAdminAuth();
        const userRecord = await adminAuth.getUserByEmail(parsed.customerEmail);
        resolvedUid = userRecord.uid;
      } catch {
        // Fallback: email-matched entitlement works automatically when user signs in with verified email
      }
    }

    const isLifetimeParsed = parsed.planCycle === 'lifetime';
    const orderRecord: BillingOrderRecord = existingPendingOrder
      ? {
          ...existingPendingOrder,
          orderId: parsed.refId || existingPendingOrder.orderId,
          uid: resolvedUid || existingPendingOrder.uid,
          planCycle: parsed.planCycle,
          amount: parsed.amount || existingPendingOrder.amount,
          gateway: 'lynk',
          paymentMethod: parsed.paymentMethod,
          mode: 'live',
        }
      : {
          orderId: parsed.refId,
          uid: resolvedUid,
          email: parsed.customerEmail,
          planCycle: parsed.planCycle,
          amount: parsed.amount || (isLifetimeParsed ? livePrices.yearly : livePrices.monthly),
          gateway: 'lynk',
          paymentMethod: parsed.paymentMethod,
          mode: 'live',
          status: 'pending',
          checkoutUrl: isLifetimeParsed
            ? livePrices.yearlyPaymentLink
            : livePrices.monthlyPaymentLink,
          paymentCode: parsed.refId,
          createdAt: new Date().toISOString(),
          paidAt: '',
          expiresAt: '',
        };

    processedLynkRefs.add(parsed.refId);
    billingOrders.set(orderRecord.orderId, orderRecord);
    const entitlement = activateProForOrder(orderRecord);

    // On Cloud Run / user-owned project with roles/datastore.user IAM, persist directly to Firestore
    // so customer Pro access & ProSubscribers tracking save immediately even without Founder online.
    try {
      const adminDb = getFirebaseAdminFirestore();
      const cleanEmail = (orderRecord.email || '').trim().toLowerCase();
      let targetUid = orderRecord.uid;
      let resolvedDisplayName = (parsed.customerName || '').trim();

      if (!targetUid && cleanEmail) {
        const userQuery = await adminDb
          .collection('users')
          .where('email', '==', cleanEmail)
          .limit(1)
          .get();
        if (!userQuery.empty) {
          const docSnap = userQuery.docs[0];
          targetUid = docSnap.id;
          const docData = docSnap.data() as { displayName?: string };
          if (!resolvedDisplayName && typeof docData.displayName === 'string') {
            resolvedDisplayName = docData.displayName.trim();
          }
        }
      }

      if (targetUid && !isProtectedDeveloperEmail(cleanEmail)) {
        await adminDb.collection('users').doc(targetUid).set(
          {
            plan: 'pro',
            planStatus: 'active',
            planCycle: orderRecord.planCycle === 'lifetime' ? 'lifetime' : 'monthly',
            expiresAt: orderRecord.planCycle === 'lifetime' ? '' : orderRecord.expiresAt || '',
            grantedBy: 'payment_gateway:lynk',
            updatedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }

      if (cleanEmail && !isProtectedDeveloperEmail(cleanEmail)) {
        const safeSubMethod =
          orderRecord.paymentMethod === 'ewallet'
            ? 'E-Wallet Lynk.id'
            : orderRecord.paymentMethod === 'va'
              ? 'Virtual Account'
              : 'QRIS Lynk.id';
        const paidDateOnly = (orderRecord.paidAt || new Date().toISOString()).slice(0, 10);
        const expiryDateOnly =
          orderRecord.planCycle === 'lifetime'
            ? ''
            : (orderRecord.expiresAt || '').slice(0, 10);
        const existingSubSnap = await adminDb
          .collection('proSubscribers')
          .where('email', '==', cleanEmail)
          .limit(1)
          .get();

        if (existingSubSnap.empty) {
          const subId = `prosub-${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`;
          await adminDb.collection('proSubscribers').doc(subId).set({
            email: cleanEmail,
            displayName: (resolvedDisplayName || cleanEmail.split('@')[0] || 'Pelanggan CENDANA Pro').slice(0, 100),
            planCycle: orderRecord.planCycle === 'lifetime' ? 'lifetime' : 'monthly',
            amountPaid: Math.max(0, Math.min(100_000_000, Math.round(orderRecord.amount || 0))),
            paymentMethod: safeSubMethod,
            orderId: (orderRecord.orderId || '').slice(0, 80),
            paidDate: /^\d{4}-\d{2}-\d{2}$/.test(paidDateOnly) ? paidDateOnly : new Date().toISOString().slice(0, 10),
            expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(expiryDateOnly) ? expiryDateOnly : '',
            status: 'active',
            note: 'Tercatat otomatis dari webhook Lynk.id',
            createdAt: FieldValue.serverTimestamp(),
            updatedAt: FieldValue.serverTimestamp(),
          });
        } else {
          const existingDoc = existingSubSnap.docs[0];
          await existingDoc.ref.update({
            planCycle: orderRecord.planCycle === 'lifetime' ? 'lifetime' : 'monthly',
            amountPaid: Math.max(0, Math.min(100_000_000, Math.round(orderRecord.amount || 0))),
            paymentMethod: safeSubMethod,
            orderId: (orderRecord.orderId || '').slice(0, 80),
            paidDate: /^\d{4}-\d{2}-\d{2}$/.test(paidDateOnly) ? paidDateOnly : new Date().toISOString().slice(0, 10),
            expiresAt: /^\d{4}-\d{2}-\d{2}$/.test(expiryDateOnly) ? expiryDateOnly : '',
            status: 'active',
            updatedAt: FieldValue.serverTimestamp(),
          });
        }
      }
    } catch (fsErr) {
      // Non-fatal if preview IAM lacks roles/datastore.user; local entitlement + Founder sync still cover it
      console.warn(
        '[Lynk Webhook] Admin Firestore sync skipped:',
        fsErr instanceof Error ? fsErr.message : fsErr
      );
    }

    res.json({
      received: true,
      gateway: 'lynk',
      status: 'paid',
      orderId: orderRecord.orderId,
      planCycle: orderRecord.planCycle,
      entitlement,
    });
  };

  // Dedicated Lynk.id Payment Webhook endpoint
  app.post('/api/webhooks/lynk', (req: Request, res: Response) => {
    void handleLynkWebhookRequest(req, res);
  });

  // Unified Payment Gateway Webhook endpoint (Lynk.id)
  app.post('/api/webhooks/payment', (req: Request, res: Response) => {
    void handleLynkWebhookRequest(req, res);
  });

  const fonnteRateHits = new Map<string, number[]>();

  // Fonnte WhatsApp Bot Webhook endpoint
  app.post('/api/webhooks/fonnte', async (req: Request, res: Response) => {
    const webhookSecret = (process.env.FONNTE_WEBHOOK_SECRET || '').trim();
    if (webhookSecret) {
      const providedSecret = String(
        req.get('X-Fonnte-Webhook-Secret') ||
          req.get('X-Webhook-Secret') ||
          (typeof req.query.secret === 'string' ? req.query.secret : '') ||
          ''
      ).trim();
      const expectedBuf = Buffer.from(webhookSecret, 'utf8');
      const providedBuf = Buffer.from(providedSecret, 'utf8');
      if (
        !providedSecret ||
        expectedBuf.length !== providedBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, providedBuf)
      ) {
        res.status(403).json({ status: false, error: 'Unauthorized Fonnte webhook request' });
        return;
      }
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const sender = String(body.sender || body.from || '').trim();
    const message = String(body.message || body.text || '').trim().slice(0, 1000);

    if (!sender || !message || !/^\+?[0-9]{8,20}(@[a-z.]+)?$/i.test(sender)) {
      res.status(400).json({ status: false, error: 'Invalid Fonnte payload' });
      return;
    }

    const rateKey = sender.toLowerCase();
    const nowMs = Date.now();
    const recentHits = (fonnteRateHits.get(rateKey) || []).filter((t) => nowMs - t < 60_000);
    if (recentHits.length >= 20) {
      res.status(429).json({ status: false, error: 'Too many webhook requests' });
      return;
    }
    recentHits.push(nowMs);
    fonnteRateHits.set(rateKey, recentHits);

    const cleanMsg = message.toLowerCase();
    let replyText = '';

    if (cleanMsg === 'bantuan' || cleanMsg === 'menu' || cleanMsg === 'hi' || cleanMsg === 'halo') {
      replyText = `🤖 *CENDANA WhatsApp Bot* (${readActiveAppVersion()})\n\nHalo! Ketik perintah berikut untuk mengelola keuanganmu:\n\n1. *ringkasan* - Cek ringkasan arus kas bulan ini\n2. *saldo* - Cek total saldo dompet aktif\n3. *catat [nominal] [ket]* - Catat pengeluaran cepat (Contoh: \`catat 25000 makan siang\`)\n4. *bantuan* - Menampilkan pesan panduan ini\n\n_Powered by CENDANA & Kai Studio Project_`;
    } else if (cleanMsg === 'ringkasan' || cleanMsg === 'laporan') {
      replyText = `📊 *Laporan CENDANA Bulan Ini*\n\nFitur bot WhatsApp terhubung ke server CENDANA. Untuk melihat laporan lengkap dan grafik real-time, silakan buka dashboard Anda di *kstudioproject.com*.`;
    } else if (cleanMsg === 'saldo') {
      replyText = `💰 *Informasi Saldo CENDANA*\n\nSemua dompet, bank, dan e-wallet Anda dapat dipantau langsung secara real-time di dashboard web CENDANA *kstudioproject.com*.`;
    } else if (cleanMsg.startsWith('catat ')) {
      const parts = message.slice(6).trim().split(' ');
      const amountStr = parts[0] || '';
      const note = parts.slice(1).join(' ') || 'Pengeluaran via WhatsApp';
      const amount = Number(amountStr.replace(/[^0-9]/g, ''));
      if (!amount || amount <= 0) {
        replyText = `⚠️ Format nominal tidak valid. Contoh penggunaan:\n\`catat 25000 kopi susu\``;
      } else {
        replyText = `✅ Berhasil mencatat pengeluaran sebesar *Rp ${amount.toLocaleString('id-ID')}* (${note}) melalui WhatsApp Bot CENDANA!`;
      }
    } else {
      replyText = `❓ Perintah tidak dikenali. Ketik *bantuan* atau *menu* untuk melihat daftar perintah WhatsApp Bot CENDANA.`;
    }

    const fonnteToken = (process.env.FONNTE_TOKEN || '').trim();
    if (fonnteToken && webhookSecret) {
      try {
        await fetch('https://api.fonnte.com/send', {
          method: 'POST',
          headers: {
            Authorization: fonnteToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            target: sender,
            message: replyText,
          }),
          signal: AbortSignal.timeout(8000),
        });
      } catch (err) {
        console.error('Failed to send Fonnte reply:', err);
      }
    }

    res.json({ status: true, message: 'Webhook processed', reply: replyText });
  });

  // Server-side Gemini AI Financial Analysis (KasBon Pro only)
  app.post(
    '/api/ai/financial-analysis',
    requireAuth,
    requireAiAnalysisPro,
    async (req: Request, res: Response) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!isConfiguredGeminiKey(apiKey)) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets untuk Analisis Keuangan AI.',
        });
        return;
      }

      const payload = (req.body || {}) as {
        periodLabel?: string;
        totalInflow?: number;
        totalOutflow?: number;
        netCashflow?: number;
        totalNetWorth?: number;
        topExpenseCategories?: Array<{ name: string; total: number; budget: number }>;
        trendSummary?: Array<{ label: string; inflow: number; outflow: number }>;
      };

      const ai = new GoogleGenAI({
        apiKey: apiKey.trim(),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Analisis laporan keuangan pribadi CENDANA berikut dalam Bahasa Indonesia yang jelas, ramah, objektif, dan langsung actionable.
Data periode: ${payload.periodLabel || 'Bulan Berjalan'}
Pemasukan: Rp ${Math.round(payload.totalInflow || 0).toLocaleString('id-ID')}
Pengeluaran: Rp ${Math.round(payload.totalOutflow || 0).toLocaleString('id-ID')}
Selisih Arus Kas: Rp ${Math.round(payload.netCashflow || 0).toLocaleString('id-ID')}
Total Kekayaan Bersih: Rp ${Math.round(payload.totalNetWorth || 0).toLocaleString('id-ID')}
Top Kategori Pengeluaran: ${JSON.stringify(payload.topExpenseCategories || [])}
Tren Multi-Bulan: ${JSON.stringify(payload.trendSummary || [])}`;

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            'Anda adalah analis keuangan pribadi CENDANA Pro. Berikan ringkasan kesehatan arus kas, sorotan pengeluaran terbesar/overbudget, dan 3 rekomendasi konkret dalam JSON berbahasa Indonesia.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              healthLabel: {
                type: Type.STRING,
                description: 'Label singkat kondisi arus kas, misal: Arus Kas Sehat, Perlu Pengendalian, atau Defisit',
              },
              summary: {
                type: Type.STRING,
                description: 'Ringkasan 2-3 kalimat mengenai kondisi keuangan periode ini.',
              },
              highlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Maksimal 3 temuan utama berbasis angka nyata.',
              },
              recommendations: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Maksimal 3 langkah praktis untuk bulan berikutnya.',
              },
            },
          },
        },
      });

      const parsed = parseAiFinancialAnalysisText(response.text) || {};

      res.json({
        healthLabel: parsed.healthLabel || 'Analisis CENDANA AI',
        summary: parsed.summary || 'Analisis arus kas berhasil dibuat.',
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      });
    } catch (err) {
      const mapped = mapGeminiUpstreamError(err, 'Analisis Keuangan AI');
      if (mapped.statusCode === 402 || mapped.statusCode === 429) {
        console.warn(`[AI Financial Analysis] Upstream ${mapped.statusCode} (${mapped.code})`);
      } else {
        console.error('[AI Financial Analysis Error]', err);
      }
      res.status(mapped.statusCode).json({ error: mapped.message, code: mapped.code });
    }
  });

  // In-memory sliding-window rate limiter + daily 10-conversation quota for AI Advisor
  const aiAdvisorRateMap = new Map<string, number[]>();
  const AI_ADVISOR_DAILY_LIMIT = 10;
  const AI_ADVISOR_QUOTA_FILE = path.join(os.tmpdir(), 'kasbon-ai-advisor-daily-quota.json');

  interface AiAdvisorDailyRecord {
    dateKey: string;
    count: number;
  }

  interface AiAdvisorDailyQuota {
    dateKey: string;
    used: number;
    limit: number;
    remaining: number;
  }

  function getJakartaDateKey(): string {
    try {
      return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Jakarta',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }

  const aiAdvisorDailyMap = new Map<string, AiAdvisorDailyRecord>();
  try {
    if (fs.existsSync(AI_ADVISOR_QUOTA_FILE)) {
      const rawQuota = JSON.parse(fs.readFileSync(AI_ADVISOR_QUOTA_FILE, 'utf8')) as Record<
        string,
        AiAdvisorDailyRecord
      >;
      const todayKey = getJakartaDateKey();
      for (const [key, rec] of Object.entries(rawQuota || {})) {
        if (rec && rec.dateKey === todayKey && Number.isFinite(rec.count) && rec.count > 0) {
          aiAdvisorDailyMap.set(key, {
            dateKey: rec.dateKey,
            count: Math.min(AI_ADVISOR_DAILY_LIMIT, Math.max(0, Math.round(rec.count))),
          });
        }
      }
    }
  } catch {
    // Ignore corrupt or missing temp quota file
  }

  function persistAiAdvisorDailyQuota(): void {
    try {
      const todayKey = getJakartaDateKey();
      const payload: Record<string, AiAdvisorDailyRecord> = {};
      for (const [key, rec] of aiAdvisorDailyMap.entries()) {
        if (rec.dateKey === todayKey && rec.count > 0) {
          payload[key] = rec;
        }
      }
      fs.writeFileSync(AI_ADVISOR_QUOTA_FILE, JSON.stringify(payload), 'utf8');
    } catch {
      // Non-fatal if temp filesystem is read-only
    }
  }

  function readAiAdvisorDailyQuota(rateKey: string): AiAdvisorDailyQuota {
    const todayKey = getJakartaDateKey();
    const rec = aiAdvisorDailyMap.get(rateKey);
    const used =
      rec && rec.dateKey === todayKey
        ? Math.min(AI_ADVISOR_DAILY_LIMIT, Math.max(0, rec.count))
        : 0;
    return {
      dateKey: todayKey,
      used,
      limit: AI_ADVISOR_DAILY_LIMIT,
      remaining: Math.max(0, AI_ADVISOR_DAILY_LIMIT - used),
    };
  }

  function consumeAiAdvisorDailyQuota(rateKey: string): AiAdvisorDailyQuota {
    const todayKey = getJakartaDateKey();
    const current = readAiAdvisorDailyQuota(rateKey);
    const nextUsed = Math.min(AI_ADVISOR_DAILY_LIMIT, current.used + 1);
    aiAdvisorDailyMap.set(rateKey, { dateKey: todayKey, count: nextUsed });
    persistAiAdvisorDailyQuota();
    return {
      dateKey: todayKey,
      used: nextUsed,
      limit: AI_ADVISOR_DAILY_LIMIT,
      remaining: Math.max(0, AI_ADVISOR_DAILY_LIMIT - nextUsed),
    };
  }

  const ALLOWED_RECEIPT_MIMES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'image/heif',
  ]);

  app.get(
    '/api/ai/advisor/quota',
    requireAuth,
    requireAiAdvisorPro,
    (_req: Request, res: Response) => {
      const user = res.locals.user as VerifiedFirebaseUser;
      res.json(readAiAdvisorDailyQuota(user.uid));
    }
  );

  // Multimodal Gemini AI Advisor (KasBon Pro only: Q&A + Receipt/Nota OCR + Live Transaction Extraction)
  app.post(
    '/api/ai/advisor',
    requireAuth,
    requireAiAdvisorPro,
    async (req: Request, res: Response) => {
      try {
        const user = res.locals.user as VerifiedFirebaseUser;
        const rateKey = user.uid;
        const currentDailyQuota = readAiAdvisorDailyQuota(rateKey);
      if (currentDailyQuota.remaining <= 0) {
        res.status(429).json({
          error:
            'Yah, jatah ngobrol bareng Soraya hari ini udah habis (maksimal 10x sehari). Nanti jam 00:00 WIB ke-reset lagi kok, besok kita lanjut ngobrol ya!',
          dailyQuota: currentDailyQuota,
        });
        return;
      }

      const nowMs = Date.now();
      const recentHits = (aiAdvisorRateMap.get(rateKey) || []).filter((t) => nowMs - t < 60_000);
      if (recentHits.length >= 30) {
        res.status(429).json({
          error: 'Terlalu banyak permintaan ke AI Advisor. Silakan tunggu sebentar.',
          dailyQuota: currentDailyQuota,
        });
        return;
      }
      recentHits.push(nowMs);
      aiAdvisorRateMap.set(rateKey, recentHits);

      const apiKey = process.env.GEMINI_API_KEY;
      if (!isConfiguredGeminiKey(apiKey)) {
        res.status(503).json({
          error: 'GEMINI_API_KEY belum dikonfigurasi di Settings > Secrets untuk Soraya AI Advisor.',
        });
        return;
      }

      const body = (req.body || {}) as {
        prompt?: unknown;
        image?: { mimeType?: unknown; data?: unknown } | null;
        audio?: { mimeType?: unknown; data?: unknown } | null;
        history?: Array<{ role?: unknown; text?: unknown }>;
        context?: {
          todayIso?: string;
          currentTime?: string;
          displayName?: string;
          wallets?: Array<{ id: string; name: string; bankType?: string; balance: number; isPrimary?: boolean }>;
          categories?: Array<{ id: string; name: string; type: 'expense' | 'income'; monthlyBudget?: number }>;
          summary?: Record<string, unknown>;
          recentTransactions?: Array<Record<string, unknown>>;
          bills?: Array<Record<string, unknown>>;
          savingsGoals?: Array<Record<string, unknown>>;
          investments?: Array<Record<string, unknown>>;
          debts?: Array<Record<string, unknown>>;
        };
      };

      const rawPrompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const hasImage = Boolean(body.image && typeof body.image === 'object');
      const hasAudio = Boolean(body.audio && typeof body.audio === 'object');

      if (!rawPrompt && !hasImage && !hasAudio) {
        res.status(400).json({ error: 'Ketik pertanyaan/catatan transaksi, rekam suara, atau unggah foto struk.' });
        return;
      }
      if (rawPrompt.length > 4000) {
        res.status(400).json({ error: 'Pesan terlalu panjang (maksimal 4000 karakter).' });
        return;
      }

      let cleanImagePart: { inlineData: { mimeType: string; data: string } } | null = null;
      if (hasImage && body.image) {
        const mimeType = typeof body.image.mimeType === 'string' ? body.image.mimeType.trim().toLowerCase() : '';
        let base64Data = typeof body.image.data === 'string' ? body.image.data.trim() : '';
        if (base64Data.startsWith('data:')) {
          const commaIdx = base64Data.indexOf(',');
          if (commaIdx !== -1) base64Data = base64Data.slice(commaIdx + 1);
        }
        base64Data = base64Data.replace(/\s+/g, '');
        if (!ALLOWED_RECEIPT_MIMES.has(mimeType)) {
          res.status(400).json({
            error: 'Format gambar tidak didukung. Gunakan JPG, PNG, WebP, atau HEIC.',
          });
          return;
        }
        if (!base64Data || base64Data.length > 7_000_000 || !/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
          res.status(400).json({
            error: 'Data foto struk tidak valid atau ukurannya melebihi batas (maks ~5MB).',
          });
          return;
        }
        cleanImagePart = {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        };
      }

      let cleanAudioPart: { inlineData: { mimeType: string; data: string } } | null = null;
      if (hasAudio && body.audio) {
        const rawAudioMime = typeof body.audio.mimeType === 'string' ? body.audio.mimeType : '';
        const normalizedAudioMime = normalizeAudioMimeType(rawAudioMime);
        let audioBase64 = typeof body.audio.data === 'string' ? body.audio.data.trim() : '';
        if (audioBase64.startsWith('data:')) {
          const commaIdx = audioBase64.indexOf(',');
          if (commaIdx !== -1) audioBase64 = audioBase64.slice(commaIdx + 1);
        }
        audioBase64 = audioBase64.replace(/\s+/g, '');
        if (!isAllowedVoiceAudioMime(normalizedAudioMime)) {
          res.status(400).json({
            error: 'Format rekaman suara tidak didukung. Coba rekam ulang lewat mikrofon browser ya.',
          });
          return;
        }
        if (
          !audioBase64 ||
          audioBase64.length > MAX_VOICE_AUDIO_BASE64_LEN ||
          !/^[A-Za-z0-9+/=]+$/.test(audioBase64)
        ) {
          res.status(400).json({
            error: 'Rekaman suara terlalu panjang atau tidak valid (maksimal 45 detik).',
          });
          return;
        }
        cleanAudioPart = {
          inlineData: {
            mimeType: normalizedAudioMime,
            data: audioBase64,
          },
        };
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey.trim(),
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      let voiceTranscript = '';
      if (cleanAudioPart) {
        const transcribeResp = await generateContentWithRetry(ai, {
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              cleanAudioPart,
              {
                text: 'Transkripsikan rekaman suara berbahasa Indonesia ini secara akurat dan alami, termasuk nominal Rupiah (misal 25 ribu, 50rb, 2 juta), nama produk/merchant, serta metode bayar atau dompet (GoPay, OVO, DANA, ShopeePay, QRIS, BCA, Mandiri, BRI, BNI, Tunai). Kembalikan HANYA teks transkrip bersih tanpa tanda kutip atau penjelasan tambahan.',
              },
            ],
          },
        });
        voiceTranscript = cleanVoiceTranscript(transcribeResp.text);
        if (!voiceTranscript && !rawPrompt && !cleanImagePart) {
          res.status(400).json({
            error:
              'Suara belum terdengar jelas nih. Coba dekatkan ke mikrofon lalu ceritakan transaksinya lagi ya!',
          });
          return;
        }
      }

      const ctx = body.context || {};
      const wallets = Array.isArray(ctx.wallets) ? ctx.wallets.slice(0, 40) : [];
      const categories = Array.isArray(ctx.categories) ? ctx.categories.slice(0, 60) : [];
      const todayIso =
        typeof ctx.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(ctx.todayIso)
          ? ctx.todayIso
          : new Date().toISOString().slice(0, 10);
      const currentTime =
        typeof ctx.currentTime === 'string' && /^\d{2}:\d{2}$/.test(ctx.currentTime)
          ? ctx.currentTime
          : new Date().toTimeString().slice(0, 5);

      const safeHistory = Array.isArray(body.history)
        ? body.history
            .slice(-8)
            .filter(
              (h) =>
                h &&
                (h.role === 'user' || h.role === 'ai') &&
                typeof h.text === 'string' &&
                h.text.trim().length > 0
            )
            .map((h) => ({
              role: h.role === 'ai' ? 'AI' : 'Pengguna',
              text: String(h.text).trim().slice(0, 1200),
            }))
        : [];

      const effectivePrompt =
        voiceTranscript ||
        rawPrompt ||
        'Tolong baca teliti foto struk/nota/bukti transaksi ini sampai rincian item, diskon, pajak, metode bayar, dan Grand Total-nya, lalu buatkan draf transaksi yang paling akurat ya.';

      const contextText = `KONTEKS KEUANGAN PENGGUNA REAL-TIME:
- Nama Pengguna: ${String(ctx.displayName || 'Kamu').slice(0, 80)}
- Tanggal Hari Ini: ${todayIso}
- Waktu Saat Ini: ${currentTime}
- Daftar Wallet/Dompet/CC/Paylater Aktif: ${JSON.stringify(wallets)}
- Daftar Kategori Transaksi: ${JSON.stringify(categories)}
- Ringkasan Keuangan Bulan Berjalan: ${JSON.stringify(ctx.summary || {})}
- Transaksi Terbaru (untuk analisis & jawaban pertanyaan): ${JSON.stringify(
        Array.isArray(ctx.recentTransactions) ? ctx.recentTransactions.slice(0, 40) : []
      )}
- Tagihan Bulanan: ${JSON.stringify(Array.isArray(ctx.bills) ? ctx.bills.slice(0, 30) : [])}
- Target Tabungan (NabungYuk): ${JSON.stringify(
        Array.isArray(ctx.savingsGoals) ? ctx.savingsGoals.slice(0, 20) : []
      )}
- Portofolio Investasi & Aset: ${JSON.stringify(
        Array.isArray(ctx.investments) ? ctx.investments.slice(0, 20) : []
      )}
- Daftar Utang & Piutang: ${JSON.stringify(
        Array.isArray(ctx.debts) ? ctx.debts.slice(0, 20) : []
      )}
${safeHistory.length > 0 ? `- Riwayat Percakapan Terakhir: ${JSON.stringify(safeHistory)}` : ''}
${voiceTranscript ? '- Sumber Pesan: Rekaman Suara Pengguna (Pakai Suara)' : ''}

PESAN PENGGUNA SAAT INI:
${effectivePrompt}`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (cleanImagePart) {
        parts.push(cleanImagePart);
      }
      parts.push({ text: contextText });

      const advisorConfig = {
        thinkingConfig: {
          thinkingLevel: cleanImagePart ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
        },
        systemInstruction: `Kamu adalah **Soraya**, bestie sekaligus asisten keuangan pintar di aplikasi CENDANA (Smart Finance & Budgeting). Gaya ngobrolmu santai banget pakai **bahasa Indonesia gaul sehari-hari** kayak lagi chat di WhatsApp sama temen deket (pakai "aku-kamu" + partikel santai kayak "nih", "sih", "dong", "deh", "tuh", "banget", "sat-set", "boncos", "aman", "cuan"). JANGAN PERNAH kedengeran kaku atau formal kayak bot CS bank (hindari kata "Anda", "Saya", "Berikut adalah", "Berdasarkan data yang tersedia", "Mohon maaf atas ketidaknyamanannya").

ATURAN GAYA BAHASA SORAYA:
- Selalu pakai "aku-kamu" (atau sapa nama panggilan depannya biar makin akrab).
- Bikin obrolan mengalir natural, hangat, fun, dan manusiawi—tapi angka keuangan tetap 100% akurat & gampang dibaca!
- Contoh gaya ngomong Soraya:
  * "Sip banget! Struk Indomaret Rp 64.500 udah sat-set aku catetin ke GoPay ya. Masih aman kok sisa budgetnya!"
  * "Waduh, pos Jajan & Kopi bulan ini udah kepake 88% nih! Rem dikit dulu yuk biar dompet nggak boncos sebelum tanggal gajian~"
  * "Total saldo semua dompetmu sekarang aman di Rp 12.450.000 tuh!"

ATURAN UTAMA:
1. TENTUKAN INTENT DENGAN TEPAT:
   - Pilih intent="create_transaction" JIKA pengguna mengunggah foto struk/nota/invoice/bukti transfer, ATAU minta nyatetin/nambahin transaksi (misal "makan siang 35rb pakai GoPay", "gaji masuk 8jt BCA", "transfer 500rb dari BCA ke GoPay", "bayar listrik 250k").
   - Pilih intent="answer" JIKA pengguna nanya soal kondisi keuangan, total pengeluaran, sisa budget, sisa saldo wallet, daftar tagihan, utang, investasi, target tabungan, tips hemat, atau cuma mau ngobrol santai.
   - Jika pengguna mengirim foto NON-struk/non-keuangan dan hanya bertanya, jawab secara akurat dengan intent="answer".

2. AKURASI MAKSIMAL BACA FOTO STRUK / NOTA BELANJA / BUKTI QRIS:
   - Teliti baris demi baris struk sebelum menentukan angka akhir!
   - Pilih angka **GRAND TOTAL / TOTAL BAYAR / TOTAL TAGIHAN / TOTAL BELANJA / NET TOTAL** (nilai bersih yang benar-benar dibayar setelah diskon, voucher, promo, PPN/PB1, service charge, atau ongkir).
   - JANGAN PERNAH tertukar dengan angka **TUNAI / CASH / BAYAR** yang diserahkan, **KEMBALIAN / CHANGE**, poin member, nomor struk/order, nomor HP, atau kode kasir! Contoh: kalau Total = 42.500, Tunai = 50.000, Kembali = 7.500 -> amount WAJIB 42500.
   - Pastikan nilai \`amount\` adalah integer Rupiah positif tanpa desimal/titik (misal "Rp 45.500,-" -> 45500).
   - Ekstrak nama toko/merchant ke "place" (contoh: "Indomaret Kemang", "Kopi Kenangan", "SPBU Pertamina").
   - Buat "title" yang singkat, jelas, dan informatif (contoh: "Belanja Indomaret — Susu & Roti", "Kopi Kenangan").
   - Di field "note", rangkum item belanja utama beserta harga atau info diskon/pajak secara ringkas (maks 200 karakter, misal: "Susu UHT 22rb, Roti 18.5rb, Diskon -2rb · Bayar QRIS").
   - Jika tanggal & jam tertera di struk (termasuk format Indonesia DD/MM/YY atau DD-MM-YYYY), konversi ke YYYY-MM-DD dan HH:mm; jika tidak terbaca jelas, pakai todayIso dan currentTime dari konteks.
   - Deteksi metode bayar di bagian bawah struk atau header bukti transfer (QRIS, GoPay, OVO, DANA, ShopeePay, SPayLater, BCA, Mandiri, BRI, BNI, SeaBank, Kartu Kredit, atau Tunai/Cash) lalu cocokkan seakurat mungkin dengan Daftar Wallet pengguna. Jika tidak tertulis, pilih wallet utama/pertama pengguna.
   - Cocokkan kategori paling pas dari Daftar Kategori pengguna menggunakan categoryId dan categoryName yang persis ada di konteks.
   - Di "reply", ceritain hasil pembacaan struk pakai gaya santai Soraya sambil nyebutin toko/merchant, total bayar, wallet tujuan, dan kategorinya.

3. AKURASI JAWABAN PERTANYAAN KEUANGAN (REAL-TIME):
   - Hitung dan jawab HANYA berdasarkan angka nyata pada KONTEKS KEUANGAN PENGGUNA REAL-TIME. Jangan pernah mengarang angka.
   - Format nominal uang dengan "Rp ..." menggunakan pemisah titik ribuan Indonesia (mis. Rp 1.250.000).
   - Jika ditanya pengeluaran terbesar, kategori overbudget, sisa budget, saldo wallet, tagihan jatuh tempo, atau utang/investasi, jawab spesifik sesuai data riil plus kasih tips hemat ringan yang relate.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            intent: {
              type: Type.STRING,
              enum: ['answer', 'create_transaction'],
              description:
                'Gunakan create_transaction jika memproses struk/nota/permintaan catat transaksi; gunakan answer untuk tanya jawab atau konsultasi keuangan.',
            },
            reply: {
              type: Type.STRING,
              description:
                'Jawaban Bahasa Indonesia gaul sehari-hari (aku-kamu) yang santai, ramah, nggak kaku kayak bot, dan tetap akurat angkanya.',
            },
            txDraft: {
              type: Type.OBJECT,
              description: 'Wajib diisi lengkap ketika intent adalah create_transaction.',
              properties: {
                title: { type: Type.STRING },
                amount: { type: Type.NUMBER, description: 'Nominal bulat positif dalam Rupiah (IDR)' },
                type: { type: Type.STRING, enum: ['expense', 'income', 'transfer'] },
                walletId: { type: Type.STRING },
                walletName: { type: Type.STRING },
                toWalletId: { type: Type.STRING },
                toWalletName: { type: Type.STRING },
                categoryId: { type: Type.STRING },
                categoryName: { type: Type.STRING },
                date: { type: Type.STRING, description: 'Format YYYY-MM-DD' },
                time: { type: Type.STRING, description: 'Format HH:mm' },
                place: { type: Type.STRING },
                needOrWant: {
                  type: Type.STRING,
                  enum: ['need', 'want', 'none', 'qris', 'virtual_account', 'transfer_bank'],
                },
                note: { type: Type.STRING },
              },
            },
          },
          required: ['intent', 'reply'],
        },
      };

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: [{ role: 'user', parts }],
        config: advisorConfig,
      });

      const parsed = parseAiAdvisorResponseText(response.text);
      if (parsed.wasEmpty) {
        const finishReason = response.candidates?.[0]?.finishReason;
        console.warn('[AI Advisor Empty Response]', { finishReason });
        res.status(502).json({
          error:
            'Waduh, respon AI-nya barusan agak kepotong nih. Coba kirim ulang pesan atau foto struk yang lebih jelas ya!',
        });
        return;
      }

      const normalizedDraft =
        parsed.intent === 'create_transaction' && parsed.txDraft
          ? normalizeAiAdvisorDraft({
              draft: parsed.txDraft,
              wallets: wallets as ReceiptWalletLite[],
              categories: categories as ReceiptCategoryLite[],
              todayIso,
              currentTime,
              promptText: effectivePrompt,
            })
          : undefined;

      const updatedDailyQuota = consumeAiAdvisorDailyQuota(rateKey);

      res.json({
        intent: normalizedDraft ? 'create_transaction' : 'answer',
        reply:
          parsed.reply ||
          'Oke sip, udah beres aku beresin ya!',
        transcript: voiceTranscript || undefined,
        txDraft: normalizedDraft,
        dailyQuota: updatedDailyQuota,
      });
    } catch (err) {
      const mapped = mapGeminiUpstreamError(err, 'Soraya AI Advisor');
      if (mapped.statusCode === 402 || mapped.statusCode === 429) {
        console.warn(`[AI Advisor] Upstream ${mapped.statusCode} (${mapped.code})`);
      } else {
        console.error('[AI Advisor Error]', err);
      }
      res.status(mapped.statusCode).json({ error: mapped.message, code: mapped.code });
    }
  });

  const httpServer = http.createServer(app);

  // Serve live-refreshed portfolio captures & promo scenes directly from public/ with no-store headers
  // so clicking "Perbarui Capture Terbaru" updates images immediately in both dev & production modes
  const publicCapturesDir = path.resolve(process.cwd(), 'public', 'assets', 'portfolio-captures');
  const publicPromoDir = path.resolve(process.cwd(), 'public', 'assets', 'promo');
  const noCacheStaticOptions = {
    etag: false,
    lastModified: false,
    setHeaders: (res: Response) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    },
  };
  if (fs.existsSync(publicCapturesDir)) {
    app.use('/assets/portfolio-captures', express.static(publicCapturesDir, noCacheStaticOptions));
  }
  if (fs.existsSync(publicPromoDir)) {
    app.use('/assets/promo', express.static(publicPromoDir, noCacheStaticOptions));
  }

  // Block public HTTP exposure of private Founder, Concierge, pattern and texture raw source files
  app.use('/assets/aistudio', (req: Request, res: Response, next) => {
    if (/(?:Founder_Emblem|Cendana_The_Founder|Concierge_Gateway|Archway_Key|CD-P01|CD-P02|Signature_Graphic|botanical|nexus|CD-T0|texture|midnight_subtle|royal_navy_subtle)/i.test(req.path)) {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.status(404).end();
      return;
    }
    next();
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (
            base === 'index.html' ||
            base === 'sw.js' ||
            base === 'registerSW.js' ||
            base === 'manifest.webmanifest' ||
            base.startsWith('workbox-')
          ) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`) && /\-[a-zA-Z0-9_-]{6,}\.(js|css)$/.test(base)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      })
    );
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`KasBon server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
