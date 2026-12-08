export interface StoredPinLockRecord {
  enabled: boolean;
  saltHex: string;
  hashHex: string;
  updatedAt: string;
}

const PIN_STORAGE_PREFIX = 'kasbon_pin_lock_v1:';
const PIN_SESSION_UNLOCK_PREFIX = 'kasbon_pin_unlocked_v1:';

export const PIN_LENGTH = 6;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_COOLDOWN_SECONDS = 30;

export function isValidSixDigitPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateSaltHex(): string {
  const bytes = new Uint8Array(16);
  window.crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function hashPinWithSalt(uid: string, saltHex: string, pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const payload = encoder.encode(`kasbon-pin-v1:${uid}:${saltHex}:${pin}`);
  const digest = await window.crypto.subtle.digest('SHA-256', payload);
  return bytesToHex(new Uint8Array(digest));
}

function constantTimeEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getPinStorageKey(uid: string): string {
  return `${PIN_STORAGE_PREFIX}${uid || 'guest'}`;
}

function getSessionUnlockKey(uid: string): string {
  return `${PIN_SESSION_UNLOCK_PREFIX}${uid || 'guest'}`;
}

export function readPinLockRecord(uid: string): StoredPinLockRecord | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(getPinStorageKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPinLockRecord>;
    if (
      parsed &&
      parsed.enabled === true &&
      typeof parsed.saltHex === 'string' &&
      parsed.saltHex.length >= 16 &&
      typeof parsed.hashHex === 'string' &&
      parsed.hashHex.length === 64
    ) {
      return {
        enabled: true,
        saltHex: parsed.saltHex,
        hashHex: parsed.hashHex,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function isPinEnabledForUser(uid: string): boolean {
  return Boolean(readPinLockRecord(uid)?.enabled);
}

export function isPinSessionUnlocked(uid: string): boolean {
  if (!uid) return true;
  try {
    return sessionStorage.getItem(getSessionUnlockKey(uid)) === '1';
  } catch {
    return false;
  }
}

export function markPinSessionUnlocked(uid: string): void {
  if (!uid) return;
  try {
    sessionStorage.setItem(getSessionUnlockKey(uid), '1');
  } catch {
    // ignore storage errors
  }
}

export function clearPinSessionUnlock(uid: string): void {
  if (!uid) return;
  try {
    sessionStorage.removeItem(getSessionUnlockKey(uid));
  } catch {
    // ignore storage errors
  }
}

export async function saveSixDigitPin(uid: string, pin: string): Promise<void> {
  if (!uid) {
    throw new Error('Akun tidak valid untuk menyimpan PIN.');
  }
  if (!isValidSixDigitPin(pin)) {
    throw new Error('PIN harus terdiri dari tepat 6 digit angka.');
  }
  const saltHex = generateSaltHex();
  const hashHex = await hashPinWithSalt(uid, saltHex, pin);
  const record: StoredPinLockRecord = {
    enabled: true,
    saltHex,
    hashHex,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(getPinStorageKey(uid), JSON.stringify(record));
  markPinSessionUnlocked(uid);
}

export async function verifySixDigitPin(uid: string, pin: string): Promise<boolean> {
  if (!uid || !isValidSixDigitPin(pin)) return false;
  const record = readPinLockRecord(uid);
  if (!record) return false;
  const candidateHash = await hashPinWithSalt(uid, record.saltHex, pin);
  return constantTimeEquals(candidateHash, record.hashHex);
}

export function removePinLock(uid: string): void {
  if (!uid) return;
  try {
    localStorage.removeItem(getPinStorageKey(uid));
    sessionStorage.removeItem(getSessionUnlockKey(uid));
  } catch {
    // ignore storage errors
  }
}
