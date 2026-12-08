import { auth } from './firebase';
import { resolveRuntimeApiUrl } from './apiBase';

export interface PortfolioCapturesManifestInfo {
  capturedAt: string;
  revision: string;
  count: number;
}

export interface HostingPackageInfoResponse {
  version: string;
  suggestedDomain: string;
  suggestedBackendUrl?: string;
  firebaseProjectId: string;
  distReady: boolean;
  distFileCount: number;
  distSizeBytes: number;
  capturesManifest?: PortfolioCapturesManifestInfo;
}

export interface VerifiedReleaseSyncPayload {
  version: string;
  date?: string;
  type?: string;
  summary: string;
  highlights: string[];
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan masuk dengan akun developer terlebih dahulu.');
  }
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchHostingPackageInfo(): Promise<HostingPackageInfoResponse> {
  const headers = await getAuthHeaders();
  const url = await resolveRuntimeApiUrl('/api/developer/hosting-package/info');
  const resp = await fetch(url, { headers, cache: 'no-store' });
  const data = (await resp.json()) as HostingPackageInfoResponse & { error?: string };
  if (!resp.ok) {
    throw new Error(data.error || 'Gagal memeriksa status paket hosting.');
  }
  return data;
}

export async function refreshPortfolioCapturesOnServer(): Promise<{
  ok: boolean;
  refreshed: boolean;
  manifest: PortfolioCapturesManifestInfo;
}> {
  const headers = await getAuthHeaders();
  const url = await resolveRuntimeApiUrl('/api/developer/captures/refresh');
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    cache: 'no-store',
  });
  const data = (await resp.json()) as {
    ok?: boolean;
    refreshed?: boolean;
    manifest?: PortfolioCapturesManifestInfo;
    error?: string;
  };
  if (!resp.ok || !data.manifest) {
    throw new Error(data.error || 'Gagal memperbarui 15 foto capture aplikasi.');
  }
  return {
    ok: Boolean(data.ok),
    refreshed: Boolean(data.refreshed),
    manifest: data.manifest,
  };
}

export interface BackendHealthStatus {
  ok: boolean;
  service?: string;
  version?: string;
  projectId?: string;
  geminiConfigured?: boolean;
  lynkConfigured?: boolean;
}

export async function testBackendHealthConnection(
  baseUrl: string
): Promise<BackendHealthStatus> {
  const target = baseUrl.trim().replace(/\/+$/, '');
  if (!target) {
    throw new Error('Masukkan URL Cloud Run atau Server Backend terlebih dahulu.');
  }
  const resp = await fetch(`${target}/api/health`, {
    method: 'GET',
    cache: 'no-store',
  });
  if (!resp.ok) {
    throw new Error(`Server merespons status HTTP ${resp.status}.`);
  }
  const data = (await resp.json()) as BackendHealthStatus;
  if (!data?.ok) {
    throw new Error('Endpoint /api/health tidak mengembalikan status ok.');
  }
  return data;
}

export async function syncVerifiedReleaseToServer(
  payload: VerifiedReleaseSyncPayload
): Promise<{ ok: boolean; updated: boolean; version: string }> {
  const headers = await getAuthHeaders();
  const url = await resolveRuntimeApiUrl('/api/developer/release/sync');
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    cache: 'no-store',
    body: JSON.stringify(payload),
  });
  const data = (await resp.json()) as {
    ok?: boolean;
    updated?: boolean;
    version?: string;
    error?: string;
  };
  if (!resp.ok || !data.ok) {
    throw new Error(data.error || 'Gagal menyinkronkan versi rilis terbaru ke server & ZIP.');
  }
  return {
    ok: true,
    updated: Boolean(data.updated),
    version: data.version || payload.version,
  };
}

export async function downloadHostingZipPackage(
  packageType: 'static' | 'fullstack',
  rebuild = true,
  backendApiUrl = '',
  refreshCaptures = true,
  appVersion = '',
  verifiedRelease?: VerifiedReleaseSyncPayload | null
): Promise<{ fileName: string; sizeBytes: number }> {
  const headers = await getAuthHeaders();
  const url = await resolveRuntimeApiUrl('/api/developer/hosting-package/download');
  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      packageType,
      rebuild,
      refreshCaptures,
      backendApiUrl: backendApiUrl.trim(),
      appVersion: appVersion.trim(),
      verifiedRelease: verifiedRelease || undefined,
    }),
  });

  if (!resp.ok) {
    let message = 'Gagal mengunduh file ZIP hosting.';
    try {
      const errData = (await resp.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  const disposition = resp.headers.get('Content-Disposition') || '';
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || `kasbon-kstudioproject-${packageType}.zip`;

  const blob = await resp.blob();
  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }

  return { fileName, sizeBytes: blob.size };
}
