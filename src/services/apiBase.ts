const STORAGE_OVERRIDE_KEY = 'kasbon_api_base_url_override';

export function normalizeBackendApiUrl(rawUrl: string | null | undefined): string {
  const trimmed = String(rawUrl ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    if (
      parsed.protocol === 'http:' &&
      parsed.hostname !== 'localhost' &&
      parsed.hostname !== '127.0.0.1'
    ) {
      return '';
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, '').replace(/\/api$/i, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return '';
  }
}

export function resolveApiUrl(endpointPath: string, baseUrl?: string): string {
  const cleanPath = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const normalizedBase = normalizeBackendApiUrl(baseUrl);
  if (!normalizedBase) {
    return cleanPath;
  }
  return `${normalizedBase}${cleanPath}`;
}

let cachedRuntimeApiBase: string | null = null;
let pendingConfigPromise: Promise<string> | null = null;

export function resetApiBaseCache(): void {
  cachedRuntimeApiBase = null;
  pendingConfigPromise = null;
}

export async function getApiBaseUrl(): Promise<string> {
  if (cachedRuntimeApiBase !== null) {
    return cachedRuntimeApiBase;
  }

  // 1. Optional build-time env var (VITE_API_BASE_URL)
  const envBase =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_API_BASE_URL === 'string'
      ? normalizeBackendApiUrl(import.meta.env.VITE_API_BASE_URL)
      : '';
  if (envBase) {
    cachedRuntimeApiBase = envBase;
    return cachedRuntimeApiBase;
  }

  // 2. Optional browser localStorage override (for quick developer testing)
  if (typeof window !== 'undefined') {
    try {
      const stored = normalizeBackendApiUrl(window.localStorage.getItem(STORAGE_OVERRIDE_KEY));
      if (stored) {
        cachedRuntimeApiBase = stored;
        return cachedRuntimeApiBase;
      }
    } catch {
      // ignore storage errors
    }
  }

  // 3. Runtime config file (/api-config.json) editable directly on static hosting (cPanel/Arenhost)
  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    cachedRuntimeApiBase = '';
    return '';
  }

  if (!pendingConfigPromise) {
    pendingConfigPromise = (async () => {
      try {
        const resp = await fetch('/api-config.json', { cache: 'no-store' });
        if (!resp.ok) {
          cachedRuntimeApiBase = '';
          return '';
        }
        const json = (await resp.json()) as { apiBaseUrl?: string };
        const clean = normalizeBackendApiUrl(json?.apiBaseUrl);
        cachedRuntimeApiBase = clean;
        return clean;
      } catch {
        cachedRuntimeApiBase = '';
        return '';
      } finally {
        pendingConfigPromise = null;
      }
    })();
  }

  return pendingConfigPromise;
}

export async function resolveRuntimeApiUrl(endpointPath: string): Promise<string> {
  const baseUrl = await getApiBaseUrl();
  return resolveApiUrl(endpointPath, baseUrl);
}

export function isStaticNoBackendHttpStatus(status: number): boolean {
  return status === 404 || status === 405 || status === 501;
}
