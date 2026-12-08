import { APP_INFO, type AppReleaseNote, type AppReleaseType } from '../config/appInfo';
import { SUPERUSER_EMAIL } from './subscription';

export const ALLOWED_RELEASE_TYPES: readonly AppReleaseType[] = [
  'Fitur Baru',
  'Pembaruan & Maintenance',
  'Rilis Mayor',
];

export interface NormalizedReleaseNote {
  version: string;
  date: string;
  type: AppReleaseType | '';
  summary: string;
  highlights: string[];
}

export interface AboutAppConfig {
  tagline: string;
  description: string;
  features: string[];
  releases: NormalizedReleaseNote[];
  updatedBy: string;
  updatedAt: string;
}

function normalizeReleaseType(raw: unknown): AppReleaseType | '' {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim() as AppReleaseType;
  return (ALLOWED_RELEASE_TYPES as readonly string[]).includes(trimmed) ? trimmed : '';
}

export function normalizeReleaseNote(raw: unknown): NormalizedReleaseNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<AppReleaseNote>;

  const version = typeof obj.version === 'string' ? obj.version.trim().slice(0, 24) : '';
  const date = typeof obj.date === 'string' ? obj.date.trim().slice(0, 40) : '';
  const summary = typeof obj.summary === 'string' ? obj.summary.trim().slice(0, 200) : '';
  const type = normalizeReleaseType(obj.type);

  const rawHighlights = Array.isArray(obj.highlights) ? obj.highlights : [];
  const highlights = rawHighlights
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, 320) : ''))
    .filter((item) => item.length > 0)
    .slice(0, 15);

  if (!version || !date || !summary || highlights.length === 0) {
    return null;
  }

  return {
    version,
    date,
    type,
    summary,
    highlights,
  };
}

export const DEFAULT_ABOUT_APP_CONFIG: AboutAppConfig = {
  tagline: APP_INFO.tagline,
  description: APP_INFO.description,
  features: [...APP_INFO.features],
  releases: APP_INFO.changelog
    .map((item) => normalizeReleaseNote(item))
    .filter((item): item is NormalizedReleaseNote => Boolean(item)),
  updatedBy: SUPERUSER_EMAIL,
  updatedAt: '',
};

export function normalizeAboutAppConfig(
  raw?: Partial<AboutAppConfig> | null
): AboutAppConfig {
  const cloneDefault = (): AboutAppConfig => ({
    tagline: DEFAULT_ABOUT_APP_CONFIG.tagline,
    description: DEFAULT_ABOUT_APP_CONFIG.description,
    features: [...DEFAULT_ABOUT_APP_CONFIG.features],
    releases: DEFAULT_ABOUT_APP_CONFIG.releases.map((r) => ({
      ...r,
      highlights: [...r.highlights],
    })),
    updatedBy: SUPERUSER_EMAIL,
    updatedAt: '',
  });

  if (!raw || typeof raw !== 'object') {
    return cloneDefault();
  }

  const rawTagline = typeof raw.tagline === 'string' ? raw.tagline.trim().slice(0, 120) : '';
  const tagline = rawTagline.length > 0 ? rawTagline : DEFAULT_ABOUT_APP_CONFIG.tagline;

  const rawDescription =
    typeof raw.description === 'string' ? raw.description.trim().slice(0, 900) : '';
  const description =
    rawDescription.length > 0 ? rawDescription : DEFAULT_ABOUT_APP_CONFIG.description;

  const rawFeatures = Array.isArray(raw.features) ? raw.features : [];
  const cleanedFeatures = rawFeatures
    .map((item) => (typeof item === 'string' ? item.trim().slice(0, 300) : ''))
    .filter((item) => item.length > 0)
    .slice(0, 15);
  const features =
    cleanedFeatures.length > 0 ? cleanedFeatures : [...DEFAULT_ABOUT_APP_CONFIG.features];

  const rawReleases = Array.isArray(raw.releases) ? raw.releases : [];
  const releases = rawReleases
    .slice(0, 30)
    .map((item) => normalizeReleaseNote(item))
    .filter((item): item is NormalizedReleaseNote => Boolean(item));

  const finalReleases =
    releases.length > 0
      ? releases
      : DEFAULT_ABOUT_APP_CONFIG.releases.map((r) => ({
          ...r,
          highlights: [...r.highlights],
        }));

  const rawUpdatedBy = typeof raw.updatedBy === 'string' ? raw.updatedBy.trim().slice(0, 200) : '';
  const updatedBy = rawUpdatedBy.length >= 3 ? rawUpdatedBy : SUPERUSER_EMAIL;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt.trim().slice(0, 60) : '';

  return {
    tagline,
    description,
    features,
    releases: finalReleases,
    updatedBy,
    updatedAt,
  };
}

export function getActiveAppVersion(config?: Pick<AboutAppConfig, 'releases'> | null): string {
  const topVersion = config?.releases?.[0]?.version?.trim();
  return topVersion || APP_INFO.version;
}

export function formatVersionSignature(version: string): string {
  const clean = version.trim() || APP_INFO.version;
  const isDev =
    (APP_INFO as { status?: string }).status === 'DEVELOPMENT' &&
    (clean === 'v1.0.0' || clean === APP_INFO.version);
  const statusSuffix = isDev ? ' (DEVELOPMENT)' : '';
  return `${clean}${statusSuffix} • Powered by ${APP_INFO.developer}`;
}

export function parseHighlightsMultiline(rawText: string): string[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[-*•]\s*/, '').trim().slice(0, 320))
    .filter((line) => line.length > 0)
    .slice(0, 15);
}

function parseSemverTuple(version: string): [number, number, number] | null {
  const match = version.trim().match(/^v?(\d+)\.(\d+)\.(\d+)/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compareSemverDesc(a: string, b: string): number {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  const isCendanaA = normA === 'v1.0.0' || normA === '1.0.0';
  const isCendanaB = normB === 'v1.0.0' || normB === '1.0.0';
  if (isCendanaA && !isCendanaB) return 1;
  if (!isCendanaA && isCendanaB) return -1;

  const va = parseSemverTuple(a);
  const vb = parseSemverTuple(b);
  if (!va || !vb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (va[i] !== vb[i]) return va[i] - vb[i];
  }
  return 0;
}

/**
 * Ensures newly shipped built-in releases automatically appear only when no
 * GOD MODE / developer custom edit (`updatedAt`) exists on the stored config.
 */
export function mergeNewerBuiltInReleases(config: AboutAppConfig): AboutAppConfig {
  if (config.updatedAt && config.releases.length > 0) {
    return config;
  }

  const existingVersions = new Set(
    config.releases.map((rel) => rel.version.trim().toLowerCase())
  );
  const topExistingVersion = config.releases[0]?.version || '';
  const missingNewer = DEFAULT_ABOUT_APP_CONFIG.releases.filter((builtIn) => {
    const key = builtIn.version.trim().toLowerCase();
    if (existingVersions.has(key)) return false;
    return !topExistingVersion || compareSemverDesc(builtIn.version, topExistingVersion) > 0;
  });

  if (missingNewer.length === 0) {
    return config;
  }

  return {
    ...config,
    releases: [
      ...missingNewer.map((rel) => ({ ...rel, highlights: [...rel.highlights] })),
      ...config.releases,
    ].slice(0, 30),
  };
}
