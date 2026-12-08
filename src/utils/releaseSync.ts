import type { AppReleaseType } from '../config/appInfo';
import type {
  FeatureUpdateItem,
  GuideChapter,
  LegalDocsContent,
  LegalSection,
  OfficialGuideConfig,
} from '../types/kasbon';
import type { PublishedReleaseManifest } from '../services/billingApi';
import {
  ALLOWED_RELEASE_TYPES,
  normalizeAboutAppConfig,
  type AboutAppConfig,
  type NormalizedReleaseNote,
} from './changelogConfig';
import {
  BUILT_IN_FEATURE_UPDATES,
  mergeFeatureUpdatesWithBuiltIns,
  sanitizeFeatureUpdateId,
  type BuiltInFeatureUpdateSeed,
} from './featureUpdates';
import { normalizeOfficialGuideConfig } from './developerGuideData';

export interface ApprovedReleaseSyncInput {
  version: string;
  title?: string;
  date: string;
  type?: AppReleaseType | '' | string;
  summary: string;
  highlights: string[];
}

function clamp(text: unknown, maxLen: number): string {
  if (typeof text !== 'string') return '';
  return text.trim().slice(0, maxLen);
}

export function normalizeReleaseVersionKey(version: string): string {
  return String(version || '')
    .trim()
    .toLowerCase()
    .replace(/^v+\.?/i, 'v');
}

