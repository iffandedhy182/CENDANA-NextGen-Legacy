import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Check,
  ChevronDown,
  Clock,
  Headset,
  HelpCircle,
  Loader2,
  MessageSquarePlus,
  Pencil,
  RotateCcw,
  Sparkles,
  SquarePen,
  Star,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AppReview,
  AppReviewVote,
  DevSupportConfig,
  ReviewSortMode,
} from '../types/kasbon';
import { auth } from '../services/firebase';
import {
  deleteAppReviewDoc,
  getLocalDevSupportConfig,
  saveDevSupportConfig,
  subscribeAppReviews,
  subscribeAppReviewVotes,
  subscribeDevSupportConfig,
  toggleHelpfulReviewVoteDoc,
  upsertAppReviewDoc,
} from '../services/kasbonStore';
import {
  computeReviewStats,
  DEFAULT_DEV_SUPPORT_CONFIG,
  formatReviewDateID,
  REVIEW_SORT_OPTIONS,
  sortAppReviews,
} from '../utils/reviewsAndSupport';
import { CustomerServiceView } from './CustomerServiceView';
import { APP_INFO } from '../config/appInfo';

interface RatingReviewsViewProps {
  currentUid: string;
  currentDisplayName: string;
  isDemoMode: boolean;
  isSuperuser: boolean;
  developerEmail: string;
  onBack: () => void;
  onOpenPrivacy: () => void;
  onNotify: (msg: string) => void;
}

const DEMO_REVIEWS_KEY = 'kasbon_demo_reviews_v1';
const DEMO_VOTES_KEY = 'kasbon_demo_review_votes_v1';

