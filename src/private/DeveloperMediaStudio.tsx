import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Cloud,
  Copy,
  Download,
  Eye,
  Film,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Upload,
  Video,
} from 'lucide-react';
import type { AboutAppConfig } from '../utils/changelogConfig';
import type { FeatureStatusConfig } from '../utils/featureStatus';
import { APP_INFO } from '../config/appInfo';
import { buildSocialPromoCaptions } from '../utils/developerGuideData';
import {
  getLocalAboutAppConfig,
  getLocalFeatureStatusConfig,
  subscribeAboutAppConfig,
  subscribeFeatureStatusConfig,
} from '../services/kasbonStore';
import {
  buildLivePromoScenes,
  exportPromoVideoBlob,
  getExportCanvasDimensions,
  getSceneStartTimeSec,
  getTotalPromoDurationSec,
  loadPromoImageElement,
  preloadPromoScreenshots,
  renderPromoFrame,
  type PromoAspectRatio,
  type PromoRenderOptions,
  type PromoSceneSpec,
} from '../utils/promoVideoRenderer';
import { isSuperuserEmail } from '../utils/subscription';
import { UserGuideView } from '../components/UserGuideView';

interface DeveloperMediaStudioProps {
  mode: 'video' | 'guide';
  developerEmail?: string;
  onNotify: (msg: string) => void;
}

type SceneOverrideMap = Record<
  string,
  Partial<
    Pick<
      PromoSceneSpec,
      'headline' | 'subcopy' | 'sorayaDialogue' | 'screenshotUrl' | 'screenshotLabel'
    >
  >
>;

