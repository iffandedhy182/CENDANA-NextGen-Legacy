import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Cloud,
  Edit3,
  Eye,
  FileDown,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  GuideChapter,
  GuideChapterBadge,
  OfficialGuideConfig,
} from '../types/kasbon';
import { APP_INFO } from '../config/appInfo';
import type { AboutAppConfig } from '../utils/changelogConfig';
import {
  DEFAULT_OFFICIAL_GUIDE,
  exportKasBonUserGuidePdf,
  getGuideCaptureMeta,
  normalizeOfficialGuideConfig,
} from '../utils/developerGuideData';
import {
  getLocalAboutAppConfig,
  getLocalOfficialGuideConfig,
  resetOfficialGuideConfig,
  saveOfficialGuideConfig,
  subscribeAboutAppConfig,
  subscribeOfficialGuideConfig,
} from '../services/kasbonStore';
import { isSuperuserEmail } from '../utils/subscription';

interface UserGuideViewProps {
  isDeveloper?: boolean;
  developerEmail?: string;
  pendingPublishCount?: number;
  onOpenApprovalGate?: () => void;
  embedded?: boolean;
  onBack?: () => void;
  onNotify: (msg: string) => void;
}

const GUIDE_BADGE_OPTIONS: GuideChapterBadge[] = [
  'Gratis & Pro',
  'Khusus Pro',
  'Akses Akun',
];