function loadDemoReviews(): AppReview[] {
  try {
    const raw = localStorage.getItem(DEMO_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadDemoVotes(): AppReviewVote[] {
  try {
    const raw = localStorage.getItem(DEMO_VOTES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const RatingReviewsView: React.FC<RatingReviewsViewProps> = ({
  currentUid,
  currentDisplayName,
  isDemoMode,
  isSuperuser,
  developerEmail,
  onBack,
  onOpenPrivacy,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState<'reviews' | 'dev_support' | 'cs_service'>('reviews');
  const [sortMode, setSortMode] = useState<ReviewSortMode>('newest');
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);
  const sortDropdownRef = useRef<HTMLDivElement | null>(null);
  const [reviews, setReviews] = useState<AppReview[]>(() =>
    isDemoMode ? loadDemoReviews() : []
  );
  const [votes, setVotes] = useState<AppReviewVote[]>(() =>
    isDemoMode ? loadDemoVotes() : []
  );
  const [loadingReviews, setLoadingReviews] = useState<boolean>(() => !isDemoMode);

  // Dev Support config (Firestore real-time)
  const [devSupport, setDevSupport] = useState<DevSupportConfig>(() =>
    getLocalDevSupportConfig()
  );
  const [editingDevSupport, setEditingDevSupport] = useState(false);
  const [devDraft, setDevDraft] = useState<Omit<DevSupportConfig, 'updatedBy' | 'updatedAt'>>({
    studioName: DEFAULT_DEV_SUPPORT_CONFIG.studioName,
    studioSubtitle: DEFAULT_DEV_SUPPORT_CONFIG.studioSubtitle,
    appTitle: DEFAULT_DEV_SUPPORT_CONFIG.appTitle,
    appDescription: DEFAULT_DEV_SUPPORT_CONFIG.appDescription,
    ctaLabel: DEFAULT_DEV_SUPPORT_CONFIG.ctaLabel,
    ctaUrl: DEFAULT_DEV_SUPPORT_CONFIG.ctaUrl,
    privacyLabel: DEFAULT_DEV_SUPPORT_CONFIG.privacyLabel,
    supportEmail: DEFAULT_DEV_SUPPORT_CONFIG.supportEmail,
    copyrightText: DEFAULT_DEV_SUPPORT_CONFIG.copyrightText,
  });
  const [savingDevSupport, setSavingDevSupport] = useState(false);
  const [devSupportError, setDevSupportError] = useState<string | null>(null);

  // Write / Edit Review Modal state
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftRating, setDraftRating] = useState<number>(5);
  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftComment, setDraftComment] = useState<string>('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  // Action states
  const [votingReviewId, setVotingReviewId] = useState<string | null>(null);
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);

  useEffect(() => {
    const unsubDev = subscribeDevSupportConfig((cfg) => {
      setDevSupport(cfg);
    });
    return () => unsubDev();
  }, []);

  useEffect(() => {
    if (!sortDropdownOpen) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        sortDropdownRef.current &&
        !sortDropdownRef.current.contains(event.target as Node)
      ) {
        setSortDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSortDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortDropdownOpen]);

  useEffect(() => {
    if (isDemoMode || !auth.currentUser) {
      setReviews(loadDemoReviews());
      setVotes(loadDemoVotes());
      setLoadingReviews(false);
      return;
    }

    setLoadingReviews(true);
    const unsubReviews = subscribeAppReviews(
      (items) => {
        setReviews(items);
        setLoadingReviews(false);
      },
      () => {
        setLoadingReviews(false);
      }
    );
    const unsubVotes = subscribeAppReviewVotes(
      (items) => {
        setVotes(items);
      },
      () => {
        // Error surfaced cleanly via handleFirestoreError
      }
    );

    return () => {
      unsubReviews();
      unsubVotes();
    };
  }, [isDemoMode, currentUid]);

  const myReview = useMemo(
    () => reviews.find((r) => r.authorUid === currentUid || r.id === currentUid) ?? null,
    [reviews, currentUid]
  );

  const { helpfulCountsByReviewId, myHelpfulReviewIds } = useMemo(() => {
    const counts: Record<string, number> = {};
    const mine = new Set<string>();
    for (const v of votes) {
      if (!v.isHelpful || !v.reviewId) continue;
      counts[v.reviewId] = (counts[v.reviewId] || 0) + 1;
      if (v.voterUid === currentUid) {
        mine.add(v.reviewId);
      }
    }
    return { helpfulCountsByReviewId: counts, myHelpfulReviewIds: mine };
  }, [votes, currentUid]);

  const stats = useMemo(() => computeReviewStats(reviews), [reviews]);

  const sortedReviews = useMemo(
    () => sortAppReviews(reviews, helpfulCountsByReviewId, sortMode),
    [reviews, helpfulCountsByReviewId, sortMode]
  );

  const openComposerWithRating = (presetRating?: number) => {
    const initialRating =
      typeof presetRating === 'number'
        ? Math.min(5, Math.max(1, presetRating))
        : myReview?.rating || 5;
    setDraftRating(initialRating);
    setDraftTitle(myReview?.title || '');
    setDraftComment(myReview?.comment || '');
    setReviewError(null);
    setComposerOpen(true);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = draftTitle.trim();
    const cleanComment = draftComment.trim();
    if (!cleanTitle) {
      setReviewError('Judul review wajib diisi.');
      return;
    }
    if (!cleanComment) {
      setReviewError('Komentar review wajib diisi.');
      return;
    }

    setSavingReview(true);
    setReviewError(null);
    try {
      if (isDemoMode || !auth.currentUser) {
        const now = Date.now();
        const existingIdx = reviews.findIndex((r) => r.id === currentUid);
        const nextList = [...reviews];
        const nextItem: AppReview = {
          id: currentUid,
          authorUid: currentUid,
          authorName: currentDisplayName || 'Pengguna Demo',
          rating: draftRating,
          title: cleanTitle.slice(0, 80),
          comment: cleanComment.slice(0, 600),
          isPublic: true,
          createdAtMs: existingIdx >= 0 ? nextList[existingIdx].createdAtMs : now,
          updatedAtMs: now,
        };
        if (existingIdx >= 0) {
          nextList[existingIdx] = nextItem;
        } else {
          nextList.unshift(nextItem);
        }
        setReviews(nextList);
        try {
          localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(nextList));
        } catch {
          // ignore storage error
        }
        setComposerOpen(false);
        onNotify(myReview ? 'Review demo diperbarui!' : 'Terima kasih atas rating & review-mu!');
        return;
      }

      await upsertAppReviewDoc(currentUid, {
        authorName: currentDisplayName || 'Pengguna CENDANA',
        rating: draftRating,
        title: cleanTitle,
        comment: cleanComment,
      });
      setComposerOpen(false);
      onNotify(
        myReview
          ? 'Rating & review Anda berhasil diperbarui.'
          : 'Terima kasih! Rating & review Anda telah diterbitkan.'
      );
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Gagal menyimpan review. Coba lagi ya.'
      );
    } finally {
      setSavingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    setDeletingReviewId(reviewId);
    try {
      if (isDemoMode || !auth.currentUser) {
        const nextList = reviews.filter((r) => r.id !== reviewId);
        const nextVotes = votes.filter((v) => v.reviewId !== reviewId);
        setReviews(nextList);
        setVotes(nextVotes);
        try {
          localStorage.setItem(DEMO_REVIEWS_KEY, JSON.stringify(nextList));
          localStorage.setItem(DEMO_VOTES_KEY, JSON.stringify(nextVotes));
        } catch {
          // ignore
        }
        onNotify('Review berhasil dihapus.');
        return;
      }

      await deleteAppReviewDoc(reviewId);
      onNotify('Review berhasil dihapus.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus review.');
    } finally {
      setDeletingReviewId(null);
    }
  };

  const handleToggleHelpful = async (reviewId: string) => {
    if (votingReviewId === reviewId) return;
    const currentlyHelpful = myHelpfulReviewIds.has(reviewId);
    setVotingReviewId(reviewId);
    try {
      if (isDemoMode || !auth.currentUser) {
        const voteId = `${reviewId}_${currentUid}`;
        const nextVotes = currentlyHelpful
          ? votes.filter((v) => v.id !== voteId)
          : [...votes, { id: voteId, reviewId, voterUid: currentUid, isHelpful: true }];
        setVotes(nextVotes);
        try {
          localStorage.setItem(DEMO_VOTES_KEY, JSON.stringify(nextVotes));
        } catch {
          // ignore
        }
        return;
      }

      await toggleHelpfulReviewVoteDoc(reviewId, currentUid, currentlyHelpful);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses suara Membantu.');
    } finally {
      setVotingReviewId(null);
    }
  };

  const openDevSupportEditor = () => {
    setDevDraft({
      studioName: devSupport.studioName,
      studioSubtitle: devSupport.studioSubtitle,
      appTitle: devSupport.appTitle,
      appDescription: devSupport.appDescription,
      ctaLabel: devSupport.ctaLabel,
      ctaUrl: devSupport.ctaUrl,
      privacyLabel: devSupport.privacyLabel,
      supportEmail: devSupport.supportEmail,
      copyrightText: devSupport.copyrightText,
    });
    setDevSupportError(null);
    setEditingDevSupport(true);
  };

  const handleSaveDevSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devDraft.studioName.trim() || !devDraft.appTitle.trim() || !devDraft.appDescription.trim()) {
      setDevSupportError('Nama studio, judul aplikasi, dan deskripsi wajib diisi.');
      return;
    }
    if (!/^https:\/\/.+$/i.test(devDraft.ctaUrl.trim())) {
      setDevSupportError('URL tombol CTA harus diawali dengan https://');
      return;
    }
    if (!devDraft.supportEmail.trim() || !devDraft.supportEmail.includes('@')) {
      setDevSupportError('Email dukungan pengembang harus valid.');
      return;
    }

    setSavingDevSupport(true);
    setDevSupportError(null);
    try {
      await saveDevSupportConfig(devDraft, developerEmail);
      setEditingDevSupport(false);
      onNotify('Tampilan Dev. Support berhasil diperbarui real-time untuk seluruh pengguna.');
    } catch (err) {
      setDevSupportError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengaturan Dev. Support.'
      );
    } finally {
      setSavingDevSupport(false);
    }
  };

  // --- SUB-VIEW: LAYANAN CS ---
  if (viewMode === 'cs_service') {
    return (
      <CustomerServiceView
        onBack={() => setViewMode('dev_support')}
        backLabel="Dev. Support"
        onOpenPrivacy={onOpenPrivacy}
        onNotify={onNotify}
      />
    );
  }

  // --- SUB-VIEW: DEV. SUPPORT (Matching Reference Photo Layout + Developer Editable) ---
  if (viewMode === 'dev_support') {
    return (
      <div className="space-y-5 max-w-[680px] mx-auto" data-testid="dev-support-view">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingDevSupport(false);
              setViewMode('reviews');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Rating &amp; Reviews</span>
          </button>

          {isSuperuser && !editingDevSupport && (
            <button
              type="button"
              onClick={openDevSupportEditor}
              data-testid="edit-dev-support-btn"
              className="h-9 px-3.5 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Dev. Support</span>
            </button>
          )}
        </div>

        {editingDevSupport && isSuperuser ? (
          <form
            onSubmit={handleSaveDevSupport}
            data-testid="dev-support-editor-form"
            className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-[28px] p-5 sm:p-6 space-y-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Edit Halaman Dev. Support
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Perubahan langsung tersinkronisasi real-time ke seluruh pengguna CENDANA.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingDevSupport(false)}
                disabled={savingDevSupport}
                aria-label="Tutup editor Dev. Support"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#4A463E] dark:text-[#CFCAC0] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  Nama Studio / Pengembang
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={devDraft.studioName}
                  onChange={(e) => setDevDraft((p) => ({ ...p, studioName: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  Email Dukungan
                </label>
                <input
                  type="email"
                  maxLength={200}
                  value={devDraft.supportEmail}
                  onChange={(e) => setDevDraft((p) => ({ ...p, supportEmail: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                Subjudul Studio
              </label>
              <input
                type="text"
                maxLength={220}
                value={devDraft.studioSubtitle}
                onChange={(e) => setDevDraft((p) => ({ ...p, studioSubtitle: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                Judul Kartu Aplikasi
              </label>
              <input
                type="text"
                maxLength={120}
                value={devDraft.appTitle}
                onChange={(e) => setDevDraft((p) => ({ ...p, appTitle: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4]">
                  Deskripsi Aplikasi
                </label>
                <span className="text-[10px] font-num text-[#7A7468]">
                  {devDraft.appDescription.length}/900
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={900}
                value={devDraft.appDescription}
                onChange={(e) => setDevDraft((p) => ({ ...p, appDescription: e.target.value }))}
                className="w-full p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  Teks Tombol Utama (Layanan CS)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={devDraft.ctaLabel}
                  onChange={(e) => setDevDraft((p) => ({ ...p, ctaLabel: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  URL Tujuan Tombol (https://)
                </label>
                <input
                  type="url"
                  maxLength={300}
                  value={devDraft.ctaUrl}
                  onChange={(e) => setDevDraft((p) => ({ ...p, ctaUrl: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  Label Link Kebijakan Privasi
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={devDraft.privacyLabel}
                  onChange={(e) => setDevDraft((p) => ({ ...p, privacyLabel: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#B5B0A4] mb-1">
                  Teks Hak Cipta
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={devDraft.copyrightText}
                  onChange={(e) => setDevDraft((p) => ({ ...p, copyrightText: e.target.value }))}
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>
            </div>

            {devSupportError && (
              <p className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] px-3 py-2 rounded-xl">
                {devSupportError}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingDevSupport}
                onClick={() =>
                  setDevDraft({
                    studioName: DEFAULT_DEV_SUPPORT_CONFIG.studioName,
                    studioSubtitle: DEFAULT_DEV_SUPPORT_CONFIG.studioSubtitle,
                    appTitle: DEFAULT_DEV_SUPPORT_CONFIG.appTitle,
                    appDescription: DEFAULT_DEV_SUPPORT_CONFIG.appDescription,
                    ctaLabel: DEFAULT_DEV_SUPPORT_CONFIG.ctaLabel,
                    ctaUrl: DEFAULT_DEV_SUPPORT_CONFIG.ctaUrl,
                    privacyLabel: DEFAULT_DEV_SUPPORT_CONFIG.privacyLabel,
                    supportEmail: DEFAULT_DEV_SUPPORT_CONFIG.supportEmail,
                    copyrightText: DEFAULT_DEV_SUPPORT_CONFIG.copyrightText,
                  })
                }
                className="h-10 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold text-[#4A463E] dark:text-[#CFCAC0] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Default</span>
              </button>
              <button
                type="button"
                disabled={savingDevSupport}
                onClick={() => setEditingDevSupport(false)}
                className="h-10 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingDevSupport}
                data-testid="save-dev-support-btn"
                className="h-10 px-4 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingDevSupport ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Check className="w-3.5 h-3.5" />
                )}
                <span>{savingDevSupport ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="bg-white dark:bg-[#191614] border border-[#EAE6DC] dark:border-[#342E28] rounded-[28px] p-6 sm:p-8 space-y-6 shadow-sm">
            {/* Studio Title & Subtitle */}
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F7F3EE]">
                {devSupport.studioName}
              </h1>
              <p className="text-sm sm:text-base text-[#6B665B] dark:text-[#C5BEB6] leading-relaxed">
                {devSupport.studioSubtitle}
              </p>
            </div>

            {/* Highlighted App Showcase Card (Matching Reference Screenshot) */}
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#1F1B18] border border-[#E4DEC9] dark:border-[#3D352E] p-5 sm:p-6 space-y-4">
              <div className="space-y-2">
                <h2 className="text-lg sm:text-xl font-extrabold text-[#1F1D18] dark:text-[#F7F3EE]">
                  {devSupport.appTitle}
                </h2>
                <p className="text-sm text-[#4A463E] dark:text-[#D5CFC7] leading-relaxed whitespace-pre-line">
                  {devSupport.appDescription}
                </p>
              </div>

              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setViewMode('cs_service')}
                  data-testid="dev-support-cs-btn"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#E08A44] dark:hover:bg-[#CE7A36] text-white text-sm font-extrabold transition-colors shadow-xs cursor-pointer"
                >
                  <Headset className="w-4 h-4 shrink-0" />
                  <span>
                    {!devSupport.ctaLabel ||
                    devSupport.ctaLabel.trim() === 'Kunjungi Website KasBon' ||
                    devSupport.ctaLabel.trim() === 'Kunjungi Website CENDANA'
                      ? 'Layanan CS'
                      : devSupport.ctaLabel}
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>

            {/* Footer Divider + Links + Copyright */}
            <div className="pt-4 border-t border-[#EFECE4] dark:border-[#342E28] space-y-2.5 text-sm">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="font-semibold underline underline-offset-4 text-[#102A43] dark:text-[#E08A44] hover:opacity-80 cursor-pointer"
                >
                  {devSupport.privacyLabel}
                </button>
                <a
                  href={`mailto:${devSupport.supportEmail}`}
                  className="font-semibold underline underline-offset-4 text-[#102A43] dark:text-[#E08A44] hover:opacity-80 break-all"
                >
                  {devSupport.supportEmail}
                </a>
              </div>
              <p className="text-xs sm:text-sm text-[#7A7468] dark:text-[#A9A197]">
                {devSupport.copyrightText}
              </p>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- MAIN VIEW: RATING & REVIEWS (v2.5.5, Indonesian, NO Learn More) ---
  return (
    <div className="space-y-5 max-w-[680px] mx-auto" data-testid="rating-reviews-view">
      {/* Top Bar: Back Button Only (No Learn More panel per request) */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Akun</span>
        </button>
      </div>

      {/* Main Rating Summary Card */}
      <section className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-[28px] p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Rating &amp; Reviews
          </h1>
          <span className="px-2.5 py-1 rounded-lg bg-[#FAF3DF] dark:bg-[#382E17] border border-[#E6D49A] dark:border-[#53421B] text-[11px] font-extrabold font-num text-[#8C6D1F] dark:text-[#FCD34D]">
            {APP_INFO.version}
          </span>
        </div>

        {/* Score & Star Distribution Bars */}
        <div className="flex items-center gap-5 sm:gap-7">
          <div className="shrink-0 text-center min-w-[82px]">
            <p
              data-testid="rating-average-score"
              className="text-[46px] sm:text-[52px] font-black font-num tracking-tight leading-none text-[#1F1D18] dark:text-[#F3F1EB]"
            >
              {stats.averageFormatted}
            </p>
            <p className="text-xs font-bold text-[#7A7468] dark:text-[#9A9589] mt-1">
              dari 5
            </p>
          </div>

          <div className="flex-1 min-w-0 space-y-1.5">
            {stats.distribution.map((row) => (
              <div key={row.stars} className="flex items-center gap-2">
                <div className="flex items-center justify-end gap-0.5 w-[52px] shrink-0">
                  {Array.from({ length: row.stars }).map((_, idx) => (
                    <Star
                      key={idx}
                      className="w-2.5 h-2.5 fill-[#C8AD7F] text-[#C8AD7F] dark:fill-[#E2BC59] dark:text-[#E2BC59]"
                    />
                  ))}
                </div>
                <div className="flex-1 h-1.5 rounded-full bg-[#EFECE4] dark:bg-[#2C302A] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#102A43] dark:bg-[#C8AD7F] transition-all duration-300"
                    style={{ width: `${row.percent}%` }}
                  />
                </div>
              </div>
            ))}
            <p
              data-testid="rating-total-count"
              className="text-right text-xs font-bold text-[#7A7468] dark:text-[#9A9589] font-num pt-0.5"
            >
              {stats.total} Rating
            </p>
          </div>
        </div>

        {/* Interactive Tap-to-Rate Row */}
        <div className="pt-4 border-t border-[#EFECE4] dark:border-[#2B2E29] text-center space-y-2.5">
          <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
            {myReview
              ? `Rating Anda (${myReview.rating}/5) · Ketuk untuk ubah`
              : 'Ketuk untuk Beri Rating'}
          </p>
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {[1, 2, 3, 4, 5].map((starValue) => {
              const active = (myReview?.rating || 0) >= starValue;
              return (
                <button
                  key={starValue}
                  type="button"
                  data-testid={`tap-rate-star-${starValue}`}
                  onClick={() => openComposerWithRating(starValue)}
                  aria-label={`Beri rating ${starValue} bintang`}
                  className="p-1 rounded-xl hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-7 h-7 sm:w-8 sm:h-8 transition-colors ${
                      active
                        ? 'fill-[#C8AD7F] text-[#C8AD7F] dark:fill-[#E2BC59] dark:text-[#E2BC59]'
                        : 'text-[#102A43] dark:text-[#E2BC59] stroke-[1.75]'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Two Action Buttons: Tulis Review & Dev. Support */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => openComposerWithRating()}
            data-testid="write-review-btn"
            className="h-11 px-3 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342D] border border-[#E5E0D3] dark:border-[#343832] text-xs sm:text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <SquarePen className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
            <span>{myReview ? 'Edit Review' : 'Tulis Review'}</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode('dev_support')}
            data-testid="dev-support-btn"
            className="h-11 px-3 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342D] border border-[#E5E0D3] dark:border-[#343832] text-xs sm:text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
            <span>Dev. Support</span>
          </button>
        </div>
      </section>

      {/* Sort Selector Row (Default: Terbaru) */}
      <div className="flex items-center justify-between gap-3 px-1">
        <p className="text-xs font-bold text-[#7A7468] dark:text-[#9A9589]">
          {reviews.length} Komentar Ulasan
        </p>

        <div ref={sortDropdownRef} className="relative">
          {(() => {
            const activeMeta: Record<
              ReviewSortMode,
              {
                label: string;
                icon: React.ReactNode;
                triggerClass: string;
                badgeClass: string;
              }
            > = {
              newest: {
                label: 'Terbaru',
                icon: <Clock className="w-3.5 h-3.5" />,
                triggerClass:
                  'bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5]',
                badgeClass:
                  'bg-[#102A43] text-[#E2BC59] dark:bg-[#2A5B3A] dark:text-[#F6DC88]',
              },
              most_helpful: {
                label: 'Paling membantu',
                icon: <ThumbsUp className="w-3.5 h-3.5" />,
                triggerClass:
                  'bg-gradient-to-r from-[#E4F5F0] via-[#F3FBF8] to-[#ECF6EE] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border-[#A9DDD0] dark:border-[#2E5D52] text-[#102A43] dark:text-[#E8EDF5]',
                badgeClass:
                  'bg-[#146853] text-white dark:bg-[#1E7E66] dark:text-white',
              },
              most_positive: {
                label: 'Paling menguntungkan / positif',
                icon: <Sparkles className="w-3.5 h-3.5" />,
                triggerClass:
                  'bg-gradient-to-r from-[#FDF3D7] via-[#FFF9EB] to-[#EFF7E8] dark:from-[#362B12] dark:via-[#2B2516] dark:to-[#1E2E22] border-[#E8CC7D] dark:border-[#6A5521] text-[#8B620D] dark:text-[#F3D177]',
                badgeClass:
                  'bg-[#C8AD7F] text-white dark:bg-[#C8AD7F] dark:text-[#1A1812]',
              },
              most_critical: {
                label: 'Paling kritis',
                icon: <AlertCircle className="w-3.5 h-3.5" />,
                triggerClass:
                  'bg-gradient-to-r from-[#FCECE9] via-[#FFF7F5] to-[#FAF3DF] dark:from-[#381F1B] dark:via-[#2C1E1C] dark:to-[#292318] border-[#E7BEB6] dark:border-[#6B3A33] text-[#934237] dark:text-[#F8AFA6]',
                badgeClass:
                  'bg-[#A44A3F] text-white dark:bg-[#B8574B] dark:text-white',
              },
            };

            const currentTrigger = activeMeta[sortMode];

            const optionStyles: Record<
              ReviewSortMode,
              {
                hint: string;
                icon: React.ReactNode;
                idleBadge: string;
                idleHover: string;
                activeCard: string;
                activeBadge: string;
              }
            > = {
              newest: {
                hint: 'Tampilkan ulasan terbaru lebih dulu',
                icon: <Clock className="w-4 h-4" />,
                idleBadge:
                  'bg-[#E1F2E6] text-[#14532D] dark:bg-[#1C3825] dark:text-[#86EFAC]',
                idleHover:
                  'hover:bg-[#EEF8F0] dark:hover:bg-[#213326]/80',
                activeCard:
                  'bg-gradient-to-r from-[#081B2C] via-[#1C5138] to-[#102A43] text-white shadow-md shadow-[#081B2C]/20',
                activeBadge: 'bg-white/20 text-[#F4D57A]',
              },
              most_helpful: {
                hint: 'Berdasarkan voting terbanyak pengguna',
                icon: <ThumbsUp className="w-4 h-4" />,
                idleBadge:
                  'bg-[#DCF4ED] text-[#0F6B56] dark:bg-[#17362E] dark:text-[#5EEAD4]',
                idleHover:
                  'hover:bg-[#EAF8F4] dark:hover:bg-[#1B322C]/80',
                activeCard:
                  'bg-gradient-to-r from-[#102A43] via-[#102A43] to-[#102A43] text-white shadow-md shadow-[#102A43]/20',
                activeBadge: 'bg-white/20 text-white',
              },
              most_positive: {
                hint: 'Rating bintang tertinggi ke terendah',
                icon: <Sparkles className="w-4 h-4" />,
                idleBadge:
                  'bg-[#FBF0CF] text-[#996B0F] dark:bg-[#3A2C11] dark:text-[#F3D177]',
                idleHover:
                  'hover:bg-[#FDF6E1] dark:hover:bg-[#322815]/80',
                activeCard:
                  'bg-gradient-to-r from-[#B38117] via-[#C8AD7F] to-[#D6AC3E] text-white shadow-md shadow-[#C8AD7F]/25',
                activeBadge: 'bg-white/25 text-white',
              },
              most_critical: {
                hint: 'Ulasan & masukan bintang terendah dulu',
                icon: <AlertCircle className="w-4 h-4" />,
                idleBadge:
                  'bg-[#FBEAE6] text-[#9D4A3F] dark:bg-[#3A1E1B] dark:text-[#FDA49A]',
                idleHover:
                  'hover:bg-[#FDF1EE] dark:hover:bg-[#33201E]/80',
                activeCard:
                  'bg-gradient-to-r from-[#934237] via-[#A94E42] to-[#BE5D50] text-white shadow-md shadow-[#934237]/20',
                activeBadge: 'bg-white/20 text-white',
              },
            };

            return (
              <>
                <button
                  type="button"
                  aria-label="Urutkan review berdasarkan"
                  aria-haspopup="listbox"
                  aria-expanded={sortDropdownOpen}
                  data-testid="review-sort-select"
                  onClick={() => setSortDropdownOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-2xl border text-xs sm:text-sm font-extrabold shadow-sm transition-all cursor-pointer active:scale-[0.98] ${currentTrigger.triggerClass}`}
                >
                  <span
                    className={`w-6 h-6 rounded-xl inline-flex items-center justify-center shrink-0 ${currentTrigger.badgeClass}`}
                  >
                    {currentTrigger.icon}
                  </span>
                  <span className="max-w-[165px] sm:max-w-none truncate">
                    {currentTrigger.label}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                      sortDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {sortDropdownOpen && (
                  <div
                    role="listbox"
                    aria-label="Pilihan urutan ulasan"
                    data-testid="review-sort-menu"
                    className="absolute right-0 mt-2 w-72 sm:w-80 z-30 rounded-3xl p-2 bg-gradient-to-br from-[#F3FAF4] via-[#FFFDF6] to-[#FCF2D8] dark:from-[#16241B] dark:via-[#1B1E1A] dark:to-[#292213] border-2 border-[#C5DFCC] dark:border-[#395541] shadow-[0_20px_44px_-12px_rgba(12,63,44,0.28)] dark:shadow-[0_20px_44px_-12px_rgba(0,0,0,0.65)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between px-2.5 pt-1 pb-1.5 border-b border-[#E0EAD9] dark:border-[#2F3B31]">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#102A43] dark:text-[#E2BC59]">
                        <ArrowUpDown className="w-3.5 h-3.5" />
                        Urutkan Ulasan
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#E5F2E8] dark:bg-[#243929] text-[#102A43] dark:text-[#86EFAC]">
                        CENDANA Sort
                      </span>
                    </div>

                    <div className="space-y-1">
                      {REVIEW_SORT_OPTIONS.map((opt) => {
                        const isSelected = sortMode === opt.value;
                        const style = optionStyles[opt.value];
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            data-testid={`review-sort-option-${opt.value}`}
                            onClick={() => {
                              setSortMode(opt.value);
                              setSortDropdownOpen(false);
                            }}
                            className={`w-full text-left rounded-2xl px-2.5 py-2 flex items-center gap-2.5 transition-all cursor-pointer ${
                              isSelected
                                ? style.activeCard
                                : `text-[#1F1D18] dark:text-[#F3F1EB] ${style.idleHover}`
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-xl inline-flex items-center justify-center shrink-0 ${
                                isSelected ? style.activeBadge : style.idleBadge
                              }`}
                            >
                              {style.icon}
                            </span>

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold leading-tight truncate">
                                {opt.label}
                              </p>
                              <p
                                className={`text-[10px] mt-0.5 leading-snug ${
                                  isSelected
                                    ? 'text-white/85'
                                    : 'text-[#7A7468] dark:text-[#9A9589]'
                                }`}
                              >
                                {style.hint}
                              </p>
                            </div>

                            {isSelected && (
                              <span className="w-5 h-5 rounded-full bg-white/25 text-white inline-flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      </div>

      {/* Reviews List */}
      {loadingReviews ? (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-2">
          <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#102A43] dark:text-[#E2BC59]" />
          <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
            Memuat rating &amp; review pelanggan...
          </p>
        </div>
      ) : sortedReviews.length === 0 ? (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-3">
          <span className="w-12 h-12 rounded-2xl bg-[#FAF3DF] dark:bg-[#2E2614] text-[#C8AD7F] flex items-center justify-center mx-auto">
            <MessageSquarePlus className="w-6 h-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum Ada Review Pelanggan
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589] max-w-sm mx-auto leading-relaxed">
              Jadilah yang pertama memberikan rating bintang dan ulasan untuk membantu pengembangan CENDANA!
            </p>
          </div>
          <button
            type="button"
            onClick={() => openComposerWithRating(5)}
            className="px-4 py-2 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold cursor-pointer"
          >
            Tulis Review Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-3" data-testid="reviews-list">
          {sortedReviews.map((rev) => {
            const helpfulCount = helpfulCountsByReviewId[rev.id] || 0;
            const iVotedHelpful = myHelpfulReviewIds.has(rev.id);
            const isAuthor = rev.authorUid === currentUid;
            const canDelete = isAuthor || isSuperuser;

            return (
              <article
                key={rev.id}
                data-testid={`review-card-${rev.id}`}
                className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-4 sm:p-5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                      {rev.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#7A7468] dark:text-[#9A9589]">
                      <span
                        className="inline-flex items-center gap-0.5"
                        aria-label={`${rev.rating} dari 5 bintang`}
                      >
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'fill-[#C8AD7F] text-[#C8AD7F] dark:fill-[#E2BC59] dark:text-[#E2BC59]'
                                : 'text-[#D6D0C4] dark:text-[#3A3E38]'
                            }`}
                          />
                        ))}
                      </span>
                      <span className="font-num">{formatReviewDateID(rev.createdAtMs)}</span>
                      <span>·</span>
                      <span className="font-semibold text-[#4A463E] dark:text-[#CFCAC0]">
                        {rev.authorName}
                      </span>
                      {isAuthor && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[#EAF3EC] dark:bg-[#1C3222] text-[#102A43] dark:text-[#86EFAC] text-[10px] font-extrabold">
                          Ulasan Anda
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[#3F3B33] dark:text-[#D9D4C9] leading-relaxed whitespace-pre-line break-words">
                  {rev.comment}
                </p>

                <div className="pt-2 border-t border-[#F2EFE8] dark:border-[#272A25] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={votingReviewId === rev.id}
                    onClick={() => void handleToggleHelpful(rev.id)}
                    data-testid={`helpful-btn-${rev.id}`}
                    className={`h-8 px-3 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer disabled:opacity-50 ${
                      iVotedHelpful
                        ? 'bg-[#EAF3EC] dark:bg-[#1C3222] border-[#96CFA5] dark:border-[#2E6B3E] text-[#0E4A2E] dark:text-[#86EFAC]'
                        : 'bg-[#FAF8F4] dark:bg-[#232622] border-[#E6E1D6] dark:border-[#323630] text-[#5E594F] dark:text-[#B5B0A4] hover:border-[#C8AD7F]'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Membantu{helpfulCount > 0 ? ` (${helpfulCount})` : ''}</span>
                  </button>

                  {(isAuthor || canDelete) && (
                    <div className="flex items-center gap-1.5">
                      {isAuthor && (
                        <button
                          type="button"
                          onClick={() => openComposerWithRating(rev.rating)}
                          className="h-8 px-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center gap-1 hover:bg-[#EAE5D9] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          disabled={deletingReviewId === rev.id}
                          onClick={() => void handleDeleteReview(rev.id)}
                          className="h-8 px-2.5 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] text-[11px] font-bold text-[#9A3A31] dark:text-[#F5B0A8] inline-flex items-center gap-1 hover:opacity-90 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Write / Edit Review Modal */}
      {composerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-composer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingReview) {
              setComposerOpen(false);
            }
          }}
        >
          <form
            onSubmit={handleSaveReview}
            data-testid="review-composer-modal"
            className="w-full max-w-[440px] max-h-[88dvh] overflow-y-auto rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 shadow-2xl space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="review-composer-title" className="text-base sm:text-lg font-extrabold">
                  {myReview ? 'Edit Rating & Review' : 'Tulis Rating & Review'}
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Bagikan pengalamanmu memakai CENDANA sebagai{' '}
                  <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">
                    {currentDisplayName || 'Pengguna CENDANA'}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={savingReview}
                onClick={() => setComposerOpen(false)}
                aria-label="Tutup form tulis review"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Interactive Star Selector */}
            <div className="rounded-2xl bg-[#FAF6EC] dark:bg-[#232018] border border-[#E6D9B5] dark:border-[#3D3521] p-3.5 text-center space-y-2">
              <p className="text-xs font-bold text-[#6B665B] dark:text-[#CFCAC0]">
                Pilih Bintang ({draftRating}/5)
              </p>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setDraftRating(s)}
                    aria-label={`Pilih ${s} bintang`}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        s <= draftRating
                          ? 'fill-[#C8AD7F] text-[#C8AD7F] dark:fill-[#E2BC59] dark:text-[#E2BC59]'
                          : 'text-[#CFC9BC] dark:text-[#454842]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="review-title-input"
                  className="text-xs font-bold text-[#4A463E] dark:text-[#CFCAC0]"
                >
                  Judul Review
                </label>
                <span className="text-[10px] font-num text-[#7A7468]">
                  {draftTitle.length}/80
                </span>
              </div>
              <input
                id="review-title-input"
                data-testid="review-title-input"
                type="text"
                maxLength={80}
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  if (reviewError) setReviewError(null);
                }}
                placeholder="Contoh: Aplikasi keuangan paling praktis!"
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/40 dark:focus:ring-[#C8AD7F]/50"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label
                  htmlFor="review-comment-input"
                  className="text-xs font-bold text-[#4A463E] dark:text-[#CFCAC0]"
                >
                  Komentar / Ulasan
                </label>
                <span className="text-[10px] font-num text-[#7A7468]">
                  {draftComment.length}/600
                </span>
              </div>
              <textarea
                id="review-comment-input"
                data-testid="review-comment-input"
                rows={4}
                maxLength={600}
                value={draftComment}
                onChange={(e) => {
                  setDraftComment(e.target.value);
                  if (reviewError) setReviewError(null);
                }}
                placeholder="Ceritakan fitur favoritmu atau masukan agar CENDANA makin oke..."
                className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/40 dark:focus:ring-[#C8AD7F]/50 resize-y"
              />
            </div>

            {reviewError && (
              <p
                role="alert"
                className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] px-3 py-2 rounded-xl"
              >
                {reviewError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={savingReview}
                onClick={() => setComposerOpen(false)}
                className="h-11 px-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingReview || !draftTitle.trim() || !draftComment.trim()}
                data-testid="submit-review-btn"
                className="h-11 px-4 rounded-2xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {savingReview ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Check className="w-4 h-4" />
                )}
                <span>{savingReview ? 'Mengirim...' : myReview ? 'Simpan Review' : 'Kirim Review'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