export const DeveloperMediaStudio: React.FC<DeveloperMediaStudioProps> = ({
  mode,
  developerEmail = '',
  onNotify,
}) => {
  // --- Real-Time Sync with Tentang Aplikasi & Status Layanan ---
  const [aboutConfig, setAboutConfig] = useState<AboutAppConfig>(() =>
    getLocalAboutAppConfig()
  );
  const [featureStatus, setFeatureStatus] = useState<FeatureStatusConfig>(() =>
    getLocalFeatureStatusConfig()
  );

  // --- Promo Video Studio state ---
  const [aspectRatio, setAspectRatio] = useState<PromoAspectRatio>('16:9');
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.25>(1);
  const [showInteractiveOverlays, setShowInteractiveOverlays] = useState(true);
  const [cartoonMode, setCartoonMode] = useState(true);
  const [sceneOverrides, setSceneOverrides] = useState<SceneOverrideMap>({});
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);
  const [isRendering, setIsRendering] = useState(false);
  const [renderPercent, setRenderPercent] = useState(0);
  const [renderSceneTitle, setRenderSceneTitle] = useState('');
  const [screenshotsLoadedTick, setScreenshotsLoadedTick] = useState(0);
  const [exportedVideo, setExportedVideo] = useState<{
    url: string;
    fileName: string;
    mimeType: string;
    aspectRatio: PromoAspectRatio;
  } | null>(null);
  const [copiedCaptionId, setCopiedCaptionId] = useState<string | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);
  const elapsedRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const exportedUrlRef = useRef<string | null>(null);

  // Real-time Firestore listeners for Tentang Aplikasi (Versi) & Status Layanan
  useEffect(() => {
    const unsubAbout = subscribeAboutAppConfig((syncedAbout) => {
      setAboutConfig(syncedAbout);
    });
    const unsubStatus = subscribeFeatureStatusConfig((syncedStatus) => {
      setFeatureStatus(syncedStatus);
    });
    return () => {
      unsubAbout();
      unsubStatus();
    };
  }, []);

  const liveVersion = aboutConfig.releases[0]?.version || APP_INFO.version;
  const latestReleaseSummary =
    aboutConfig.releases[0]?.summary || aboutConfig.releases[0]?.highlights?.[0] || '';
  const sorayaMaintenance = Boolean(featureStatus.aiAdvisorMaintenance);

  const liveScenes = useMemo(
    () =>
      buildLivePromoScenes({
        activeVersion: liveVersion,
        latestReleaseSummary,
        sorayaMaintenance,
        overrides: sceneOverrides,
      }),
    [liveVersion, latestReleaseSummary, sorayaMaintenance, sceneOverrides]
  );

  const totalDurationSec = useMemo(
    () => getTotalPromoDurationSec(liveScenes),
    [liveScenes]
  );

  const promoRenderOptions = useMemo<PromoRenderOptions>(
    () => ({
      activeVersion: liveVersion,
      latestReleaseSummary,
      sorayaMaintenance,
      showInteractiveOverlays,
      cartoonMode,
      scenes: liveScenes,
    }),
    [
      liveVersion,
      latestReleaseSummary,
      sorayaMaintenance,
      showInteractiveOverlays,
      cartoonMode,
      liveScenes,
    ]
  );

  const liveCaptions = useMemo(
    () => buildSocialPromoCaptions(liveVersion, latestReleaseSummary),
    [liveVersion, latestReleaseSummary]
  );

  // Preload genuine KasBon app screenshots for Promo Video Studio
  useEffect(() => {
    if (mode !== 'video') return;
    let active = true;
    void preloadPromoScreenshots(liveScenes).then(() => {
      if (active) setScreenshotsLoadedTick((t) => t + 1);
    });
    return () => {
      active = false;
    };
  }, [mode, liveScenes]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (exportedUrlRef.current) {
        URL.revokeObjectURL(exportedUrlRef.current);
      }
    };
  }, []);

  // Live preview animation loop
  useEffect(() => {
    if (mode !== 'video') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;

    const previewW = aspectRatio === '9:16' ? 540 : 960;
    const previewH = aspectRatio === '9:16' ? 960 : 540;
    canvas.width = previewW;
    canvas.height = previewH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSyncTs = 0;
    let lastSceneIdx = -1;

    const draw = (nowTs: number) => {
      const dt = Math.min(0.1, Math.max(0, (nowTs - lastTs) / 1000)) * playbackSpeed;
      lastTs = nowTs;
      if (isPlaying) {
        elapsedRef.current = (elapsedRef.current + dt) % totalDurationSec;
      }
      const timeline = renderPromoFrame(
        ctx,
        previewW,
        previewH,
        aspectRatio,
        elapsedRef.current,
        promoRenderOptions
      );

      if (timeline.sceneIndex !== lastSceneIdx) {
        lastSceneIdx = timeline.sceneIndex;
        setActiveSceneIdx(timeline.sceneIndex);
      }
      if (nowTs - lastUiSyncTs >= 100) {
        lastUiSyncTs = nowTs;
        setElapsedSec(elapsedRef.current);
      }

      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    const initialState = renderPromoFrame(
      ctx,
      previewW,
      previewH,
      aspectRatio,
      elapsedRef.current,
      promoRenderOptions
    );
    lastSceneIdx = initialState.sceneIndex;
    setActiveSceneIdx(initialState.sceneIndex);

    if (isPlaying) {
      rafId = requestAnimationFrame(draw);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [
    mode,
    aspectRatio,
    isPlaying,
    playbackSpeed,
    totalDurationSec,
    promoRenderOptions,
    screenshotsLoadedTick,
  ]);

  const drawCurrentPreviewFrame = (sec: number) => {
    const canvas = previewCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      const state = renderPromoFrame(
        ctx,
        canvas.width,
        canvas.height,
        aspectRatio,
        sec,
        promoRenderOptions
      );
      setActiveSceneIdx(state.sceneIndex);
    }
  };

  const handleSeekScene = (sceneIdx: number) => {
    const clampedIdx = Math.max(0, Math.min(liveScenes.length - 1, sceneIdx));
    const startSec = getSceneStartTimeSec(clampedIdx, liveScenes);
    elapsedRef.current = startSec + 0.05;
    setElapsedSec(elapsedRef.current);
    setActiveSceneIdx(clampedIdx);
    drawCurrentPreviewFrame(elapsedRef.current);
  };

  const handleScrubTimeline = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(totalDurationSec - 0.05, nextSec));
    elapsedRef.current = clamped;
    setElapsedSec(clamped);
    drawCurrentPreviewFrame(clamped);
  };

  const handleUploadRealScreenshot = (
    sceneId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('Pilih file gambar capture aplikasi asli (PNG / JPG / WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) return;
      void loadPromoImageElement(dataUrl).then(() => {
        setSceneOverrides((prev) => ({
          ...prev,
          [sceneId]: {
            ...prev[sceneId],
            screenshotUrl: dataUrl,
            screenshotLabel: 'Capture Asli Custom · Aplikasi CENDANA',
          },
        }));
        setScreenshotsLoadedTick((t) => t + 1);
        onNotify('Capture layar asli aplikasi diperbarui untuk adegan ini!');
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateSceneOverride = (
    sceneId: string,
    field: 'headline' | 'subcopy' | 'sorayaDialogue',
    value: string
  ) => {
    setSceneOverrides((prev) => ({
      ...prev,
      [sceneId]: {
        ...prev[sceneId],
        [field]: value,
      },
    }));
  };

  const handleResetSceneOverride = (sceneId: string) => {
    setSceneOverrides((prev) => {
      const next = { ...prev };
      delete next[sceneId];
      return next;
    });
    onNotify('Adegan dikembalikan ke capture asli bawaan & teks standar.');
  };

  const triggerDownload = (url: string, fileName: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleRenderAndDownload = async () => {
    if (isRendering) return;
    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsRendering(true);
    setRenderPercent(0);
    setRenderSceneTitle(liveScenes[0]?.title || 'Menyiapkan...');

    try {
      const res = await exportPromoVideoBlob({
        aspectRatio,
        options: promoRenderOptions,
        signal: controller.signal,
        onProgress: (percent, sceneTitle) => {
          setRenderPercent(percent);
          setRenderSceneTitle(sceneTitle);
        },
      });

      if (exportedUrlRef.current) {
        URL.revokeObjectURL(exportedUrlRef.current);
      }
      exportedUrlRef.current = res.url;
      setExportedVideo({
        url: res.url,
        fileName: res.fileName,
        mimeType: res.mimeType,
        aspectRatio,
      });
      triggerDownload(res.url, res.fileName);
      onNotify(`Video promosi ${res.fileName} (${liveVersion}) selesai dirender dan siap diunggah!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal merender video promosi.';
      onNotify(msg);
    } finally {
      abortControllerRef.current = null;
      setIsRendering(false);
    }
  };

  const handleCancelRender = () => {
    abortControllerRef.current?.abort();
  };

  const handleCopyCaption = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedCaptionId(id);
    onNotify('Caption promosi berhasil disalin!');
    window.setTimeout(() => {
      setCopiedCaptionId((prev) => (prev === id ? null : prev));
    }, 2000);
  };

  if (mode === 'video') {
    const activeScene = liveScenes[activeSceneIdx] || liveScenes[0];
    const dims = getExportCanvasDimensions(aspectRatio);
    const hasCustomOverride = Boolean(sceneOverrides[activeScene.id]);

    return (
      <div className="space-y-5" data-testid="developer-video-studio">
        {/* Studio Header & Format Switcher */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-extrabold text-[#8C6D1F] dark:text-[#E2BC59]">
                <span className="inline-flex items-center gap-1.5">
                  <Film className="w-4 h-4 shrink-0" />
                  <span>STUDIO VIDEO ANIME SORAYA · 100% CAPTURE ASLI APLIKASI</span>
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Animasi Komersial Soraya AI ({totalDurationSec} Detik HD · {liveVersion})
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                Video animasi iklan {dims.width} × {dims.height} px (30 fps) dibuka dengan <strong>Maskot Resmi Soraya AI</strong> lalu dilanjutkan karakter baru <strong>Soraya AI</strong> berdampingan dengan smartphone berisi {liveScenes.length} capture layar asli aplikasi CENDANA (<span className="font-mono font-bold">kstudioproject.com</span>).
              </p>
            </div>

            <div className="inline-flex items-center self-start sm:self-auto p-1 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] border border-[#E6E1D6] dark:border-[#323630] shrink-0">
              {(
                [
                  { id: '9:16', label: '9:16 Reels' },
                  { id: '16:9', label: '16:9 Lanskap' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isRendering}
                  onClick={() => setAspectRatio(opt.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-60 ${
                    aspectRatio === opt.id
                      ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white shadow-xs'
                      : 'text-[#5E594F] dark:text-[#C5C0B5] hover:text-[#1F1D18] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Real-Time Sync Status Banner */}
          <div className="rounded-2xl bg-[#FAF8F2] dark:bg-[#23251F] border border-[#E8E2D2] dark:border-[#34372E] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#4A463E] dark:text-[#CFCAC0]">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[#102A43] dark:text-[#86EFAC]">
                <Cloud className="w-3.5 h-3.5 shrink-0" />
                <span>Sinkron Real-Time · {liveVersion}</span>
              </span>
              <span className="inline-flex items-center gap-1 font-semibold">
                <Camera className="w-3.5 h-3.5 text-[#C8AD7F] shrink-0" />
                <span>{liveScenes.length} Capture Asli CENDANA</span>
              </span>
              <span
                className={`font-bold ${
                  sorayaMaintenance
                    ? 'text-[#B5891C] dark:text-[#F2D07B]'
                    : 'text-[#2E6A40] dark:text-[#7BC48B]'
                }`}
              >
                · Soraya: {sorayaMaintenance ? 'Sedang Maintenance' : 'Online'}
              </span>
            </div>
            <span className="text-[10px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              Otomatis mengikuti Riwayat Versi, Panduan &amp; Kebijakan
            </span>
          </div>

          {/* Interactive Live Canvas + Controls & Scene Editor */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <div className="lg:col-span-6 flex flex-col items-center justify-center rounded-2xl bg-[#101C14] border border-[#28382C] p-3 sm:p-4 space-y-3">
              {/* Clickable Interactive Stage */}
              <div
                role="button"
                tabIndex={0}
                aria-label={isPlaying ? 'Jeda pratinjau video' : 'Putar pratinjau video'}
                onClick={() => setIsPlaying((p) => !p)}
                onKeyDown={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    setIsPlaying((p) => !p);
                  }
                }}
                className={`relative group w-full flex items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-[#0B1710] cursor-pointer select-none ${
                  aspectRatio === '9:16' ? 'max-w-[270px] aspect-[9/16]' : 'aspect-[16/9]'
                }`}
              >
                <canvas
                  ref={previewCanvasRef}
                  className="w-full h-full object-contain block"
                />
                {!isPlaying && (
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center transition-opacity">
                    <div className="w-12 h-12 rounded-full bg-[#E6C76B] text-[#0C2115] flex items-center justify-center shadow-lg">
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Timeline Scrubber */}
              <div className="w-full space-y-1.5 px-1">
                <input
                  type="range"
                  min={0}
                  max={totalDurationSec}
                  step={0.1}
                  value={Math.min(totalDurationSec, elapsedSec)}
                  aria-label="Geser timeline video promosi"
                  onChange={(e) => handleScrubTimeline(Number(e.target.value))}
                  className="w-full h-1.5 rounded-full accent-[#E6C76B] bg-white/20 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-bold font-num text-[#E8D59B]">
                  <span>
                    Adegan {activeScene.index}/{liveScenes.length} · {activeScene.title}
                  </span>
                  <span>
                    {Math.min(totalDurationSec, elapsedSec).toFixed(1)}s / {totalDurationSec}s
                  </span>
                </div>
              </div>

              {/* Playback & Interactive Overlay Bar */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Adegan sebelumnya"
                    onClick={() =>
                      handleSeekScene(
                        activeSceneIdx > 0 ? activeSceneIdx - 1 : liveScenes.length - 1
                      )
                    }
                    className="w-8 h-8 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <SkipBack className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--founder-selected-surface)] border border-[var(--founder-border-hairline)] hover:bg-[var(--founder-hover-surface)] text-[var(--founder-ivory)] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Jeda' : 'Putar'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Adegan berikutnya"
                    onClick={() => handleSeekScene((activeSceneIdx + 1) % liveScenes.length)}
                    className="w-8 h-8 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Ulangi dari awal"
                    onClick={() => {
                      elapsedRef.current = 0;
                      setElapsedSec(0);
                      setIsPlaying(true);
                    }}
                    className="w-8 h-8 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPlaybackSpeed((s) => (s === 1 ? 1.25 : 1))}
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] text-[11px] font-extrabold font-num transition-colors cursor-pointer"
                    title="Kecepatan pratinjau"
                  >
                    {playbackSpeed}x
                  </button>
                  <button
                    type="button"
                    onClick={() => setCartoonMode((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      cartoonMode
                        ? 'bg-[#34D399] text-[#082214]'
                        : 'bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] text-[var(--founder-ivory-muted)] hover:bg-[var(--founder-hover-surface)] hover:text-[var(--founder-ivory)]'
                    }`}
                    title="Aktifkan/matikan mode anime komersial Soraya (Long U-Cut)"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Anime Soraya</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInteractiveOverlays((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      showInteractiveOverlays
                        ? 'bg-[#E6C76B] text-[#0C2115]'
                        : 'bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] text-[var(--founder-ivory-muted)] hover:bg-[var(--founder-hover-surface)] hover:text-[var(--founder-ivory)]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    <span>Spotlight</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Scene Details, Live Real-Capture Customizer & Visual Filmstrip */}
            <div className="lg:col-span-6 space-y-3">
              <div className="rounded-2xl bg-[#FAF8F2] dark:bg-[#23251F] border border-[#E8E2D2] dark:border-[#34372E] p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-[11px] font-extrabold text-[#8C6D1F] dark:text-[#E2BC59]">
                      ADEGAN {activeScene.index} DARI {liveScenes.length} · {activeScene.durationSec} DETIK · {activeScene.screenshotLabel}
                    </p>
                    <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {activeScene.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomizerOpen((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
                      customizerOpen
                        ? 'bg-[#102A43] text-white'
                        : 'bg-white dark:bg-[#181A17] border border-[#DFD9C8] dark:border-[#353932] text-[#4A463E] dark:text-[#CFCAC0] hover:border-[#C8AD7F]'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>{customizerOpen ? 'Tutup' : 'Sesuaikan'}</span>
                  </button>
                </div>
                <p className="text-xs text-[#4A463E] dark:text-[#CFCAC0] leading-relaxed italic">
                  &ldquo;{activeScene.sorayaDialogue}&rdquo;
                  <span className="not-italic text-[#8C6D1F] dark:text-[#E2BC59] font-bold">
                    {' '}— Sobat CENDANA: &ldquo;{activeScene.customerReaction}&rdquo;
                  </span>
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-bold text-[#102A43] dark:text-[#86EFAC]">
                  <span>Spotlight: {activeScene.tapHotspot.label}</span>
                  <span>·</span>
                  <span>{activeScene.callouts[0]}</span>
                  <span>·</span>
                  <span>{activeScene.callouts[1]}</span>
                </div>

                {/* Inline Real-Capture & Copy Customizer */}
                {customizerOpen && (
                  <div className="pt-2.5 mt-2 border-t border-[#E6DFCE] dark:border-[#34372E] space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#C5C0B5] mb-1">
                        Dialog Kartun Soraya (Adegan {activeScene.index})
                      </label>
                      <textarea
                        rows={2}
                        maxLength={150}
                        value={
                          sceneOverrides[activeScene.id]?.sorayaDialogue ??
                          activeScene.sorayaDialogue
                        }
                        onChange={(e) =>
                          handleUpdateSceneOverride(
                            activeScene.id,
                            'sorayaDialogue',
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#DCD5C5] dark:border-[#353932] text-xs font-medium text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#C5C0B5] mb-1">
                        Headline Adegan {activeScene.index}
                      </label>
                      <input
                        type="text"
                        maxLength={90}
                        value={sceneOverrides[activeScene.id]?.headline ?? activeScene.headline}
                        onChange={(e) =>
                          handleUpdateSceneOverride(activeScene.id, 'headline', e.target.value)
                        }
                        className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#181A17] border border-[#DCD5C5] dark:border-[#353932] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#5E594F] dark:text-[#C5C0B5] mb-1">
                        Subcopy Adegan {activeScene.index}
                      </label>
                      <textarea
                        rows={2}
                        maxLength={180}
                        value={sceneOverrides[activeScene.id]?.subcopy ?? activeScene.subcopy}
                        onChange={(e) =>
                          handleUpdateSceneOverride(activeScene.id, 'subcopy', e.target.value)
                        }
                        className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#DCD5C5] dark:border-[#353932] text-xs text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <input
                        ref={screenshotInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleUploadRealScreenshot(activeScene.id, e)}
                      />
                      <button
                        type="button"
                        onClick={() => screenshotInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#181A17] border border-[#DCD5C5] dark:border-[#353932] hover:border-[#C8AD7F] text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#C8AD7F]" />
                        <span>Ganti Capture Asli Aplikasi</span>
                      </button>
                      {hasCustomOverride && (
                        <button
                          type="button"
                          onClick={() => handleResetSceneOverride(activeScene.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] text-[#9A3A31] dark:text-[#F5B0A8] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset Adegan</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Interactive Visual Storyboard Filmstrip (Real App Screenshots) */}
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589]">
                  Storyboard Interaktif ({liveScenes.length} Capture Asli Aplikasi — Klik untuk Lompat Adegan):
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {liveScenes.map((sc, idx) => {
                    const isCurrent = idx === activeSceneIdx;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => handleSeekScene(idx)}
                        className={`text-left p-1.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                          isCurrent
                            ? 'bg-[#EAF3EC] dark:bg-[#1D3224] border-[#102A43] dark:border-[#7BC48B] ring-1 ring-[#102A43]/40'
                            : 'bg-white dark:bg-[#181A17] border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#C8AD7F]'
                        }`}
                      >
                        <div className="relative w-full aspect-[9/14] rounded-xl overflow-hidden bg-[#101C14] border border-black/10">
                          <img
                            src={sc.screenshotUrl}
                            alt={sc.screenshotLabel}
                            loading="lazy"
                            className="w-full h-full object-cover object-top"
                          />
                          <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-black/70 text-[#E8D59B] text-[9px] font-extrabold font-num">
                            0{sc.index}
                          </span>
                          <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[9px] font-bold font-num">
                            {sc.durationSec}s
                          </span>
                        </div>
                        <span
                          className={`text-[10px] leading-tight line-clamp-2 px-0.5 ${
                            isCurrent
                              ? 'text-[#081B2C] dark:text-[#9EE8B7] font-extrabold'
                              : 'text-[#4A463E] dark:text-[#CFCAC0] font-bold'
                          }`}
                        >
                          {sc.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Render & Download CTA */}
              <div className="pt-1 space-y-2.5">
                {isRendering ? (
                  <div className="rounded-2xl bg-[#FAF2DC] dark:bg-[#2C2412] border border-[#E5CFA0] dark:border-[#53421B] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#7A5912] dark:text-[#F2D07B]">
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span className="truncate">Merender {aspectRatio}: {renderSceneTitle}</span>
                      </span>
                      <span className="font-num shrink-0">{renderPercent}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#E9DEC2] dark:bg-[#3D331B] overflow-hidden">
                      <div
                        className="h-full bg-[#C8AD7F] transition-all duration-150"
                        style={{ width: `${renderPercent}%` }}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelRender}
                      className="px-3 py-1.5 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Square className="w-3 h-3" />
                      <span>Batalkan Render</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="developer-render-video-btn"
                    onClick={() => void handleRenderAndDownload()}
                    className="w-full py-3 px-4 rounded-2xl bg-[#102A43] hover:bg-[#1E3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Render &amp; Download Video HD ({aspectRatio} · {liveVersion})</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Exported Playable Video & Re-download Card */}
          {exportedVideo && (
            <div className="rounded-2xl bg-[#EAF3EC] dark:bg-[#1B2B20] border border-[#B8D7C0] dark:border-[#2F5338] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-[#081B2C] dark:text-[#9EE8B7]">
                  <Video className="w-4 h-4 shrink-0" />
                  <span>Video Siap Diposting: {exportedVideo.fileName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => triggerDownload(exportedVideo.url, exportedVideo.fileName)}
                  className="px-3 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#093222] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Ulang</span>
                </button>
              </div>
              <video
                src={exportedVideo.url}
                controls
                playsInline
                className={`w-full rounded-xl bg-black border border-black/15 ${
                  exportedVideo.aspectRatio === '9:16' ? 'max-h-[380px]' : 'max-h-[320px]'
                }`}
              />
            </div>
          )}
        </section>

        {/* Ready-to-Copy Social Media Captions (Live-Synced to Active Version) */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C8AD7F] shrink-0" />
              <h3 className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Naskah &amp; Caption Siap Posting Sosmed ({liveVersion})
              </h3>
            </div>
            <span className="text-[11px] font-bold text-[#102A43] dark:text-[#86EFAC]">
              Auto-update sesuai rilis terbaru
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {liveCaptions.map((item) => {
              const isCopied = copiedCaptionId === item.id;
              return (
                <div
                  key={item.id}
                  className="rounded-2xl bg-[#FAF8F2] dark:bg-[#23251F] border border-[#E8E2D2] dark:border-[#34372E] p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold text-[#102A43] dark:text-[#86EFAC]">
                        {item.platform}
                      </span>
                      <span className="text-[10px] font-bold text-[#8C6D1F] dark:text-[#E2BC59]">
                        {item.ratioLabel}
                      </span>
                    </div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {item.title}
                    </h4>
                    <pre className="text-[11px] font-sans text-[#5A554A] dark:text-[#C5C0B5] whitespace-pre-wrap leading-relaxed bg-white dark:bg-[#181A17] rounded-xl p-3 border border-[#ECE7DA] dark:border-[#2E312C]">
                      {item.caption}
                    </pre>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyCaption(item.id, item.caption)}
                    className="w-full py-2 px-3 rounded-xl bg-white dark:bg-[#181A17] border border-[#DED8C8] dark:border-[#353932] hover:border-[#C8AD7F] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2E6A40]" />
                        <span>Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#C8AD7F]" />
                        <span>Salin Caption</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // --- MODE === 'guide' (Interactive & Live-Editable Usage Guide + Synced PDF Export) ---
  return (
    <UserGuideView
      isDeveloper={isSuperuserEmail(developerEmail)}
      developerEmail={developerEmail}
      embedded
      onNotify={onNotify}
    />
  );
};