export function formatReleaseDisplayDate(rawDate: string): string {
  const clean = clamp(rawDate, 40);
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
    const parsed = new Date(Date.UTC(year, Math.max(0, Math.min(11, monthIdx)), Math.max(1, day)));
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

export function parseSemverTupleSafe(version: string): [number, number, number] | null {
  const match = String(version || '')
    .trim()
    .match(/^v?\.?(\d+)\.(\d+)\.(\d+)/i);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function compareVersions(a: string, b: string): number {
  const normA = String(a || '').trim().toLowerCase();
  const normB = String(b || '').trim().toLowerCase();
  const isCendanaA = normA === 'v1.0.0' || normA === '1.0.0';
  const isCendanaB = normB === 'v1.0.0' || normB === '1.0.0';
  if (isCendanaA && !isCendanaB) return 1;
  if (!isCendanaA && isCendanaB) return -1;

  const va = parseSemverTupleSafe(a);
  const vb = parseSemverTupleSafe(b);
  if (!va || !vb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (va[i] !== vb[i]) return va[i] - vb[i];
  }
  return 0;
}

/**
 * Merges Firestore `/featureUpdates`, built-in seeds, and the live AI Studio published
 * release manifest (`/api/app/release-manifest`).
 *
 * Rules:
 * - Any release already stored in Firestore `/featureUpdates` (matching by id OR version)
 *   uses its authoritative Firestore status (`pending` or `verified`).
 * - Whenever a newly published AI Studio build introduces a version that is NOT yet verified
 *   in Firestore, it automatically enters the GOD MODE pending approval queue as a draft
 *   (`status: 'pending'`, `isBuiltInDraft: true`) and stays invisible to regular users until
 *   GOD MODE clicks Verify.
 */
export function buildGodModeFeatureUpdateQueue(params: {
  firestoreUpdates: ReadonlyArray<FeatureUpdateItem>;
  manifest?: PublishedReleaseManifest | null;
  builtInSeeds?: ReadonlyArray<BuiltInFeatureUpdateSeed>;
}): FeatureUpdateItem[] {
  const seeds = params.builtInSeeds ?? BUILT_IN_FEATURE_UPDATES;
  const manifest = params.manifest ?? null;

  const extraSeeds: BuiltInFeatureUpdateSeed[] = [...seeds];
  if (manifest?.candidate?.version) {
    const manifestVerKey = normalizeReleaseVersionKey(manifest.candidate.version);
    const alreadyInFirestoreByIdOrVer = params.firestoreUpdates.some(
      (item) =>
        item.id === manifest.candidate.id ||
        normalizeReleaseVersionKey(item.version) === manifestVerKey
    );
    const alreadyInSeedsByIdOrVer = extraSeeds.some(
      (seed) =>
        seed.id === manifest.candidate.id ||
        normalizeReleaseVersionKey(seed.version) === manifestVerKey
    );

    if (!alreadyInFirestoreByIdOrVer && !alreadyInSeedsByIdOrVer) {
      const safeId = sanitizeFeatureUpdateId(
        manifest.candidate.id || `upd_publish_${manifest.candidate.version}`
      );
      extraSeeds.unshift({
        id: safeId,
        version: manifest.candidate.version.slice(0, 30),
        title: (
          manifest.candidate.title ||
          `Update ${manifest.candidate.version}: ${manifest.candidate.summary}`
        ).slice(0, 120),
        summary: (
          manifest.candidate.summary ||
          `Rilis baru ${manifest.candidate.version} terdeteksi dari publish AI Studio.`
        ).slice(0, 400),
        highlights:
          manifest.candidate.highlights.length > 0
            ? manifest.candidate.highlights.slice(0, 10)
            : [`Pembaruan aplikasi CENDANA versi ${manifest.candidate.version} siap ditinjau.`],
        releaseDate: manifest.candidate.releaseDate || new Date().toISOString().slice(0, 10),
      });
    }
  }

  return mergeFeatureUpdatesWithBuiltIns(params.firestoreUpdates, extraSeeds);
}

/**
 * Returns the latest newly published release awaiting GOD MODE approval (if any),
 * considering both the pending feature update queue and live manifest vs about_app.
 */
export function detectPendingPublishRelease(params: {
  godModeQueue: ReadonlyArray<FeatureUpdateItem>;
  aboutConfig: AboutAppConfig;
  manifest?: PublishedReleaseManifest | null;
}): FeatureUpdateItem | null {
  const pendingFirst = params.godModeQueue.find((item) => item.status === 'pending');
  if (pendingFirst) return pendingFirst;

  if (!params.manifest?.publishedVersion) return null;
  const manifestKey = normalizeReleaseVersionKey(params.manifest.publishedVersion);
  const activeKey = normalizeReleaseVersionKey(params.aboutConfig.releases[0]?.version || '');
  if (!manifestKey || manifestKey === activeKey) return null;

  const isInQueue = params.godModeQueue.some(
    (item) => normalizeReleaseVersionKey(item.version) === manifestKey
  );
  if (isInQueue) return null;

  const cand = params.manifest.candidate;
  const ms = Date.parse(`${cand.releaseDate}T00:00:00Z`);
  return {
    id: sanitizeFeatureUpdateId(cand.id),
    version: cand.version,
    title: cand.title,
    summary: cand.summary,
    highlights: [...cand.highlights],
    releaseDate: cand.releaseDate,
    status: 'pending',
    createdBy: 'system',
    verifiedBy: '',
    createdAtMs: Number.isFinite(ms) ? ms : Date.now(),
    verifiedAtMs: 0,
    isBuiltInDraft: true,
  };
}

function resolveAllowedReleaseType(raw: unknown): AppReleaseType | '' {
  if (typeof raw !== 'string') return 'Fitur Baru';
  const trimmed = raw.trim();
  if ((ALLOWED_RELEASE_TYPES as readonly string[]).includes(trimmed)) {
    return trimmed as AppReleaseType;
  }
  return trimmed === '' ? '' : 'Fitur Baru';
}

/**
 * Places or updates the approved release at index 0 of `about_app.releases`
 * while preserving previous release entries (deduped by version, max 30).
 */
export function upsertReleaseIntoAboutConfig(
  currentAbout: AboutAppConfig,
  release: ApprovedReleaseSyncInput
): AboutAppConfig {
  const version = clamp(release.version, 24) || 'v2.0.1';
  const date = formatReleaseDisplayDate(release.date);
  const summary = clamp(release.summary || release.title, 200) || `Pembaruan ${version}`;
  const rawHighlights = Array.isArray(release.highlights) ? release.highlights : [];
  const highlights = rawHighlights
    .map((h) => clamp(h, 320))
    .filter(Boolean)
    .slice(0, 15);

  const normalizedEntry: NormalizedReleaseNote = {
    version,
    date,
    type: resolveAllowedReleaseType(release.type),
    summary,
    highlights: highlights.length > 0 ? highlights : [summary.slice(0, 320)],
  };

  const targetKey = normalizeReleaseVersionKey(version);
  const remaining = currentAbout.releases.filter(
    (rel) => normalizeReleaseVersionKey(rel.version) !== targetKey
  );

  return normalizeAboutAppConfig({
    ...currentAbout,
    releases: [normalizedEntry, ...remaining].slice(0, 30),
  });
}

function upsertSyncSection(
  sections: LegalSection[],
  syncSection: LegalSection
): LegalSection[] {
  const filtered = sections.filter((s) => s.id !== syncSection.id);
  return [...filtered, syncSection];
}

function cloneLegalSections(sections: LegalSection[] | undefined): LegalSection[] {
  if (!Array.isArray(sections)) return [];
  return sections.map((sec, idx) => ({
    id: clamp(sec.id, 80) || `sec-${idx + 1}`,
    title: clamp(sec.title, 200),
    body: Array.isArray(sec.body)
      ? sec.body.map((p) => clamp(p, 2000)).filter(Boolean)
      : [],
  }));
}

/**
 * Synchronizes Privacy Policy, Terms & Conditions, and Refund Policy documents
 * with the latest GOD MODE-approved release while preserving custom developer sections.
 */
export function syncLegalDocsWithRelease(
  currentDocs: LegalDocsContent,
  release: ApprovedReleaseSyncInput
): LegalDocsContent {
  const safeDocs: LegalDocsContent = {
    privacy: cloneLegalSections(currentDocs?.privacy),
    terms: cloneLegalSections(currentDocs?.terms),
    refund: cloneLegalSections(currentDocs?.refund),
    updatedAt: currentDocs?.updatedAt,
    updatedBy: currentDocs?.updatedBy,
  };
  const version = clamp(release.version, 24) || 'v2.0.1';
  const dateLabel = formatReleaseDisplayDate(release.date);
  const summary = clamp(release.summary || release.title, 200) || `Pembaruan ${version}`;
  const bullets = (Array.isArray(release.highlights) ? release.highlights : [])
    .map((h) => clamp(h, 300))
    .filter(Boolean)
    .slice(0, 8);
  const bulletText =
    bullets.length > 0
      ? `Cakupan pembaruan aktif: ${bullets.join(' • ')}`
      : `Ringkasan pembaruan: ${summary}.`;

  const privacySyncSection: LegalSection = {
    id: 'priv-release-sync',
    title: clamp(`Pembaruan Kebijakan Privasi & Layanan (${version} · ${dateLabel})`, 200),
    body: [
      clamp(
        `Dokumen Kebijakan Privasi ini telah disinkronkan secara real-time oleh pengembang (FOUNDER) mengikuti rilis aktif ${version} (${summary}).`,
        2000
      ),
      clamp(bulletText, 2000),
      clamp(
        'Keamanan Kunci API & Server Backend: Seluruh kunci API AI Studio/Gemini dan token rahasia hanya diproses melalui server backend (/api/*) dan tidak pernah dikirim atau disimpan pada kode frontend perangkat pengguna.',
        2000
      ),
    ],
  };

  const termsSyncSection: LegalSection = {
    id: 'terms-release-sync',
    title: clamp(`Ketentuan Pembaruan Versi Aktif (${version} · ${dateLabel})`, 200),
    body: [
      clamp(
        `Syarat & Ketentuan Layanan CENDANA berlaku efektif untuk versi aktif ${version}: ${summary}.`,
        2000
      ),
      clamp(bulletText, 2000),
      'Setiap rilis pembaruan sistem wajib melewati verifikasi pengembang (FOUNDER) sebelum fitur, panduan, dan ketentuan terbaru berlaku otomatis di seluruh perangkat pengguna.',
    ],
  };

  const refundSyncSection: LegalSection = {
    id: 'ref-release-sync',
    title: clamp(`Kesesuaian Kebijakan Refund & Paket Pro (${version} · ${dateLabel})`, 200),
    body: [
      clamp(
        `Kebijakan Pembatalan & Pengembalian Dana tetap melindungi seluruh pembelian paket CENDANA Pro (Berlangganan Bulanan & Lifetime Pro) pada rilis aktif ${version} (${summary}).`,
        2000
      ),
      'Garansi pengembalian dana 100% dalam 7 hari kalender tetap berlaku penuh apabila terdapat kendala teknis pada pembaruan fitur terbaru yang tidak dapat diselesaikan oleh tim Kai Studio Project.',
    ],
  };

  return {
    privacy: upsertSyncSection(safeDocs.privacy, privacySyncSection),
    terms: upsertSyncSection(safeDocs.terms, termsSyncSection),
    refund: upsertSyncSection(safeDocs.refund, refundSyncSection),
    updatedAt: new Date().toISOString(),
    updatedBy: safeDocs.updatedBy,
  };
}

/**
 * Updates Official User Guide (`official_guide`) intro note and upserts a dedicated
 * top chapter summarizing the latest GOD MODE-approved release for web & PDF export.
 */
export function syncOfficialGuideWithRelease(
  currentGuide: OfficialGuideConfig,
  release: ApprovedReleaseSyncInput
): OfficialGuideConfig {
  const normalized = normalizeOfficialGuideConfig(currentGuide);
  const version = clamp(release.version, 24) || 'v2.0.1';
  const dateLabel = formatReleaseDisplayDate(release.date);
  const summary = clamp(release.summary || release.title, 500) || `Pembaruan ${version}`;
  const rawSteps = (Array.isArray(release.highlights) ? release.highlights : [])
    .map((h) => clamp(h, 400))
    .filter(Boolean)
    .slice(0, 12);
  const steps =
    rawSteps.length > 0
      ? rawSteps
      : [`Pembaruan ${version} (${dateLabel}): ${summary}`];

  const versionRangeRegex = /\(v\d+\.\d+\.\d+\s*[–-]\s*v\d+\.\d+\.\d+\)/i;
  let nextIntro = normalized.introNote;
  if (versionRangeRegex.test(nextIntro)) {
    nextIntro = nextIntro.replace(versionRangeRegex, `(v1.0.0 – ${version})`);
  } else if (!nextIntro.toLowerCase().includes(version.toLowerCase())) {
    nextIntro = `${nextIntro} [Versi Aktif: ${version}]`;
  }
  nextIntro = clamp(nextIntro, 700);

  const releaseChapter: GuideChapter = {
    id: 'pembaruan-terbaru',
    number: '01',
    title: clamp(`Pembaruan Terbaru ${version} (${dateLabel})`, 140),
    badge: 'Gratis & Pro',
    summary: clamp(
      `Ringkasan rilis aktif ${version} yang telah diverifikasi FOUNDER: ${summary}.`,
      600
    ),
    steps,
    proTip: clamp(
      `Seluruh panduan, kebijakan privasi, syarat & ketentuan, refund, dan riwayat versi ${version} kini tersinkron otomatis secara real-time.`,
      450
    ),
    captureFileNames: ['02-dashboard-beranda.png', '03-wallet.png', '12-soraya-ai.png'],
  };

  const remainingChapters = normalized.chapters.filter(
    (ch) => ch.id !== 'pembaruan-terbaru'
  );

  return normalizeOfficialGuideConfig({
    ...normalized,
    introNote: nextIntro,
    chapters: [releaseChapter, ...remainingChapters].slice(0, 20),
  });
}
