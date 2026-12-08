import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { APP_INFO, type AppReleaseType } from '../config/appInfo';
import {
  getLocalLegalDocs,
  getLocalOfficialGuideConfig,
  saveAboutAppConfig,
  saveLegalDocs,
  saveOfficialGuideConfig,
} from '../services/kasbonStore';
import { syncVerifiedReleaseToServer } from '../services/hostingExportApi';
import {
  ALLOWED_RELEASE_TYPES,
  DEFAULT_ABOUT_APP_CONFIG,
  formatVersionSignature,
  getActiveAppVersion,
  parseHighlightsMultiline,
  type AboutAppConfig,
  type NormalizedReleaseNote,
} from '../utils/changelogConfig';
import {
  syncLegalDocsWithRelease,
  syncOfficialGuideWithRelease,
} from '../utils/releaseSync';
import { KasBonLogo } from './KasBonLogo';

interface AboutAppViewProps {
  aboutConfig: AboutAppConfig;
  isSuperuser: boolean;
  developerEmail: string;
  pendingPublishCount?: number;
  onOpenApprovalGate?: () => void;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

interface ReleaseDraftItem {
  id: string;
  version: string;
  date: string;
  type: AppReleaseType | '';
  summary: string;
  highlightsText: string;
}

function toReleaseDrafts(releases: NormalizedReleaseNote[]): ReleaseDraftItem[] {
  return releases.map((rel, idx) => ({
    id: `rel-${idx}-${rel.version}`,
    version: rel.version,
    date: rel.date,
    type: rel.type,
    summary: rel.summary,
    highlightsText: rel.highlights.join('\n'),
  }));
}

export const AboutAppView: React.FC<AboutAppViewProps> = ({
  aboutConfig,
  isSuperuser,
  developerEmail,
  pendingPublishCount = 0,
  onOpenApprovalGate,
  onBack,
  onNotify,
}) => {
  const activeVersion = getActiveAppVersion(aboutConfig);
  const versionSignature = formatVersionSignature(activeVersion);

  // 1. Hero Card (Tagline & Description) Editor State
  const [editingHero, setEditingHero] = useState(false);
  const [taglineDraft, setTaglineDraft] = useState('');
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [savingHero, setSavingHero] = useState(false);
  const [heroError, setHeroError] = useState<string | null>(null);

  // 2. Core Features Editor State
  const [editingFeatures, setEditingFeatures] = useState(false);
  const [featuresDraft, setFeaturesDraft] = useState<string[]>([]);
  const [savingFeatures, setSavingFeatures] = useState(false);
  const [featuresError, setFeaturesError] = useState<string | null>(null);

  // 3. Changelog / Version History Editor State
  const [editingChangelog, setEditingChangelog] = useState(false);
  const [releasesDraft, setReleasesDraft] = useState<ReleaseDraftItem[]>([]);
  const [syncDocsOnSave, setSyncDocsOnSave] = useState(true);
  const [savingChangelog, setSavingChangelog] = useState(false);
  const [changelogError, setChangelogError] = useState<string | null>(null);

  const openHeroEditor = () => {
    setTaglineDraft(aboutConfig.tagline);
    setDescriptionDraft(aboutConfig.description);
    setHeroError(null);
    setEditingHero(true);
  };

  const handleSaveHero = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTagline = taglineDraft.trim();
    const cleanDesc = descriptionDraft.trim();
    if (!cleanTagline) {
      setHeroError('Subjudul / tagline aplikasi wajib diisi.');
      return;
    }
    if (!cleanDesc) {
      setHeroError('Deskripsi aplikasi wajib diisi.');
      return;
    }
    setSavingHero(true);
    setHeroError(null);
    try {
      await saveAboutAppConfig(
        {
          tagline: cleanTagline,
          description: cleanDesc,
          features: aboutConfig.features,
          releases: aboutConfig.releases,
        },
        developerEmail
      );
      setEditingHero(false);
      onNotify('Informasi & deskripsi Tentang Aplikasi berhasil diperbarui real-time.');
    } catch (err) {
      setHeroError(
        err instanceof Error ? err.message : 'Gagal menyimpan informasi aplikasi.'
      );
    } finally {
      setSavingHero(false);
    }
  };

  const openFeaturesEditor = () => {
    setFeaturesDraft([...aboutConfig.features]);
    setFeaturesError(null);
    setEditingFeatures(true);
  };