export const UserGuideView: React.FC<UserGuideViewProps> = ({
  isDeveloper = false,
  developerEmail = '',
  pendingPublishCount = 0,
  onOpenApprovalGate,
  embedded = false,
  onBack,
  onNotify,
}) => {
  const canEditGuide = Boolean(isDeveloper && isSuperuserEmail(developerEmail));

  const [aboutConfig, setAboutConfig] = useState<AboutAppConfig>(() =>
    getLocalAboutAppConfig()
  );
  const [guideConfig, setGuideConfig] = useState<OfficialGuideConfig>(() =>
    getLocalOfficialGuideConfig()
  );
  const [guideSearch, setGuideSearch] = useState('');
  const [openChapterIds, setOpenChapterIds] = useState<string[]>(() => [
    getLocalOfficialGuideConfig().chapters[0]?.id || 'login-onboarding',
  ]);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [captureModal, setCaptureModal] = useState<{
    chapter: GuideChapter;
    activeIndex: number;
  } | null>(null);

  // Developer-only edit states
  const [editMode, setEditMode] = useState(false);
  const [savingGuide, setSavingGuide] = useState(false);

  const [editingIntroOpen, setEditingIntroOpen] = useState(false);
  const [introDraft, setIntroDraft] = useState('');

  const [chapterModal, setChapterModal] = useState<{
    isNew: boolean;
    chapterId: string;
  } | null>(null);
  const [chapterTitleDraft, setChapterTitleDraft] = useState('');
  const [chapterBadgeDraft, setChapterBadgeDraft] =
    useState<GuideChapterBadge>('Gratis & Pro');
  const [chapterSummaryDraft, setChapterSummaryDraft] = useState('');
  const [chapterStepsDraft, setChapterStepsDraft] = useState('');
  const [chapterTipDraft, setChapterTipDraft] = useState('');
  const [chapterFormError, setChapterFormError] = useState<string | null>(null);

  const [confirmDeleteChapter, setConfirmDeleteChapter] =
    useState<GuideChapter | null>(null);
  const [confirmResetGuide, setConfirmResetGuide] = useState(false);

  useEffect(() => {
    const unsubGuide = subscribeOfficialGuideConfig((syncedConfig) => {
      setGuideConfig(syncedConfig);
    });
    const unsubAbout = subscribeAboutAppConfig((syncedAbout) => {
      setAboutConfig(syncedAbout);
    });
    return () => {
      unsubGuide();
      unsubAbout();
    };
  }, []);

  useEffect(() => {
    if (!canEditGuide && editMode) {
      setEditMode(false);
    }
  }, [canEditGuide, editMode]);

  const latestRelease = aboutConfig.releases[0] || null;
  const liveVersion = latestRelease?.version || APP_INFO.version;
  const chapters = guideConfig.chapters;

  const filteredChapters = useMemo(() => {
    const q = guideSearch.trim().toLowerCase();
    if (!q) return chapters;
    return chapters.filter(
      (ch) =>
        ch.title.toLowerCase().includes(q) ||
        ch.summary.toLowerCase().includes(q) ||
        ch.proTip.toLowerCase().includes(q) ||
        ch.steps.some((st) => st.toLowerCase().includes(q))
    );
  }, [guideSearch, chapters]);

  const toggleChapter = (id: string) => {
    setOpenChapterIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const persistGuideUpdate = async (
    nextConfig: OfficialGuideConfig,
    successMsg: string
  ) => {
    if (!canEditGuide) {
      onNotify('Hanya akun developer yang dapat mengubah isi panduan.');
      return;
    }
    const normalized = normalizeOfficialGuideConfig(nextConfig);
    setGuideConfig(normalized);
    setSavingGuide(true);
    try {
      const saved = await saveOfficialGuideConfig(normalized, developerEmail);
      setGuideConfig(saved);
      onNotify(successMsg);
    } catch {
      onNotify('Tersimpan lokal. Sinkronisasi cloud akan otomatis dilanjutkan.');
    } finally {
      setSavingGuide(false);
    }
  };

  const handleOpenAddChapter = () => {
    if (!canEditGuide) return;
    const nextIdx = chapters.length + 1;
    setChapterFormError(null);
    setChapterModal({
      isNew: true,
      chapterId: `bab-${Date.now().toString(36)}`,
    });
    setChapterTitleDraft(`Fitur Baru ${nextIdx}`);
    setChapterBadgeDraft('Gratis & Pro');
    setChapterSummaryDraft('');
    setChapterStepsDraft('');
    setChapterTipDraft('');
  };

  const handleOpenEditChapter = (chapter: GuideChapter) => {
    if (!canEditGuide) return;
    setChapterFormError(null);
    setChapterModal({
      isNew: false,
      chapterId: chapter.id,
    });
    setChapterTitleDraft(chapter.title);
    setChapterBadgeDraft(chapter.badge);
    setChapterSummaryDraft(chapter.summary);
    setChapterStepsDraft(chapter.steps.join('\n'));
    setChapterTipDraft(chapter.proTip);
  };

  const handleSaveChapterModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditGuide || !chapterModal) return;

    const cleanTitle = chapterTitleDraft.trim();
    const cleanSummary = chapterSummaryDraft.trim();
    const cleanSteps = chapterStepsDraft
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    if (!cleanTitle) {
      setChapterFormError('Judul bab tidak boleh kosong.');
      return;
    }
    if (!cleanSummary) {
      setChapterFormError('Ringkasan singkat bab wajib diisi.');
      return;
    }
    if (cleanSteps.length === 0) {
      setChapterFormError('Tuliskan minimal 1 langkah penggunaan.');
      return;
    }

    const existingChapter = chapters.find((ch) => ch.id === chapterModal.chapterId);
    const updatedChapter: GuideChapter = {
      id: chapterModal.chapterId,
      number: '00',
      title: cleanTitle,
      badge: chapterBadgeDraft,
      summary: cleanSummary,
      steps: cleanSteps,
      proTip: chapterTipDraft.trim(),
      ...(existingChapter?.captureFileNames
        ? { captureFileNames: [...existingChapter.captureFileNames] }
        : {}),
    };

    const nextChapters = chapterModal.isNew
      ? [...chapters, updatedChapter]
      : chapters.map((ch) => (ch.id === updatedChapter.id ? updatedChapter : ch));

    setChapterModal(null);
    setOpenChapterIds((prev) =>
      prev.includes(updatedChapter.id) ? prev : [...prev, updatedChapter.id]
    );

    await persistGuideUpdate(
      { ...guideConfig, chapters: nextChapters },
      chapterModal.isNew
        ? `Bab "${cleanTitle}" ditambahkan & langsung tersinkron!`
        : `Bab "${cleanTitle}" diperbarui & langsung tersinkron!`
    );
  };

  const handleMoveChapter = async (chapterId: string, delta: -1 | 1) => {
    if (!canEditGuide) return;
    const idx = chapters.findIndex((c) => c.id === chapterId);
    const targetIdx = idx + delta;
    if (idx < 0 || targetIdx < 0 || targetIdx >= chapters.length) return;
    const reordered = [...chapters];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    await persistGuideUpdate(
      { ...guideConfig, chapters: reordered },
      'Urutan bab panduan diperbarui & tersinkron!'
    );
  };

  const handleExecuteDeleteChapter = async () => {
    if (!canEditGuide || !confirmDeleteChapter) return;
    if (chapters.length <= 1) {
      setConfirmDeleteChapter(null);
      onNotify('Panduan minimal harus memiliki 1 bab aktif.');
      return;
    }
    const targetTitle = confirmDeleteChapter.title;
    const nextChapters = chapters.filter((ch) => ch.id !== confirmDeleteChapter.id);
    setConfirmDeleteChapter(null);
    await persistGuideUpdate(
      { ...guideConfig, chapters: nextChapters },
      `Bab "${targetTitle}" dihapus & langsung tersinkron!`
    );
  };

  const handleSaveIntroNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditGuide) return;
    const cleanIntro = introDraft.trim();
    if (!cleanIntro) {
      onNotify('Kata pengantar panduan tidak boleh kosong.');
      return;
    }
    setEditingIntroOpen(false);
    await persistGuideUpdate(
      { ...guideConfig, introNote: cleanIntro },
      'Kata pengantar panduan berhasil disimpan & tersinkron!'
    );
  };

  const handleResetGuide = async () => {
    if (!canEditGuide) return;
    setConfirmResetGuide(false);
    setSavingGuide(true);
    try {
      const resetRes = await resetOfficialGuideConfig(developerEmail);
      setGuideConfig(resetRes);
      onNotify('Panduan Aplikasi dikembalikan ke standar awal & tersinkron.');
    } catch {
      setGuideConfig(normalizeOfficialGuideConfig(DEFAULT_OFFICIAL_GUIDE));
      onNotify('Panduan dikembalikan ke draf standar lokal.');
    } finally {
      setSavingGuide(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const fileName = await exportKasBonUserGuidePdf(
        guideConfig,
        liveVersion,
        latestRelease
      );
      onNotify(`Panduan PDF "${fileName}" (${liveVersion}) berhasil diunduh!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal membuat file PDF panduan.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const allOpen =
    filteredChapters.length > 0 &&
    filteredChapters.every((ch) => openChapterIds.includes(ch.id));

  return (
    <div className="space-y-4" data-testid="user-guide-view">
      {!embedded && onBack && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Akun</span>
          </button>

          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
              Panduan Aplikasi
            </h1>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
              Pelajari cara menggunakan seluruh fitur CENDANA dan unduh buku panduan lengkap dalam format PDF.
            </p>
          </div>
        </div>
      )}

      {canEditGuide && pendingPublishCount > 0 && (
        <div className="rounded-2xl bg-[#FAF5E6] dark:bg-[#242117] border border-[#E5D4A1] dark:border-[#493E21] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <ShieldCheck className="w-4 h-4 text-[#9B720C] dark:text-[#E2BC59] shrink-0 mt-0.5" />
            <p className="text-xs text-[#5A4B24] dark:text-[#E5D4A1] leading-relaxed">
              Ada <strong>{pendingPublishCount} rilis pembaruan</strong> yang menunggu persetujuan{' '}
              <strong>FOUNDER</strong> sebelum Panduan Aplikasi &amp; PDF diperbarui otomatis untuk pelanggan.
            </p>
          </div>
          {onOpenApprovalGate && (
            <button
              type="button"
              onClick={onOpenApprovalGate}
              className="h-8 px-3 rounded-xl bg-[#102A43] hover:bg-[#203D27] text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
            >
              Verifikasi Rilis Baru
            </button>
          )}
        </div>
      )}

      <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#102A43] dark:text-[#86EFAC] whitespace-nowrap overflow-hidden">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                PANDUAN RESMI CENDANA {liveVersion.toUpperCase()} · SINKRON REAL-TIME
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Panduan Interaktif Seluruh Fitur ({chapters.length} Bab)
            </h2>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
              {guideConfig.introNote}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[#7A7468] dark:text-[#9A9589]">
              <span className="inline-flex items-center gap-1 text-[#102A43] dark:text-[#86EFAC] font-bold">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {savingGuide
                    ? 'Menyinkronkan ke Cloud...'
                    : guideConfig.updatedAt
                      ? `Tersinkron ${guideConfig.updatedAt.slice(0, 10)} · Versi ${liveVersion}`
                      : `Sinkron Real-Time · Versi ${liveVersion}`}
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canEditGuide && (
              <button
                type="button"
                data-testid="guide-toggle-editor-btn"
                onClick={() => setEditMode((p) => !p)}
                className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  editMode
                    ? 'bg-[#102A43] text-white'
                    : 'bg-[#F4F1EA] dark:bg-[#242722] border border-[#E4DFD3] dark:border-[#343832] text-[#1F1D18] dark:text-[#F3F1EB] hover:border-[#C8AD7F]'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5 shrink-0" />
                <span>{editMode ? 'Selesai Edit' : 'Edit Panduan'}</span>
              </button>
            )}

            <button
              type="button"
              disabled={downloadingPdf}
              data-testid="download-guide-pdf-btn"
              onClick={handleDownloadPdf}
              className="px-3.5 py-2.5 rounded-2xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5 shrink-0" />
              <span>{downloadingPdf ? 'Menyiapkan PDF...' : 'Download PDF'}</span>
            </button>
          </div>
        </div>

        {/* Developer-Only Edit Toolbar */}
        {canEditGuide && editMode && (
          <div className="rounded-2xl bg-[#FAF6EE] dark:bg-[#232018] border border-[#E6D6AE] dark:border-[#493E23] p-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-semibold text-[#6B5A28] dark:text-[#E2BC59]">
              Mode Edit Developer Aktif — setiap perubahan langsung tersinkron ke semua pengguna &amp; hasil PDF.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="guide-edit-intro-btn"
                onClick={() => {
                  setIntroDraft(guideConfig.introNote);
                  setEditingIntroOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#1E201D] border border-[#D8CDAF] dark:border-[#3B3930] hover:border-[#C8AD7F] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Pencil className="w-3 h-3" />
                <span>Edit Pengantar</span>
              </button>
              <button
                type="button"
                data-testid="guide-add-chapter-btn"
                disabled={chapters.length >= 20}
                onClick={handleOpenAddChapter}
                className="px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Bab</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetGuide(true)}
                className="px-2.5 py-1.5 rounded-xl bg-white/80 dark:bg-[#252823] hover:bg-[#FDECEB] hover:text-[#9A3A31] text-xs font-semibold text-[#7A7468] dark:text-[#9A9589] border border-[#EAE6DC] dark:border-[#333] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        )}

        {/* Search & Expand/Collapse All */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C867A] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={guideSearch}
              onChange={(e) => setGuideSearch(e.target.value)}
              placeholder="Cari bab panduan (misal: Soraya, struk, wallet, NabungYuk, PDF)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              setOpenChapterIds(
                allOpen ? [] : filteredChapters.map((ch) => ch.id)
              )
            }
            className="px-3.5 py-2.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap cursor-pointer"
          >
            {allOpen ? 'Tutup Semua Bab' : 'Buka Semua Bab'}
          </button>
        </div>
      </section>

      {latestRelease && (
        <section
          aria-label="Ringkasan Pembaruan Versi Terbaru"
          className="rounded-3xl bg-[#FAF8F2] dark:bg-[#1E201D] border border-[#E5DEC9] dark:border-[#323630] p-4 sm:p-5 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-[#102A43] dark:text-[#E2BC59] font-num">
              PEMBARUAN VERSI AKTIF · {latestRelease.version} ({latestRelease.date})
            </span>
            {latestRelease.type && (
              <span className="text-[10px] font-bold text-[#7A7468] dark:text-[#A39E93]">
                {latestRelease.type}
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
            {latestRelease.summary}
          </p>
          <ul className="space-y-1 pl-4 list-disc text-[11px] sm:text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed">
            {latestRelease.highlights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </section>
      )}

      {filteredChapters.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-8 text-center text-xs text-[#7A7468]">
          Tidak ada bab panduan yang cocok dengan kata kunci &ldquo;{guideSearch}&rdquo;.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredChapters.map((chapter) => {
            const isOpen = openChapterIds.includes(chapter.id);
            const realIndex = chapters.findIndex((c) => c.id === chapter.id);
            return (
              <div
                key={chapter.id}
                data-testid={`guide-chapter-${chapter.id}`}
                className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] overflow-hidden"
              >
                <div className="p-4 sm:p-5 flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => toggleChapter(chapter.id)}
                    aria-expanded={isOpen}
                    className="flex-1 text-left flex items-start gap-3 min-w-0 cursor-pointer"
                  >
                    <span className="w-8 h-8 rounded-xl bg-[#102A43] text-white text-xs font-extrabold font-num flex items-center justify-center shrink-0 mt-0.5">
                      {chapter.number}
                    </span>
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <h3 className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                          {chapter.title}
                        </h3>
                        <span
                          className={`text-[10px] font-extrabold tracking-wide whitespace-nowrap ${
                            chapter.badge === 'Khusus Pro'
                              ? 'text-[#B5891C] dark:text-[#E2BC59]'
                              : 'text-[#2E6A40] dark:text-[#7BC48B]'
                          }`}
                        >
                          · {chapter.badge}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                        {chapter.summary}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0 mt-0.5">
                    {canEditGuide && editMode && (
                      <>
                        <button
                          type="button"
                          disabled={savingGuide || realIndex <= 0}
                          onClick={() => void handleMoveChapter(chapter.id, -1)}
                          aria-label={`Naikkan urutan ${chapter.title}`}
                          title="Pindah ke atas"
                          className="w-7 h-7 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] text-[#4A463E] dark:text-[#CFCAC0] flex items-center justify-center cursor-pointer disabled:opacity-35"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={savingGuide || realIndex < 0 || realIndex >= chapters.length - 1}
                          onClick={() => void handleMoveChapter(chapter.id, 1)}
                          aria-label={`Turunkan urutan ${chapter.title}`}
                          title="Pindah ke bawah"
                          className="w-7 h-7 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] text-[#4A463E] dark:text-[#CFCAC0] flex items-center justify-center cursor-pointer disabled:opacity-35"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={savingGuide}
                          data-testid={`guide-edit-chapter-${chapter.id}`}
                          onClick={() => handleOpenEditChapter(chapter)}
                          aria-label={`Edit ${chapter.title}`}
                          title="Edit bab panduan"
                          className="w-7 h-7 rounded-lg bg-[#FAF2DC] dark:bg-[#2E2614] hover:bg-[#F3E5BF] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center cursor-pointer disabled:opacity-50"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {chapters.length > 1 && (
                          <button
                            type="button"
                            disabled={savingGuide}
                            onClick={() => setConfirmDeleteChapter(chapter)}
                            aria-label={`Hapus ${chapter.title}`}
                            title="Hapus bab panduan"
                            className="w-7 h-7 rounded-lg bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F9D7D4] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                    {chapter.captureFileNames && chapter.captureFileNames.length > 0 && (
                      <button
                        type="button"
                        data-testid={`guide-view-captures-${chapter.id}`}
                        onClick={() => setCaptureModal({ chapter, activeIndex: 0 })}
                        aria-label={`Lihat capture fitur ${chapter.title}`}
                        title={`Lihat capture fitur (${chapter.captureFileNames.length} tampilan)`}
                        className="h-7 px-2 rounded-xl bg-[#EAF2EC] dark:bg-[#1E3324] hover:bg-[#DCEBDD] dark:hover:bg-[#27442F] text-[#102A43] dark:text-[#86EFAC] inline-flex items-center gap-1 text-[11px] font-extrabold cursor-pointer transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        {chapter.captureFileNames.length > 1 && (
                          <span className="font-num leading-none">
                            {chapter.captureFileNames.length}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapter.id)}
                      aria-label={isOpen ? 'Tutup detail bab' : 'Buka detail bab'}
                      className="w-7 h-7 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#5E594F] dark:text-[#C5C0B5] flex items-center justify-center cursor-pointer"
                    >
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="px-4 sm:px-5 pb-5 pt-1 space-y-3 border-t border-[#EFECE4] dark:border-[#282B27]">
                    <ol className="space-y-2 pt-2">
                      {chapter.steps.map((step, sIdx) => (
                        <li
                          key={sIdx}
                          className="flex items-start gap-2.5 text-xs sm:text-sm text-[#2E2B24] dark:text-[#E1DDD3] leading-relaxed"
                        >
                          <span className="w-5 h-5 rounded-lg bg-[#F4F1EA] dark:bg-[#252823] text-[#102A43] dark:text-[#E2BC59] font-extrabold font-num text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                            {sIdx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>

                    {chapter.proTip && (
                      <div className="rounded-2xl bg-[#FAF8F2] dark:bg-[#23251F] border border-[#E6E0CE] dark:border-[#34372E] p-3 text-xs text-[#4A463E] dark:text-[#CFCAC0] leading-relaxed">
                        <span className="font-extrabold text-[#8C6D1F] dark:text-[#E2BC59]">
                          Tips Penggunaan:{' '}
                        </span>
                        <span>{chapter.proTip}</span>
                      </div>
                    )}

                    {chapter.captureFileNames && chapter.captureFileNames.length > 0 && (
                      <div className="pt-0.5 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                          Tersedia {chapter.captureFileNames.length} lampiran capture fitur (otomatis disertakan di PDF).
                        </span>
                        <button
                          type="button"
                          onClick={() => setCaptureModal({ chapter, activeIndex: 0 })}
                          className="px-2.5 py-1.5 rounded-xl bg-[#EAF2EC] dark:bg-[#1E3324] hover:bg-[#DCEBDD] dark:hover:bg-[#27442F] text-[#102A43] dark:text-[#86EFAC] text-[11px] font-extrabold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Lihat Capture</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* POP-UP MODAL: Edit Kata Pengantar Panduan (Developer Only) */}
      {canEditGuide && editingIntroOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingGuide) {
              setEditingIntroOpen(false);
            }
          }}
        >
          <form
            onSubmit={handleSaveIntroNote}
            className="w-full max-w-md rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 shadow-2xl space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-extrabold">Edit Kata Pengantar Panduan</h3>
              <button
                type="button"
                onClick={() => setEditingIntroOpen(false)}
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <textarea
                rows={4}
                maxLength={700}
                value={introDraft}
                onChange={(e) => setIntroDraft(e.target.value)}
                placeholder="Ringkasan pembuka panduan resmi..."
                className="w-full px-3.5 py-2.5 rounded-2xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/40"
              />
              <p className="text-[11px] text-right font-num text-[#7A7468]">
                {introDraft.trim().length}/700
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setEditingIntroOpen(false)}
                className="h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingGuide || !introDraft.trim()}
                className="h-10 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Simpan &amp; Sinkron</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POP-UP MODAL: Add / Edit Chapter Panduan (Developer Only) */}
      {canEditGuide && chapterModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingGuide) {
              setChapterModal(null);
            }
          }}
        >
          <form
            data-testid="guide-chapter-modal"
            onSubmit={handleSaveChapterModal}
            className="w-full max-w-lg max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 shadow-2xl space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EAE6DC] dark:border-[#2E312C] pb-3">
              <h3 className="text-base font-extrabold">
                {chapterModal.isNew ? 'Tambah Bab Panduan Baru' : 'Edit Bab Panduan Resmi'}
              </h3>
              <button
                type="button"
                onClick={() => setChapterModal(null)}
                aria-label="Tutup modal edit bab"
                className="w-8 h-8 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Judul Bab</label>
                <input
                  type="text"
                  maxLength={140}
                  value={chapterTitleDraft}
                  onChange={(e) => {
                    setChapterTitleDraft(e.target.value);
                    if (chapterFormError) setChapterFormError(null);
                  }}
                  placeholder="Misal: Scan Struk Belanja dengan Soraya"
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#102A43]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Label Akses Fitur</label>
                <div className="grid grid-cols-3 gap-2">
                  {GUIDE_BADGE_OPTIONS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setChapterBadgeDraft(b)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                        chapterBadgeDraft === b
                          ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-transparent text-white'
                          : 'bg-white dark:bg-[#232622] border-[#DCD5C5] dark:border-[#383C35] text-[#5E594F] dark:text-[#CFCAC0]'
                      }`}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Ringkasan Singkat</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={chapterSummaryDraft}
                  onChange={(e) => {
                    setChapterSummaryDraft(e.target.value);
                    if (chapterFormError) setChapterFormError(null);
                  }}
                  placeholder="Penjelasan ringkas fungsi bab ini..."
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Langkah Penggunaan (1 baris = 1 poin)
                </label>
                <textarea
                  rows={5}
                  value={chapterStepsDraft}
                  onChange={(e) => {
                    setChapterStepsDraft(e.target.value);
                    if (chapterFormError) setChapterFormError(null);
                  }}
                  placeholder={'Buka menu ...\nPilih dompet ...\nKlik simpan ...'}
                  className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/40"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">
                  Tips Penggunaan (opsional)
                </label>
                <input
                  type="text"
                  maxLength={450}
                  value={chapterTipDraft}
                  onChange={(e) => setChapterTipDraft(e.target.value)}
                  placeholder="Tips praktis agar hasil penggunaan makin maksimal..."
                  className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs focus:outline-none focus:ring-2 focus:ring-[#102A43]/40"
                />
              </div>

              {chapterFormError && (
                <p role="alert" className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8]">
                  {chapterFormError}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#EAE6DC] dark:border-[#2E312C]">
              <button
                type="button"
                disabled={savingGuide}
                onClick={() => setChapterModal(null)}
                className="h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingGuide}
                data-testid="guide-save-chapter-btn"
                className="h-11 rounded-2xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingGuide ? 'Menyimpan...' : 'Simpan & Sinkron'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* POP-UP MODAL: Confirm Delete Chapter (Developer Only) */}
      {canEditGuide && confirmDeleteChapter && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-6 shadow-2xl space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold">Hapus Bab Panduan Ini?</h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Bab &ldquo;{confirmDeleteChapter.title}&rdquo; akan dihapus dan langsung tersinkron ke Panduan Resmi &amp; PDF.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDeleteChapter(null)}
                className="h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingGuide}
                onClick={() => void handleExecuteDeleteChapter()}
                className="h-10 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POP-UP MODAL: Confirm Reset Guide (Developer Only) */}
      {canEditGuide && confirmResetGuide && (
        <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-6 shadow-2xl space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold">Reset Panduan ke Standar?</h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Seluruh bab dan pengantar Panduan Resmi akan dikembalikan ke isi bawaan awal.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmResetGuide(false)}
                className="h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={savingGuide}
                onClick={() => void handleResetGuide()}
                className="h-10 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Ya, Reset
              </button>
            </div>
          </div>
        </div>
      )}
      {/* POP-UP MODAL: Pratinjau Detail Capture Fitur (Pelanggan & Developer) */}
      {captureModal && (() => {
        const files = captureModal.chapter.captureFileNames || [];
        const safeIdx = Math.min(Math.max(0, captureModal.activeIndex), Math.max(0, files.length - 1));
        const activeFile = files[safeIdx];
        if (!activeFile) return null;
        const meta = getGuideCaptureMeta(activeFile);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
            role="dialog"
            aria-modal="true"
            data-testid="guide-capture-preview-modal"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setCaptureModal(null);
              }
            }}
          >
            <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4 sm:p-5 shadow-2xl space-y-3.5 text-[#1F1D18] dark:text-[#F3F1EB]">
              <div className="flex items-start justify-between gap-3 border-b border-[#EAE6DC] dark:border-[#2E312C] pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-extrabold text-[#102A43] dark:text-[#86EFAC]">
                    BAB {captureModal.chapter.number} · CAPTURE FITUR ({safeIdx + 1}/{files.length})
                  </p>
                  <h3 className="text-sm sm:text-base font-extrabold leading-snug truncate">
                    {meta.title}
                  </h3>
                  <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug">
                    {meta.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCaptureModal(null)}
                  aria-label="Tutup pratinjau capture"
                  className="w-8 h-8 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative rounded-2xl bg-[#F4F1EA] dark:bg-[#141613] border border-[#E6E1D6] dark:border-[#2E312C] p-3 flex items-center justify-center">
                {files.length > 1 && (
                  <button
                    type="button"
                    aria-label="Capture sebelumnya"
                    onClick={() =>
                      setCaptureModal({
                        chapter: captureModal.chapter,
                        activeIndex: (safeIdx - 1 + files.length) % files.length,
                      })
                    }
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#242722]/90 border border-[#DCD5C5] dark:border-[#383C35] shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                )}

                <img
                  src={meta.src}
                  alt={meta.title}
                  className="max-h-[55dvh] w-auto rounded-2xl border border-[#DED8C9] dark:border-[#343832] shadow-md object-contain"
                />

                {files.length > 1 && (
                  <button
                    type="button"
                    aria-label="Capture berikutnya"
                    onClick={() =>
                      setCaptureModal({
                        chapter: captureModal.chapter,
                        activeIndex: (safeIdx + 1) % files.length,
                      })
                    }
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 dark:bg-[#242722]/90 border border-[#DCD5C5] dark:border-[#383C35] shadow flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              {files.length > 1 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {files.map((fname, idx) => {
                    const itemMeta = getGuideCaptureMeta(fname);
                    const isActive = idx === safeIdx;
                    return (
                      <button
                        key={fname}
                        type="button"
                        onClick={() =>
                          setCaptureModal({
                            chapter: captureModal.chapter,
                            activeIndex: idx,
                          })
                        }
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-[#102A43] text-white'
                            : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#CFCAC0] hover:bg-[#EAE5D9]'
                        }`}
                      >
                        {idx + 1}. {itemMeta.title}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
