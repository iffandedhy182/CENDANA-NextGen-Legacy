export interface AuthUserLike {
  uid?: string | null;
  email?: string | null;
  displayName?: string | null;
  emailVerified?: boolean | null;
  providerData?: ReadonlyArray<{
    providerId?: string | null;
    email?: string | null;
    displayName?: string | null;
  }>;
}

/**
 * Determines whether a signed-in Firebase user is verified to enter the app.
 * Email/Password accounts must verify their email link; Google Sign-In sets emailVerified=true.
 */
export function isAccountVerifiedForApp(user?: AuthUserLike | null): boolean {
  if (!user) return false;
  return Boolean(user.emailVerified);
}

function extractFirebaseErrorInfo(err: unknown): { code: string; combined: string } {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code ?? '').trim()
      : '';
  const message = err instanceof Error ? err.message : '';
  return {
    code,
    combined: `${code} ${message}`.toLowerCase(),
  };
}

export function mapGoogleAuthError(err: unknown, hostname?: string): string {
  const { code, combined } = extractFirebaseErrorInfo(err);
  const hostHint = hostname ? ` (${hostname})` : '';

  if (
    combined.includes('popup-closed-by-user') ||
    combined.includes('cancelled-popup-request')
  ) {
    return 'Login Google dibatalkan. Silakan coba lagi atau gunakan Mode Demo.';
  }
  if (combined.includes('popup-blocked')) {
    return 'Popup login Google diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
  }
  if (combined.includes('unauthorized-domain')) {
    return `Domain aplikasi${hostHint} belum terdaftar di Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (combined.includes('operation-not-allowed')) {
    return 'Login Google belum diaktifkan di Firebase Console (Authentication → Sign-in method → Google).';
  }
  if (combined.includes('account-exists-with-different-credential')) {
    return 'Email ini sudah terdaftar menggunakan metode login lain. Silakan masuk dengan metode sebelumnya.';
  }
  if (combined.includes('network-request-failed')) {
    return 'Koneksi internet terganggu saat menghubungi Google. Periksa jaringan lalu coba lagi.';
  }
  if (combined.includes('invalid-api-key') || combined.includes('api-key-not-valid')) {
    return 'Konfigurasi Firebase API key tidak valid. Periksa firebase-applet-config.json.';
  }
  const codeSuffix = code ? ` [${code}]` : '';
  return `Gagal masuk dengan Google${codeSuffix}. Pastikan domain terdaftar di Authorized domains Firebase dan popup diizinkan.`;
}

export function hasPasswordAuthProvider(user?: AuthUserLike | null): boolean {
  if (!user?.providerData || !Array.isArray(user.providerData)) return false;
  return user.providerData.some((p) => p?.providerId === 'password');
}

export function hasGoogleAuthProvider(user?: AuthUserLike | null): boolean {
  if (!user?.providerData || !Array.isArray(user.providerData)) return false;
  return user.providerData.some((p) => p?.providerId === 'google.com');
}

export function normalizeLoginUsernameKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface PasswordValidationResult {
  shouldUpdatePassword: boolean;
  error: string | null;
}

export function validatePasswordSetupInput(params: {
  newPassword: string;
  confirmPassword: string;
}): PasswordValidationResult {
  const { newPassword, confirmPassword } = params;
  const anyFilled = Boolean(newPassword || confirmPassword);
  if (!anyFilled) {
    return { shouldUpdatePassword: false, error: null };
  }

  if (newPassword.length < 6) {
    return {
      shouldUpdatePassword: false,
      error: 'Kata sandi baru minimal terdiri dari 6 karakter.',
    };
  }

  if (newPassword.length > 128) {
    return {
      shouldUpdatePassword: false,
      error: 'Kata sandi baru maksimal 128 karakter.',
    };
  }

  if (newPassword !== confirmPassword) {
    return {
      shouldUpdatePassword: false,
      error: 'Konfirmasi kata sandi baru tidak cocok.',
    };
  }

  return { shouldUpdatePassword: true, error: null };
}

export function mapPasswordUpdateError(err: unknown): string {
  const { code, combined } = extractFirebaseErrorInfo(err);
  if (combined.includes('weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter kombinasi huruf & angka.';
  }
  if (
    combined.includes('wrong-password') ||
    combined.includes('invalid-credential') ||
    combined.includes('invalid-login-credentials')
  ) {
    return 'Kata sandi saat ini tidak sesuai. Periksa kembali lalu coba lagi.';
  }
  if (combined.includes('requires-recent-login')) {
    return 'Demi keamanan, silakan keluar lalu masuk kembali sebelum mengganti kata sandi.';
  }
  if (combined.includes('user-mismatch')) {
    return 'Akun Google yang dipilih tidak cocok dengan akun yang sedang masuk. Pilih akun email yang sama.';
  }
  if (combined.includes('popup-blocked')) {
    return 'Popup verifikasi Google diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.';
  }
  if (combined.includes('operation-not-allowed')) {
    return 'Metode login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method → Email/Password).';
  }
  if (combined.includes('email-already-in-use') || combined.includes('credential-already-in-use')) {
    return 'Email akun ini sudah terhubung ke kredensial kata sandi lain.';
  }
  if (combined.includes('popup-closed-by-user') || combined.includes('cancelled-popup-request')) {
    return 'Verifikasi ulang Google dibatalkan. Kata sandi belum disimpan.';
  }
  if (combined.includes('network-request-failed')) {
    return 'Koneksi internet terganggu saat menyimpan kata sandi. Coba lagi beberapa saat.';
  }
  const codeSuffix = code ? ` [${code}]` : '';
  return `Gagal menyimpan kata sandi${codeSuffix}. Silakan coba lagi.`;
}

export function isPermissionDeniedError(err: unknown): boolean {
  const { combined } = extractFirebaseErrorInfo(err);
  return (
    combined.includes('permission-denied') ||
    combined.includes('missing or insufficient permissions')
  );
}

export function mapProfileSaveError(err: unknown): string {
  const rawMessage = err instanceof Error ? err.message.trim() : '';
  if (isPermissionDeniedError(err)) {
    return 'Sesi akun sedang diperbarui. Silakan klik Simpan sekali lagi, atau keluar lalu masuk kembali.';
  }
  const { combined } = extractFirebaseErrorInfo(err);
  if (
    combined.includes('unavailable') ||
    combined.includes('network-request-failed') ||
    combined.includes('client is offline')
  ) {
    return 'Koneksi ke server terganggu. Periksa jaringan internet Anda lalu coba lagi.';
  }
  // Never expose raw JSON diagnostic payloads from handleFirestoreError in form alerts
  if (rawMessage.startsWith('{') && rawMessage.endsWith('}')) {
    return 'Gagal menyinkronkan perubahan profil ke cloud. Silakan coba lagi.';
  }
  return rawMessage || 'Gagal memperbarui profil akun. Silakan coba lagi.';
}

export const DEVICE_USERNAME_HINTS_KEY = 'kasbon_device_username_hints_v1';

export const FIXED_FOUNDER_USERNAME_EMAIL_MAP: Record<string, string> = {
  founder: 'kstudioproject182@gmail.com',
  developer: 'kstudioproject182@gmail.com',
};

export function isFounderLoginIdentifier(identifier: string): boolean {
  const key = normalizeLoginUsernameKey(identifier);
  const compactKey = key.replace(/\s+/g, '');
  if (key in FIXED_FOUNDER_USERNAME_EMAIL_MAP || compactKey in FIXED_FOUNDER_USERNAME_EMAIL_MAP) {
    return true;
  }
  return key === 'kstudioproject182@gmail.com';
}

export function resolveLoginIdentifierToEmail(
  identifier: string,
  knownUsernameMap: Record<string, string>
): { email: string | null; error: string | null } {
  const trimmed = identifier.trim();
  if (!trimmed) {
    return { email: null, error: 'Masukkan email atau username akun Anda.' };
  }

  if (trimmed.includes('@')) {
    const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!looksLikeEmail) {
      return { email: null, error: 'Format alamat email tidak valid.' };
    }
    return { email: trimmed.toLowerCase(), error: null };
  }

  const key = normalizeLoginUsernameKey(trimmed);
  const compactKey = key.replace(/\s+/g, '');
  const fixedFounderEmail =
    FIXED_FOUNDER_USERNAME_EMAIL_MAP[key] || FIXED_FOUNDER_USERNAME_EMAIL_MAP[compactKey];
  if (fixedFounderEmail) {
    return { email: fixedFounderEmail, error: null };
  }

  const matchedEmail = knownUsernameMap[key] || knownUsernameMap[compactKey];
  if (matchedEmail && matchedEmail.includes('@')) {
    return { email: matchedEmail.trim().toLowerCase(), error: null };
  }

  return {
    email: null,
    error:
      'Username belum tersimpan di perangkat ini. Masukkan alamat email akun Anda (contoh: nama@email.com) beserta kata sandi.',
  };
}

export function readDeviceUsernameHints(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DEVICE_USERNAME_HINTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v === 'string' && v.includes('@') && k.length > 0 && k.length <= 120) {
        out[k] = v.trim().toLowerCase();
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function saveDeviceUsernameHint(displayName: string, email: string): void {
  if (typeof window === 'undefined') return;
  const cleanEmail = email.trim().toLowerCase();
  const key = normalizeLoginUsernameKey(displayName);
  if (!cleanEmail.includes('@') || !key) return;
  try {
    const existing = readDeviceUsernameHints();
    // Remove stale aliases previously pointing to this same email so renamed usernames stay clean
    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(existing)) {
      if (v !== cleanEmail) {
        next[k] = v;
      }
    }
    next[key] = cleanEmail;
    const compactKey = key.replace(/\s+/g, '');
    if (compactKey) {
      next[compactKey] = cleanEmail;
    }
    window.localStorage.setItem(DEVICE_USERNAME_HINTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