  const handleMoveFeature = (index: number, delta: -1 | 1) => {
    setFeaturesDraft((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleSaveFeatures = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = featuresDraft.map((item) => item.trim()).filter((item) => item.length > 0);
    if (cleaned.length === 0) {
      setFeaturesError('Minimal harus ada 1 poin Fitur Utama Aplikasi.');
      return;
    }
    setSavingFeatures(true);
    setFeaturesError(null);
    try {
      await saveAboutAppConfig(
        {
          tagline: aboutConfig.tagline,
          description: aboutConfig.description,
          features: cleaned,
          releases: aboutConfig.releases,
        },
        developerEmail
      );
      setEditingFeatures(false);
      onNotify('Daftar Fitur Utama Aplikasi berhasil diperbarui real-time.');
    } catch (err) {
      setFeaturesError(
        err instanceof Error ? err.message : 'Gagal menyimpan daftar fitur utama.'
      );
    } finally {
      setSavingFeatures(false);
    }
  };

  const openChangelogEditor = () => {
    setReleasesDraft(toReleaseDrafts(aboutConfig.releases));
    setChangelogError(null);
    setEditingChangelog(true);
  };

  const handleAddNewRelease = () => {
    const nowLabel = new Intl.DateTimeFormat('id-ID', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());
    setReleasesDraft((prev) => [
      {
        id: `rel-new-${Date.now()}`,
        version: '',
        date: nowLabel,
        type: 'Fitur Baru',
        summary: '',
        highlightsText: '',
      },
      ...prev,
    ]);
  };

  const handleUpdateReleaseDraft = (
    id: string,
    patch: Partial<Omit<ReleaseDraftItem, 'id'>>
  ) => {
    setReleasesDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  };

  const handleMoveRelease = (index: number, delta: -1 | 1) => {
    setReleasesDraft((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleDeleteRelease = (id: string) => {
    setReleasesDraft((prev) => prev.filter((item) => item.id !== id));
  };

  const handleResetChangelogToDefault = () => {
    setReleasesDraft(toReleaseDrafts(DEFAULT_ABOUT_APP_CONFIG.releases));
    setChangelogError(null);
  };

  const handleSaveChangelog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (releasesDraft.length === 0) {
      setChangelogError('Minimal harus ada 1 riwayat versi.');
      return;
    }

    const parsed: NormalizedReleaseNote[] = [];
    for (let i = 0; i < releasesDraft.length; i += 1) {
      const row = releasesDraft[i];
      const version = row.version.trim();
      const date = row.date.trim();
      const summary = row.summary.trim();
      const highlights = parseHighlightsMultiline(row.highlightsText);

      if (!version) {
        setChangelogError(`Nomor versi pada entri #${i + 1} wajib diisi (contoh: v2.5.0).`);
        return;
      }
      if (!date) {
        setChangelogError(`Tanggal rilis pada versi ${version} wajib diisi.`);
        return;
      }
      if (!summary) {
        setChangelogError(`Ringkasan pembaruan pada versi ${version} wajib diisi.`);
        return;
      }
      if (highlights.length === 0) {
        setChangelogError(`Minimal tulis 1 poin pembaruan pada versi ${version}.`);
        return;
      }

      parsed.push({
        version: version.slice(0, 24),
        date: date.slice(0, 40),
        type: row.type,
        summary: summary.slice(0, 200),
        highlights,
      });
    }

    setSavingChangelog(true);
    setChangelogError(null);
    try {
      await saveAboutAppConfig(
        {
          tagline: aboutConfig.tagline,
          description: aboutConfig.description,
          features: aboutConfig.features,
          releases: parsed,
        },
        developerEmail
      );

      if (parsed[0]) {
        const topRelease = parsed[0];
        if (syncDocsOnSave) {
          const nextLegal = syncLegalDocsWithRelease(getLocalLegalDocs(), {
            version: topRelease.version,
            date: topRelease.date,
            type: topRelease.type,
            summary: topRelease.summary,
            highlights: topRelease.highlights,
          });
          const nextGuide = syncOfficialGuideWithRelease(getLocalOfficialGuideConfig(), {
            version: topRelease.version,
            date: topRelease.date,
            type: topRelease.type,
            summary: topRelease.summary,
            highlights: topRelease.highlights,
          });
          await Promise.allSettled([
            saveLegalDocs(nextLegal, developerEmail),
            saveOfficialGuideConfig(nextGuide, developerEmail),
            syncVerifiedReleaseToServer({
              version: topRelease.version,
              date: topRelease.date,
              type: topRelease.type,
              summary: topRelease.summary,
              highlights: topRelease.highlights,
            }),
          ]);
        } else {
          void syncVerifiedReleaseToServer({
            version: topRelease.version,
            date: topRelease.date,
            type: topRelease.type,
            summary: topRelease.summary,
            highlights: topRelease.highlights,
          }).catch(() => {});
        }
      }

      setEditingChangelog(false);
      onNotify(
        syncDocsOnSave
          ? 'Riwayat Pembaruan Versi disimpan & langsung tersinkron ke Panduan Aplikasi, Privasi, Syarat & Refund.'
          : 'Riwayat Pembaruan Versi berhasil disimpan real-time.'
      );
    } catch (err) {
      setChangelogError(
        err instanceof Error ? err.message : 'Gagal menyimpan riwayat pembaruan versi.'
      );
    } finally {
      setSavingChangelog(false);
    }
  };

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Akun</span>
      </button>

      {isSuperuser && pendingPublishCount > 0 && (
        <div
          data-testid="godmode-pending-release-banner"
          className="rounded-2xl bg-[#FAF5E6] dark:bg-[#242117] border border-[#E5D4A1] dark:border-[#493E21] p-3.5 flex flex-wrap items-center justify-between gap-3 shadow-xs"
        >
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <ShieldCheck className="w-4 h-4 text-[#9B720C] dark:text-[#E2BC59] shrink-0 mt-0.5" />
            <p className="text-xs text-[#5A4B24] dark:text-[#E5D4A1] leading-relaxed">
              <strong>{pendingPublishCount} rilis pembaruan</strong> menunggu persetujuan{' '}
              <strong>FOUNDER</strong> sebelum tayang ke pelanggan, Privasi/Syarat/Refund &amp; Panduan Aplikasi.
            </p>
          </div>
          {onOpenApprovalGate && (
            <button
              type="button"
              onClick={onOpenApprovalGate}
              className="h-8 px-3 rounded-xl bg-[#102A43] hover:bg-[#203D27] text-white text-[11px] font-extrabold shrink-0 cursor-pointer transition-colors"
            >
              Verifikasi Rilis Baru
            </button>
          )}
        </div>
      )}

      {/* Brand Hero Card */}
      <section
        aria-label="Informasi Aplikasi CENDANA"
        className="bg-[#102A43] dark:bg-[#102A43] text-white rounded-[28px] p-6 space-y-4 border border-transparent dark:border-[#102A43] shadow-sm"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <KasBonLogo size="lg" className="border-white/20 shrink-0" />
            <div className="min-w-0 space-y-1">
              <h1 className="text-2xl font-extrabold tracking-tight leading-none">
                {APP_INFO.name}
              </h1>
              <p className="text-xs font-medium text-white/80">{aboutConfig.tagline}</p>
              <p
                data-testid="about-version-signature"
                className="text-xs font-bold text-[#E8D59B] font-num pt-0.5"
              >
                {versionSignature}
              </p>
            </div>
          </div>

          {isSuperuser && !editingHero && (
            <button
              type="button"
              onClick={openHeroEditor}
              data-testid="about-edit-hero-btn"
              className="shrink-0 h-8 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-bold text-white inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Info</span>
            </button>
          )}
        </div>

        {editingHero ? (
          <form onSubmit={handleSaveHero} className="space-y-3 pt-1">
            <div>
              <label
                htmlFor="about-hero-tagline"
                className="block text-[11px] font-bold text-white/85 mb-1"
              >
                Tagline Aplikasi
              </label>
              <input
                id="about-hero-tagline"
                type="text"
                maxLength={120}
                value={taglineDraft}
                onChange={(e) => setTaglineDraft(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-white/10 border border-white/25 text-xs sm:text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#E8D59B]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="about-hero-description"
                  className="text-[11px] font-bold text-white/85"
                >
                  Deskripsi Aplikasi
                </label>
                <span className="text-[10px] font-num text-white/70">
                  {descriptionDraft.length}/900
                </span>
              </div>
              <textarea
                id="about-hero-description"
                rows={4}
                maxLength={900}
                value={descriptionDraft}
                onChange={(e) => setDescriptionDraft(e.target.value)}
                className="w-full p-3.5 rounded-xl bg-white/10 border border-white/25 text-xs sm:text-sm text-white placeholder:text-white/50 leading-relaxed focus:outline-none focus:border-[#E8D59B] resize-y"
              />
            </div>

            {heroError && (
              <p className="text-xs font-bold text-[#FFD5CE] bg-[#661E18]/60 border border-[#F5B0A8]/40 rounded-xl px-3 py-2">
                {heroError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setTaglineDraft(DEFAULT_ABOUT_APP_CONFIG.tagline);
                  setDescriptionDraft(DEFAULT_ABOUT_APP_CONFIG.description);
                }}
                disabled={savingHero}
                className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white/90 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingHero(false)}
                disabled={savingHero}
                className="h-9 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                disabled={savingHero}
                className="h-9 px-4 rounded-xl bg-[#E8D59B] hover:bg-[#DFC67E] text-[#1A2E1E] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {savingHero ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Simpan</span>
              </button>
            </div>
          </form>
        ) : (
          <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
            {aboutConfig.description}
          </p>
        )}
      </section>

      {/* Core Capabilities */}
      <section
        aria-label="Fitur Utama CENDANA"
        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C8AD7F]" />
            <h2 className="text-sm font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
              Fitur Utama Aplikasi
            </h2>
          </div>

          {isSuperuser && !editingFeatures && (
            <button
              type="button"
              onClick={openFeaturesEditor}
              data-testid="about-edit-features-btn"
              className="h-8 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#E8E2D5] dark:hover:bg-[#31352F] border border-[#E5DEC9] dark:border-[#363A34] text-[11px] font-bold text-[#102A43] dark:text-[#E2BC59] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Fitur</span>
            </button>
          )}
        </div>

        {editingFeatures ? (
          <form onSubmit={handleSaveFeatures} className="space-y-3">
            <div className="space-y-2.5">
              {featuresDraft.map((feat, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <span className="w-6 h-10 rounded-lg bg-[#EAF2EC] dark:bg-[#233326] text-[#102A43] dark:text-[#7BC48B] font-extrabold font-num text-[11px] flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={feat}
                    aria-label={`Poin fitur utama ${idx + 1}`}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFeaturesDraft((prev) =>
                        prev.map((item, i) => (i === idx ? val : item))
                      );
                    }}
                    placeholder="Tulis deskripsi fitur utama..."
                    className="flex-1 min-w-0 p-2.5 rounded-xl bg-[#FAF8F2] dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F] resize-y"
                  />
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMoveFeature(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Pindah fitur ${idx + 1} ke atas`}
                      className="w-7 h-7 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] text-[#5C584E] dark:text-[#CFCAC0] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveFeature(idx, 1)}
                      disabled={idx === featuresDraft.length - 1}
                      aria-label={`Pindah fitur ${idx + 1} ke bawah`}
                      className="w-7 h-7 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] text-[#5C584E] dark:text-[#CFCAC0] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFeaturesDraft((prev) => prev.filter((_, i) => i !== idx))
                    }
                    disabled={featuresDraft.length <= 1}
                    aria-label={`Hapus fitur ${idx + 1}`}
                    className="w-8 h-10 rounded-lg bg-[#FDECEB] dark:bg-[#3A201E] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center disabled:opacity-35 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {featuresDraft.length < 15 && (
              <button
                type="button"
                onClick={() => setFeaturesDraft((prev) => [...prev, ''])}
                className="w-full h-9 rounded-xl border border-dashed border-[#C7C0B2] dark:border-[#3D423A] text-xs font-bold text-[#102A43] dark:text-[#E2BC59] hover:bg-[#FAF8F2] dark:hover:bg-[#22251F] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Poin Fitur ({featuresDraft.length}/15)</span>
              </button>
            )}

            {featuresError && (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] border border-[#EAD4D1] dark:border-[#5C2B27] rounded-xl px-3 py-2">
                {featuresError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFeaturesDraft([...DEFAULT_ABOUT_APP_CONFIG.features])}
                disabled={savingFeatures}
                className="h-9 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold text-[#5C584E] dark:text-[#CFCAC0] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingFeatures(false)}
                disabled={savingFeatures}
                className="h-9 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Batal</span>
              </button>
              <button
                type="submit"
                disabled={savingFeatures}
                className="h-9 px-4 rounded-xl bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {savingFeatures ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>Simpan Fitur</span>
              </button>
            </div>
          </form>
        ) : (
          <ul className="space-y-2.5">
            {aboutConfig.features.map((feat, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-xs sm:text-sm text-[#4A463E] dark:text-[#C8C3B8] leading-relaxed"
              >
                <span className="w-5 h-5 rounded-lg bg-[#EAF2EC] dark:bg-[#233326] text-[#102A43] dark:text-[#7BC48B] font-extrabold font-num text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Version History / Release Log */}
      <section
        aria-label="Riwayat Versi Aplikasi"
        className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
              Riwayat Pembaruan Versi
            </h2>
            <p className="text-[11px] font-bold font-num text-[#102A43] dark:text-[#E2BC59] mt-0.5">
              Versi Aktif: {activeVersion}
            </p>
          </div>

          {isSuperuser && !editingChangelog && (
            <button
              type="button"
              onClick={openChangelogEditor}
              data-testid="about-edit-changelog-btn"
              className="h-8 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#E8E2D5] dark:hover:bg-[#31352F] border border-[#E5DEC9] dark:border-[#363A34] text-[11px] font-bold text-[#102A43] dark:text-[#E2BC59] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>Edit Riwayat</span>
            </button>
          )}
        </div>

        {editingChangelog ? (
          <form onSubmit={handleSaveChangelog} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FAF8F2] dark:bg-[#22251F] border border-[#E5DEC9] dark:border-[#363A34] px-3.5 py-2.5">
              <p className="text-[11px] text-[#5C584E] dark:text-[#C5C0B5] leading-snug">
                Versi paling atas otomatis menjadi <strong>Versi Aktif</strong>. Tulis 1 baris per poin pembaruan.
              </p>
              {releasesDraft.length < 30 && (
                <button
                  type="button"
                  onClick={handleAddNewRelease}
                  data-testid="about-add-release-btn"
                  className="shrink-0 h-8 px-3 rounded-xl bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Versi Baru</span>
                </button>
              )}
            </div>

            <div className="space-y-3">
              {releasesDraft.map((rel, index) => (
                <div
                  key={rel.id}
                  className={`rounded-2xl p-4 space-y-3 border ${
                    index === 0
                      ? 'bg-[#FAF8F2] dark:bg-[#22251F] border-[#D9CEAE] dark:border-[#494737]'
                      : 'bg-[#FAF8F3] dark:bg-[#171916] border-[#EFECE4] dark:border-[#2A2D28]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#102A43] dark:text-[#E2BC59]">
                      {index === 0 ? 'Rilis Terbaru (Versi Aktif)' : `Riwayat #${index + 1}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveRelease(index, -1)}
                        disabled={index === 0}
                        aria-label={`Pindah versi ${rel.version || index + 1} ke atas`}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#252823] border border-[#E5DEC9] dark:border-[#343832] text-[#5C584E] dark:text-[#CFCAC0] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveRelease(index, 1)}
                        disabled={index === releasesDraft.length - 1}
                        aria-label={`Pindah versi ${rel.version || index + 1} ke bawah`}
                        className="w-7 h-7 rounded-lg bg-white dark:bg-[#252823] border border-[#E5DEC9] dark:border-[#343832] text-[#5C584E] dark:text-[#CFCAC0] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRelease(rel.id)}
                        disabled={releasesDraft.length <= 1}
                        aria-label={`Hapus versi ${rel.version || index + 1}`}
                        className="w-7 h-7 rounded-lg bg-[#FDECEB] dark:bg-[#3A201E] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                        Nomor Versi
                      </label>
                      <input
                        type="text"
                        maxLength={24}
                        value={rel.version}
                        placeholder="v2.5.0"
                        onChange={(e) =>
                          handleUpdateReleaseDraft(rel.id, { version: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                        Bulan / Tanggal
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={rel.date}
                        placeholder="November 2026"
                        onChange={(e) =>
                          handleUpdateReleaseDraft(rel.id, { date: e.target.value })
                        }
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                        Kategori Rilis
                      </label>
                      <select
                        value={rel.type}
                        onChange={(e) =>
                          handleUpdateReleaseDraft(rel.id, {
                            type: e.target.value as AppReleaseType | '',
                          })
                        }
                        className="w-full h-9 px-2.5 rounded-xl bg-white dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                      >
                        <option value="">Tanpa Label</option>
                        {ALLOWED_RELEASE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                      Judul / Ringkasan Pembaruan
                    </label>
                    <input
                      type="text"
                      maxLength={200}
                      value={rel.summary}
                      placeholder="Contoh: Status Real-Time Soraya AI Advisor & Fitur Baru..."
                      onChange={(e) =>
                        handleUpdateReleaseDraft(rel.id, { summary: e.target.value })
                      }
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                      Poin Perubahan (1 baris = 1 poin)
                    </label>
                    <textarea
                      rows={3}
                      value={rel.highlightsText}
                      placeholder="Tulis setiap poin pembaruan pada baris terpisah..."
                      onChange={(e) =>
                        handleUpdateReleaseDraft(rel.id, { highlightsText: e.target.value })
                      }
                      className="w-full p-3 rounded-xl bg-white dark:bg-[#151714] border border-[#E5DEC9] dark:border-[#323630] text-xs text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F] resize-y"
                    />
                  </div>

                  {index === 0 && (
                    <div className="pt-3 border-t border-[#E5DEC9] dark:border-[#393B31] space-y-3">
                      <label className="flex items-start gap-2.5 rounded-xl bg-white/80 dark:bg-[#181A17] border border-[#E5DEC9] dark:border-[#363A34] px-3 py-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={syncDocsOnSave}
                          onChange={(e) => setSyncDocsOnSave(e.target.checked)}
                          data-testid="about-sync-docs-checkbox"
                          className="mt-0.5 w-4 h-4 accent-[#102A43] dark:accent-[#C8AD7F] rounded shrink-0 cursor-pointer"
                        />
                        <span className="text-[11px] font-semibold text-[#3C3830] dark:text-[#D5D0C5] leading-snug">
                          Otomatis sinkronkan <strong>Versi Aktif</strong> ke Privasi, Syarat, Refund &amp; Panduan Aplikasi
                        </span>
                      </label>

                      {changelogError && (
                        <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] border border-[#EAD4D1] dark:border-[#5C2B27] rounded-xl px-3 py-2">
                          {changelogError}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={handleResetChangelogToDefault}
                          disabled={savingChangelog}
                          className="h-9 px-3 rounded-xl bg-white dark:bg-[#252823] border border-[#E5DEC9] dark:border-[#363A34] text-xs font-bold text-[#5C584E] dark:text-[#CFCAC0] hover:bg-[#F4F1EA] dark:hover:bg-[#2E322C] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Reset Default</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingChangelog(false)}
                          disabled={savingChangelog}
                          className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#252823] border border-[#E5DEC9] dark:border-[#363A34] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:bg-[#F4F1EA] dark:hover:bg-[#2E322C] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Batal</span>
                        </button>
                        <button
                          type="submit"
                          disabled={savingChangelog}
                          data-testid="about-save-changelog-btn"
                          className="h-9 px-4 rounded-xl bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-xs transition-colors"
                        >
                          {savingChangelog ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          <span>Simpan Perubahan</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </form>
        ) : (
          <div className="space-y-3">
            {aboutConfig.releases.map((rel, index) => (
              <div
                key={`${rel.version}-${index}`}
                className={`rounded-2xl p-4 space-y-2 border ${
                  index === 0
                    ? 'bg-[#FAF8F2] dark:bg-[#22251F] border-[#E5DEC9] dark:border-[#393B31]'
                    : 'bg-[#FAF8F3] dark:bg-[#171916] border-[#EFECE4] dark:border-[#2A2D28]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-extrabold font-num text-[#102A43] dark:text-[#E2BC59]">
                      {rel.version}
                      {index === 0 ? ' (Terbaru)' : ''}
                    </span>
                    {rel.type && (
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#EFECE3] dark:bg-[#2C2F28] text-[#5E594F] dark:text-[#C8C3B8]">
                        {rel.type}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] font-medium text-[#7A7468] dark:text-[#9A9589]">
                    {rel.date}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                  {rel.summary}
                </p>
                <ul className="space-y-1 pl-4 list-disc text-[11px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  {rel.highlights.map((item, hIdx) => (
                    <li key={hIdx}>{item}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Copyright Card */}
      <footer className="bg-[#F7F5F0] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 text-center space-y-1">
        <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] font-num">
          {versionSignature}
        </p>
        <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
          {APP_INFO.copyright}
        </p>
      </footer>
    </div>
  );
};
