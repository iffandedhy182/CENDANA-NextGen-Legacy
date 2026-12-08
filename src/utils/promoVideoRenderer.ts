import { APP_INFO } from '../config/appInfo';

export type PromoAspectRatio = '9:16' | '16:9';
export type SorayaCartoonPose = 'wave' | 'point' | 'present' | 'sparkle' | 'cheer' | 'cta';

export interface PromoSceneSpec {
  id: string;
  index: number;
  badge: string;
  title: string;
  headline: string;
  subcopy: string;
  sorayaDialogue: string;
  customerReaction: string;
  cartoonSfx: string;
  sorayaPose: SorayaCartoonPose;
  sorayaAssetUrl: string;
  screenshotUrl: string;
  screenshotLabel: string;
  durationSec: number;
  accentColor: string;
  callouts: [string, string];
  tapHotspot: {
    x: number; // 0..1 normalized inside real app screenshot width
    y: number; // 0..1 normalized inside real app screenshot height
    label: string;
  };
}

export interface PromoRenderOptions {
  activeVersion?: string;
  latestReleaseSummary?: string;
  sorayaMaintenance?: boolean;
  showInteractiveOverlays?: boolean;
  cartoonMode?: boolean;
  scenes?: PromoSceneSpec[];
}

const PROMO_CAPTURE_REV = `${APP_INFO.version}-20261129`;
export const HOSTING_DOMAIN_LABEL = 'kstudioproject.com';

export const SORAYA_OPENING_MASCOT_URL =
  '/assets/aistudio/Soraya_Showcases_KasBon_Finance_App_fb872e4d.webp';
export const ANIME_DAYLIGHT_BACKDROP_URL =
  '/assets/promo/anime_daylight_backdrop.jpg';

export const PROMO_ANIME_ASSETS = [
  '/assets/aistudio/1._Soraya__KasBon_s_Friendly_AI_Assistant-removebg-preview_a1703264.png',
  '/assets/aistudio/2._Soraya_Showcases_KasBon_Finance_App-removebg-preview_3968da40.png',
  '/assets/aistudio/3._Soraya_Presents_KasBon_s_Smart_Dashboard-removebg-preview_8c2a4354.png',
  '/assets/aistudio/4._KasBon_Wallet_Feature_Poster-removebg-preview_c24fb2e5.png',
  '/assets/aistudio/5._Soraya_Presents_KasBon_s_NabungYuk_App-removebg-preview_a887f533.png',
  '/assets/aistudio/6._Soraya__Your_Friendly_Financial_Assistant-removebg-preview_51be2d66.png',
  '/assets/aistudio/8._Soraya_s_Friendly_Financial_Farewell-removebg-preview_6a0a01b7.png',
  SORAYA_OPENING_MASCOT_URL,
  ANIME_DAYLIGHT_BACKDROP_URL,
] as const;

export const PROMO_SCENES: PromoSceneSpec[] = [
  {
    id: 'opening',
    index: 1,
    badge: 'CENDANA · ASISTEN KEUANGAN PRIBADI',
    title: 'Halo, Aku Soraya!',
    headline: 'Kenalan Sama Soraya AI, Asisten Keuanganmu yang Ramah.',
    subcopy:
      'Mulai kelola keuangan dengan mudah, rapi, dan menyenangkan setiap hari bersama CENDANA.',
    sorayaDialogue:
      'Halo! Aku Soraya, asisten keuangan pribadimu di CENDANA. Yuk, kita atur keuanganmu jadi lebih terarah!',
    customerReaction: 'Halo Soraya! Senang kenal sama kamu!',
    cartoonSfx: 'HALO!',
    sorayaPose: 'wave',
    sorayaAssetUrl: '/assets/aistudio/1._Soraya__KasBon_s_Friendly_AI_Assistant-removebg-preview_a1703264.png',
    screenshotUrl: `/assets/promo/scene-login.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · Halaman Login CENDANA',
    durationSec: 5,
    accentColor: '#34D399',
    callouts: ['Asisten AI Ramah', 'Keuangan Lebih Mudah'],
    tapHotspot: { x: 0.5, y: 0.6, label: 'Mulai Sekarang' },
  },
  {
    id: 'login',
    index: 2,
    badge: 'CENDANA · CENTRALISASI DANA & ASET',
    title: 'Login Fleksibel & Mulai Gratis',
    headline: 'Masuk Pakai Google atau Username & Kata Sandi Sekarang!',
    subcopy:
      'Catat rapi, keuangan lebih terkendali · Sinkron real-time di Mobile & Web, tersedia juga Mode Demo Interaktif.',
    sorayaDialogue:
      'Mau atur uang anti ribet? Login pakai Google atau Username & Sandi, langsung gratis kok!',
    customerReaction: 'Bisa coba Mode Demo dulu?!',
    cartoonSfx: 'TAP MULAI!',
    sorayaPose: 'present',
    sorayaAssetUrl: '/assets/aistudio/2._Soraya_Showcases_KasBon_Finance_App-removebg-preview_3968da40.png',
    screenshotUrl: `/assets/promo/scene-login.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · Halaman Login CENDANA',
    durationSec: 5,
    accentColor: '#34D399',
    callouts: ['Google / Username & Sandi', 'Gratis Starter + Demo'],
    tapHotspot: { x: 0.5, y: 0.6, label: 'Masuk ke Aplikasi' },
  },
  {
    id: 'hook',
    index: 3,
    badge: 'BERANDA & NERACA REAL-TIME',
    title: 'Dashboard & Neraca Real-Time',
    headline: 'Atur Uang Gajian & Arus Kas Nggak Pake Ribet.',
    subcopy:
      'Semua saldo Dana Tunai, Bank, E-Wallet, budget bulanan, dan catatan tagihan nyambung real-time di satu layar.',
    sorayaDialogue:
      'Lihat nih layar Beranda aslinya! Total aset, pemasukan, dan sisa budget bulan ini langsung kelihatan real-time!',
    customerReaction: 'Wah, rapi banget tampilannya!',
    cartoonSfx: 'REAL-TIME!',
    sorayaPose: 'present',
    sorayaAssetUrl: '/assets/aistudio/3._Soraya_Presents_KasBon_s_Smart_Dashboard-removebg-preview_8c2a4354.png',
    screenshotUrl: `/assets/promo/scene-beranda.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · Beranda CENDANA',
    durationSec: 5,
    accentColor: '#34D399',
    callouts: ['Saldo & Aset Real-Time', 'Grafik Sisa Budget'],
    tapHotspot: { x: 0.5, y: 0.34, label: 'Neraca Real-Time' },
  },
  {
    id: 'wallets',
    index: 4,
    badge: 'MULTI-WALLET · DANA TUNAI, BANK & E-WALLET',
    title: 'Dana Tunai, Bank & E-Wallet',
    headline: 'Dana Tunai, Bank, E-Wallet & CC/Paylater Terpantau Akurat.',
    subcopy:
      'Pisahkan kantong dana dan transfer antar Wallet/E-Wallet lengkap dengan biaya admin serta mutasi otomatis.',
    sorayaDialogue:
      'Uang Tunai, Bank, GoPay, OVO, sampai Cicilan aku pisahin rapi! Transfer antar dompet? Tinggal klik langsung tercatat!',
    customerReaction: 'Nggak ketuker saldo lagi nih!',
    cartoonSfx: 'TRANSFER!',
    sorayaPose: 'point',
    sorayaAssetUrl: '/assets/aistudio/4._KasBon_Wallet_Feature_Poster-removebg-preview_c24fb2e5.png',
    screenshotUrl: `/assets/promo/scene-wallets.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · Multi-Wallet & E-Wallet',
    durationSec: 5,
    accentColor: '#E6C76B',
    callouts: ['Dana Tunai · Bank · E-Wallet', 'Transfer & Mutasi Instan'],
    tapHotspot: { x: 0.66, y: 0.37, label: 'Transfer Antar Wallet' },
  },
  {
    id: 'bills-savings',
    index: 5,
    badge: 'NABUNGYUK!! & TARGET TABUNGAN',
    title: 'NabungYuk!! Wujudkan Impianmu',
    headline: 'Target Tabungan NabungYuk!! & Pengingat Tagihan Rutin.',
    subcopy:
      'Pantau progres dana darurat dan impianmu, plus pengingat jatuh tempo tagihan bulanan agar anti telat bayar.',
    sorayaDialogue:
      'Punya impian dana darurat atau liburan? NabungYuk!! bantuin kejar targetmu, plus pengingat tagihan biar anti telat!',
    customerReaction: 'Makin semangat nabung tiap bulan!',
    cartoonSfx: 'CUAN NAIK!',
    sorayaPose: 'cheer',
    sorayaAssetUrl: '/assets/aistudio/5._Soraya_Presents_KasBon_s_NabungYuk_App-removebg-preview_a887f533.png',
    screenshotUrl: `/assets/promo/scene-nabung-tagihan.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · NabungYuk!!',
    durationSec: 5,
    accentColor: '#34D399',
    callouts: ['Target Dana Darurat', 'Tagihan & Pinjaman Rapi'],
    tapHotspot: { x: 0.5, y: 0.85, label: 'Nabung ke Goal Ini' },
  },
  {
    id: 'soraya',
    index: 6,
    badge: 'SORAYA AI ADVISOR · CENDANA PRO',
    title: 'Foto Struk, Soraya Catetin',
    headline: 'Teman Ngobrol & Asisten Keuanganmu, Catat Otomatis!',
    subcopy:
      'Dilengkapi tombol Auto Catat dengan indikator lampu hijau/merah, scan foto struk HD, dan status layanan real-time.',
    sorayaDialogue:
      'Malas ngetik? Fotoin aja struk belanja atau bukti QRIS ke aku! Lampu Auto Catat nyala, langsung masuk ke dompetmu!',
    customerReaction: 'Serius otomatis catet?! Keren!',
    cartoonSfx: 'CEKREK!',
    sorayaPose: 'sparkle',
    sorayaAssetUrl: '/assets/aistudio/6._Soraya__Your_Friendly_Financial_Assistant-removebg-preview_51be2d66.png',
    screenshotUrl: `/assets/promo/scene-soraya.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · Soraya AI Advisor',
    durationSec: 6,
    accentColor: '#FBBF24',
    callouts: ['Auto Catat + Scan Struk HD', 'Status Layanan Real-Time'],
    tapHotspot: { x: 0.37, y: 0.11, label: 'Auto Catat LED Aktif' },
  },
  {
    id: 'closing',
    index: 7,
    badge: 'CENDANA · KEUANGAN TERKENDALI',
    title: 'Mulai Kelola Keuanganmu Hari Ini',
    headline: 'Gabung Bersama Ribuan Pengguna CENDANA Sekarang Juga!',
    subcopy:
      'Akses gratis di Mobile & Web di kstudioproject.com. Keuangan sehat, masa depan cerah.',
    sorayaDialogue:
      'Terima kasih sudah ngobrol bareng aku! Yuk mulai kelola keuanganmu sekarang di CENDANA. Sampai jumpa!',
    customerReaction: 'Siap Soraya, terima kasih banyak!',
    cartoonSfx: 'SUKSES!',
    sorayaPose: 'cta',
    sorayaAssetUrl: '/assets/aistudio/8._Soraya_s_Friendly_Financial_Farewell-removebg-preview_6a0a01b7.png',
    screenshotUrl: `/assets/promo/scene-upgrade-pro.png?v=${PROMO_CAPTURE_REV}`,
    screenshotLabel: 'Capture Asli · CENDANA Pro',
    durationSec: 5,
    accentColor: '#E6C76B',
    callouts: ['100% Aman & Real-Time', 'kstudioproject.com'],
    tapHotspot: { x: 0.5, y: 0.68, label: 'Mulai Gratis Sekarang' },
  },
];

export function buildLivePromoScenes(options?: {
  activeVersion?: string;
  latestReleaseSummary?: string;
  sorayaMaintenance?: boolean;
  overrides?: Record<
    string,
    Partial<
      Pick<
        PromoSceneSpec,
        'headline' | 'subcopy' | 'sorayaDialogue' | 'screenshotUrl' | 'screenshotLabel'
      >
    >
  >;
}): PromoSceneSpec[] {
  const versionLabel = (options?.activeVersion || APP_INFO.version).trim() || APP_INFO.version;
  const sorayaStatusChip = options?.sorayaMaintenance
    ? 'Status: Sedang Maintenance'
    : 'Status: ONLINE Real-Time';

  return PROMO_SCENES.map((scene) => {
    const custom = options?.overrides?.[scene.id];
    let badge = scene.badge;
    let callouts: [string, string] = [...scene.callouts];

    if (scene.id === 'login') {
      badge = `CENDANA ${versionLabel.toUpperCase()} · MULAI GRATIS`;
    } else if (scene.id === 'hook') {
      badge = `CENDANA ${versionLabel.toUpperCase()} · REAL-TIME CLOUD`;
    } else if (scene.id === 'soraya') {
      callouts = [scene.callouts[0], sorayaStatusChip];
    } else if (scene.id === 'pro-lynk') {
      badge = `CENDANA PRO ${versionLabel.toUpperCase()} · LYNK.ID`;
    }

    return {
      ...scene,
      badge,
      callouts,
      headline: custom?.headline?.trim() || scene.headline,
      subcopy: custom?.subcopy?.trim() || scene.subcopy,
      sorayaDialogue: custom?.sorayaDialogue?.trim() || scene.sorayaDialogue,
      screenshotUrl: custom?.screenshotUrl || scene.screenshotUrl,
      screenshotLabel: custom?.screenshotLabel || scene.screenshotLabel,
    };
  });
}

export function getTotalPromoDurationSec(scenes: readonly PromoSceneSpec[] = PROMO_SCENES): number {
  return scenes.reduce((sum, s) => sum + s.durationSec, 0);
}

export const TOTAL_PROMO_DURATION_SEC = getTotalPromoDurationSec(PROMO_SCENES);

export interface PromoTimelineState {
  scene: PromoSceneSpec;
  sceneIndex: number;
  sceneElapsedSec: number;
  sceneProgress: number; // 0..1
  totalProgress: number; // 0..1
  totalDurationSec: number;
}

export function computePromoTimeline(
  elapsedSec: number,
  scenes: readonly PromoSceneSpec[] = PROMO_SCENES
): PromoTimelineState {
  const list = scenes.length > 0 ? scenes : PROMO_SCENES;
  const totalDur = getTotalPromoDurationSec(list);
  const clamped = Math.max(0, Math.min(totalDur, elapsedSec));
  let acc = 0;
  for (let i = 0; i < list.length; i += 1) {
    const scene = list[i];
    const end = acc + scene.durationSec;
    if (clamped <= end || i === list.length - 1) {
      const local = Math.max(0, Math.min(scene.durationSec, clamped - acc));
      return {
        scene,
        sceneIndex: i,
        sceneElapsedSec: local,
        sceneProgress: Math.min(1, local / Math.max(0.001, scene.durationSec)),
        totalProgress: Math.min(1, clamped / Math.max(0.001, totalDur)),
        totalDurationSec: totalDur,
      };
    }
    acc = end;
  }
  const last = list[list.length - 1];
  return {
    scene: last,
    sceneIndex: list.length - 1,
    sceneElapsedSec: last.durationSec,
    sceneProgress: 1,
    totalProgress: 1,
    totalDurationSec: totalDur,
  };
}

export function getSceneStartTimeSec(
  sceneIndex: number,
  scenes: readonly PromoSceneSpec[] = PROMO_SCENES
): number {
  const list = scenes.length > 0 ? scenes : PROMO_SCENES;
  let acc = 0;
  for (let i = 0; i < Math.min(sceneIndex, list.length); i += 1) {
    acc += list[i].durationSec;
  }
  return acc;
}

export function getExportCanvasDimensions(aspectRatio: PromoAspectRatio): {
  width: number;
  height: number;
} {
  return aspectRatio === '9:16'
    ? { width: 1080, height: 1920 }
    : { width: 1920, height: 1080 };
}

const promoScreenshotCache = new Map<string, HTMLImageElement>();
const promoImagePendingCache = new Map<string, Promise<void>>();

export function loadPromoImageElement(src: string): Promise<void> {
  if (typeof Image === 'undefined' || !src) return Promise.resolve();
  const cached = promoScreenshotCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve();
  }
  const pending = promoImagePendingCache.get(src);
  if (pending) return pending;

  const promise = new Promise<void>((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      promoScreenshotCache.set(src, img);
      promoImagePendingCache.delete(src);
      resolve();
    };
    img.onerror = () => {
      promoImagePendingCache.delete(src);
      resolve();
    };
    img.src = src;
  });
  promoImagePendingCache.set(src, promise);
  return promise;
}

export async function preloadPromoScreenshots(
  scenes: readonly PromoSceneSpec[] = PROMO_SCENES
): Promise<void> {
  if (typeof window === 'undefined') return;
  const uniqueUrls = Array.from(
    new Set([...scenes.map((s) => s.screenshotUrl), ...PROMO_ANIME_ASSETS])
  );
  await Promise.all(uniqueUrls.map((url) => loadPromoImageElement(url)));
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - (1 - x) ** 3;
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
}

function easeOutBack(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.55;
  const c3 = c1 + 1;
  return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const lines = wrapTextLines(ctx, text, maxWidth).slice(0, maxLines);
  lines.forEach((line, idx) => {
    ctx.fillText(line, x, y + idx * lineHeight);
  });
  return y + lines.length * lineHeight;
}

function getAnimatedSpokenText(fullText: string, sceneProgress: number): string {
  const words = fullText.split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const revealRatio = Math.max(0.18, Math.min(1, (sceneProgress - 0.04) / 0.42));
  const count = Math.max(1, Math.min(words.length, Math.ceil(words.length * revealRatio)));
  return words.slice(0, count).join(' ');
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string,
  rotation = 0,
  alpha = 1
): void {
  const innerR = outerR * 0.36;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawCartoonBackdropEffects(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedSec: number,
  accentColor: string,
  cartoonMode: boolean
): void {
  const minDim = Math.min(width, height);
  const drift = Math.sin(elapsedSec * 0.65);

  ctx.save();
  // Warm theater spotlight behind main capture
  ctx.fillStyle = `${accentColor}20`;
  ctx.beginPath();
  ctx.arc(
    width * (0.76 + drift * 0.04),
    height * (0.24 - drift * 0.025),
    minDim * 0.38,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = 'rgba(230, 199, 107, 0.14)';
  ctx.beginPath();
  ctx.arc(
    width * (0.16 - drift * 0.03),
    height * (0.78 + drift * 0.02),
    minDim * 0.34,
    0,
    Math.PI * 2
  );
  ctx.fill();

  if (cartoonMode) {
    // Twinkling sunlit anime commercial sparkles around outer frame
    const sparkles = [
      { bx: 0.06, by: 0.24, r: 0.013, speed: 1.9, phase: 0.2, color: '#FDE68A' },
      { bx: 0.94, by: 0.18, r: 0.015, speed: 2.3, phase: 1.1, color: '#E6C76B' },
      { bx: 0.05, by: 0.72, r: 0.012, speed: 1.6, phase: 2.4, color: accentColor },
      { bx: 0.94, by: 0.78, r: 0.014, speed: 2.1, phase: 3.1, color: '#9EE8B7' },
    ];
    for (const sp of sparkles) {
      const bobY = Math.sin(elapsedSec * sp.speed + sp.phase) * minDim * 0.018;
      const pulse = 0.55 + 0.45 * Math.sin(elapsedSec * sp.speed * 1.4 + sp.phase);
      drawFourPointStar(
        ctx,
        width * sp.bx,
        height * sp.by + bobY,
        minDim * sp.r * (0.8 + pulse * 0.35),
        sp.color,
        elapsedSec * 0.6 + sp.phase,
        0.45 + pulse * 0.45
      );
    }
  } else {
    // Subtle architectural dot grid texture
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    const step = Math.max(28, Math.round(minDim * 0.045));
    for (let gx = step; gx < width; gx += step) {
      for (let gy = step; gy < height; gy += step) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
  }
  ctx.restore();
}

function drawCartoonSpeechBubble(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    w: number;
    speaker: string;
    text: string;
    accentColor: string;
    elapsedSec: number;
    sceneProgress: number;
    tailPointX: number;
    tailDirection: 'down' | 'right-down' | 'right';
    fontSize: number;
  }
): number {
  const {
    x,
    y,
    w,
    speaker,
    text,
    accentColor,
    elapsedSec,
    sceneProgress,
    tailPointX,
    tailDirection,
    fontSize,
  } = params;

  const popT = easeInOutCubic(Math.min(1, sceneProgress * 6.5));
  const padX = Math.round(fontSize * 0.95);
  const padY = Math.round(fontSize * 0.72);
  const lineH = Math.round(fontSize * 1.34);
  const headerH = Math.round(fontSize * 1.15);

  ctx.save();
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const maxTextW = Math.max(80, w - padX * 2);
  const fullLines = wrapTextLines(ctx, text, maxTextW).slice(0, 3);
  const visibleText = getAnimatedSpokenText(text, sceneProgress);
  const visibleLines = wrapTextLines(ctx, visibleText, maxTextW).slice(0, 3);

  const bubbleH = padY * 2 + headerH + Math.max(1, fullLines.length) * lineH;
  const radius = Math.round(fontSize * 1.05);

  const cx = x + w / 2;
  const cy = y + bubbleH / 2;
  ctx.translate(cx, cy);
  ctx.scale(0.96 + popT * 0.04, 0.96 + popT * 0.04);
  ctx.translate(-cx, -cy);

  // Comic ink shadow
  drawRoundedRect(ctx, x + 3, y + 5, w, bubbleH, radius);
  ctx.fillStyle = 'rgba(7, 20, 12, 0.65)';
  ctx.fill();

  // Cream comic speech bubble fill + dark emerald ink border
  drawRoundedRect(ctx, x, y, w, bubbleH, radius);
  ctx.fillStyle = '#FFFDF6';
  ctx.fill();
  ctx.lineWidth = Math.max(2.2, fontSize * 0.14);
  ctx.strokeStyle = '#0F2D1D';
  ctx.stroke();

  let returnBottomY = y + bubbleH;
  if (tailDirection === 'right') {
    const tailBaseY = y + Math.round(bubbleH * 0.56);
    const tailReachX = x + w + Math.round(fontSize * 1.05);
    const tailHalfSpan = Math.round(fontSize * 0.52);

    ctx.beginPath();
    ctx.moveTo(x + w - 2, tailBaseY - tailHalfSpan);
    ctx.lineTo(tailReachX, tailBaseY + Math.round(fontSize * 0.18));
    ctx.lineTo(x + w - 2, tailBaseY + tailHalfSpan);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF6';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + w - 1, tailBaseY - tailHalfSpan);
    ctx.lineTo(tailReachX, tailBaseY + Math.round(fontSize * 0.18));
    ctx.lineTo(x + w - 1, tailBaseY + tailHalfSpan);
    ctx.lineWidth = Math.max(2.2, fontSize * 0.14);
    ctx.strokeStyle = '#0F2D1D';
    ctx.stroke();
  } else {
    // Cute comic speech tail pointing down toward Soraya
    const tailBaseX = Math.max(x + radius + 12, Math.min(x + w - radius - 22, tailPointX));
    const tailTipY = y + bubbleH + Math.round(fontSize * 0.85);
    const tailTipX = tailDirection === 'right-down' ? tailBaseX + 10 : tailBaseX - 8;
    returnBottomY = tailTipY;

    ctx.beginPath();
    ctx.moveTo(tailBaseX - Math.round(fontSize * 0.55), y + bubbleH - 2);
    ctx.lineTo(tailTipX, tailTipY);
    ctx.lineTo(tailBaseX + Math.round(fontSize * 0.65), y + bubbleH - 2);
    ctx.closePath();
    ctx.fillStyle = '#FFFDF6';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(tailBaseX - Math.round(fontSize * 0.55), y + bubbleH - 1);
    ctx.lineTo(tailTipX, tailTipY);
    ctx.lineTo(tailBaseX + Math.round(fontSize * 0.65), y + bubbleH - 1);
    ctx.lineWidth = Math.max(2.2, fontSize * 0.14);
    ctx.strokeStyle = '#0F2D1D';
    ctx.stroke();
  }

  // Speaker badge + animated talking equalizer bars
  const badgeFont = Math.max(9, Math.round(fontSize * 0.66));
  ctx.font = `900 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
  const badgeW = ctx.measureText(speaker).width + badgeFont * 1.4;
  const badgeH = Math.round(badgeFont * 1.65);
  drawRoundedRect(ctx, x + padX, y + padY * 0.68, badgeW, badgeH, badgeH / 2);
  ctx.fillStyle = '#0F2D1D';
  ctx.fill();

  ctx.fillStyle = '#F2D57E';
  ctx.textBaseline = 'middle';
  ctx.fillText(speaker, x + padX + badgeFont * 0.7, y + padY * 0.68 + badgeH / 2 + 0.5);

  // Speaking audio wave indicator bars next to Soraya's badge
  const isSpeaking = sceneProgress > 0.06 && sceneProgress < 0.88;
  const waveX = x + padX + badgeW + Math.round(fontSize * 0.55);
  const waveMidY = y + padY * 0.68 + badgeH / 2;
  for (let b = 0; b < 4; b += 1) {
    const barH = isSpeaking
      ? Math.max(3, Math.round(badgeH * (0.35 + 0.45 * Math.abs(Math.sin(elapsedSec * 12 + b * 1.3)))))
      : 3;
    drawRoundedRect(
      ctx,
      waveX + b * Math.max(4, Math.round(badgeFont * 0.45)),
      waveMidY - barH / 2,
      Math.max(2.5, Math.round(badgeFont * 0.26)),
      barH,
      2
    );
    ctx.fillStyle = isSpeaking ? accentColor : '#B7C2B9';
    ctx.fill();
  }

  // Dialogue lines
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillStyle = '#17231B';
  ctx.textBaseline = 'top';
  visibleLines.forEach((line, idx) => {
    ctx.fillText(line, x + padX, y + padY + headerH + idx * lineH);
  });

  ctx.restore();
  return returnBottomY;
}

function drawCustomerReactionBubble(
  ctx: CanvasRenderingContext2D,
  text: string,
  anchorX: number,
  anchorY: number,
  fontSize: number,
  sceneProgress: number,
  maxWidth: number,
  showSpeakerPrefix = true
): void {
  if (sceneProgress < 0.36 || !text) return;
  const enter = easeOutBack(Math.min(1, (sceneProgress - 0.36) / 0.22));
  const exit = sceneProgress > 0.9 ? Math.max(0, 1 - (sceneProgress - 0.9) / 0.1) : 1;

  ctx.save();
  ctx.globalAlpha = Math.min(1, enter * 1.2) * exit;
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const padX = Math.round(fontSize * 0.85);
  const padY = Math.round(fontSize * 0.58);
  const labelText = showSpeakerPrefix ? `Sobat CENDANA: "${text}"` : text;
  const lines = wrapTextLines(ctx, labelText, Math.max(80, maxWidth - padX * 2)).slice(0, 2);
  const lineH = Math.round(fontSize * 1.25);
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width), fontSize * 4);
  const bw = Math.min(maxWidth, widest + padX * 2);
  const bh = padY * 2 + lines.length * lineH;
  const bx = Math.round(anchorX - bw / 2);
  const by = Math.round(anchorY - bh);

  ctx.translate(anchorX, anchorY);
  ctx.scale(0.65 + enter * 0.35, 0.65 + enter * 0.35);
  ctx.translate(-anchorX, -anchorY);

  // Drop shadow
  drawRoundedRect(ctx, bx + 2, by + 3, bw, bh, Math.round(fontSize * 0.95));
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fill();

  // Golden warm comic reply bubble
  drawRoundedRect(ctx, bx, by, bw, bh, Math.round(fontSize * 0.95));
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.lineWidth = Math.max(2, fontSize * 0.13);
  ctx.strokeStyle = '#784E10';
  ctx.stroke();

  // Tail pointing down toward customer
  ctx.beginPath();
  ctx.moveTo(anchorX - 6, by + bh - 1);
  ctx.lineTo(anchorX + 2, by + bh + Math.round(fontSize * 0.55));
  ctx.lineTo(anchorX + 9, by + bh - 1);
  ctx.closePath();
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#3F2705';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, bx + padX, by + padY + idx * lineH);
  });

  ctx.restore();
}

function drawCartoonSoraya(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  charHeight: number,
  pose: SorayaCartoonPose,
  elapsedSec: number,
  sceneProgress: number,
  pointTarget?: { x: number; y: number }
): void {
  const enter = easeOutBack(Math.min(1, sceneProgress * 3.6));
  const exitFade = sceneProgress > 0.92 ? Math.max(0.2, 1 - (sceneProgress - 0.92) / 0.08) : 1;
  const s = charHeight / 200; // High-precision 200-unit cel-shaded anime character rig
  const bobY = Math.sin(elapsedSec * 3.1) * 2.6 * s;
  const breathScaleX = 1 + Math.sin(elapsedSec * 2.8) * 0.012;
  const breathScaleY = 1 - Math.sin(elapsedSec * 2.8) * 0.012;
  const headTilt = Math.sin(elapsedSec * 2.2) * 0.042;
  const hairSway = Math.sin(elapsedSec * 2.5 - 0.75) * 4.2 * s;
  const hairTipSway = Math.sin(elapsedSec * 2.5 - 1.35) * 6.0 * s;
  const isSpeaking = sceneProgress > 0.05 && sceneProgress < 0.9;

  // Smooth natural 180ms cartoon eye blink every ~3.2s
  const blinkCycle = (elapsedSec * 0.31) % 1;
  const blinkClose =
    blinkCycle > 0.94
      ? Math.sin(((blinkCycle - 0.94) / 0.06) * Math.PI)
      : 0;

  ctx.save();
  ctx.globalAlpha = Math.min(1, enter * 1.15) * exitFade;

  // Soft ambient ground/waist glow behind Soraya for crisp separation on bright anime scenery
  const aura = ctx.createRadialGradient(
    cx,
    baseY - 115 * s,
    18 * s,
    cx,
    baseY - 115 * s,
    115 * s
  );
  aura.addColorStop(0, 'rgba(253, 230, 138, 0.24)');
  aura.addColorStop(0.65, 'rgba(52, 211, 153, 0.08)');
  aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(cx, baseY - 115 * s, 115 * s, 0, Math.PI * 2);
  ctx.fill();

  // Character pivot at waist/base
  ctx.translate(cx, baseY + bobY + (1 - enter) * 26 * s);
  ctx.scale(breathScaleX * (0.86 + enter * 0.14), breathScaleY * (0.86 + enter * 0.14));

  const inkColor = '#17100E';
  const hairBase = '#2A1D19';
  const hairShadow = '#1A110E';
  const hairSheen = '#5E443A';
  const skinBase = '#FBE0CA';
  const skinShadow = '#E2B493';
  const blazerMain = '#15442E';
  const blazerDark = '#0D2C1D';
  const blazerLight = '#205B3F';

  // --- 1. Back Long U-Cut Hair (Swaying gracefully behind shoulders & blazer) ---
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40 * s, -152 * s);
  ctx.quadraticCurveTo(-50 * s, -196 * s, 0, -198 * s);
  ctx.quadraticCurveTo(50 * s, -196 * s, 40 * s, -152 * s);
  ctx.bezierCurveTo(
    54 * s + hairSway * 0.4,
    -116 * s,
    58 * s + hairTipSway,
    -68 * s,
    46 * s + hairTipSway,
    -38 * s
  );
  // Smooth U-cut curved hemline at back
  ctx.quadraticCurveTo(
    22 * s + hairTipSway * 0.7,
    -20 * s,
    hairTipSway * 0.5,
    -18 * s
  );
  ctx.quadraticCurveTo(
    -22 * s + hairTipSway * 0.7,
    -20 * s,
    -46 * s + hairTipSway,
    -38 * s
  );
  ctx.bezierCurveTo(
    -58 * s + hairTipSway,
    -68 * s,
    -54 * s + hairSway * 0.4,
    -116 * s,
    -40 * s,
    -152 * s
  );
  ctx.closePath();
  ctx.fillStyle = hairShadow;
  ctx.fill();
  ctx.lineWidth = 2.6 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Subtle cel-shaded hair fold strokes on back U-cut hair
  ctx.beginPath();
  ctx.moveTo(-36 * s + hairSway * 0.5, -90 * s);
  ctx.quadraticCurveTo(-40 * s + hairTipSway * 0.8, -56 * s, -28 * s + hairTipSway * 0.7, -30 * s);
  ctx.moveTo(36 * s + hairSway * 0.5, -90 * s);
  ctx.quadraticCurveTo(40 * s + hairTipSway * 0.8, -56 * s, 28 * s + hairTipSway * 0.7, -30 * s);
  ctx.strokeStyle = '#3C2A24';
  ctx.lineWidth = 2.0 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // --- 2. Back Left Arm (Rested or energetic cheer gesture) ---
  ctx.save();
  const leftShoulderX = -32 * s;
  const leftShoulderY = -80 * s;
  let leftHandX = -46 * s;
  let leftHandY = -26 * s;
  let leftElbowX = -52 * s;
  let leftElbowY = -54 * s;
  if (pose === 'cheer' || pose === 'cta') {
    const cheerBob = Math.sin(elapsedSec * 7.2) * 5 * s;
    leftHandX = -56 * s;
    leftHandY = -92 * s + cheerBob;
    leftElbowX = -56 * s;
    leftElbowY = -60 * s + cheerBob * 0.4;
  }

  ctx.beginPath();
  ctx.moveTo(leftShoulderX, leftShoulderY);
  ctx.quadraticCurveTo(leftElbowX, leftElbowY, leftHandX, leftHandY);
  ctx.strokeStyle = blazerDark;
  ctx.lineWidth = 17 * s;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.2 * s;
  // Clean cuff & hand
  ctx.beginPath();
  ctx.arc(leftHandX, leftHandY, 7.5 * s, 0, Math.PI * 2);
  ctx.fillStyle = skinBase;
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // --- 3. Torso: Tailored Emerald Blazer + Cream Silk V-Blouse + Gold Lapel ---
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-40 * s, 0);
  ctx.bezierCurveTo(-44 * s, -40 * s, -42 * s, -74 * s, -26 * s, -86 * s);
  ctx.lineTo(26 * s, -86 * s);
  ctx.bezierCurveTo(42 * s, -74 * s, 44 * s, -40 * s, 40 * s, 0);
  ctx.closePath();
  ctx.fillStyle = blazerMain;
  ctx.fill();

  // Cel-shaded blazer highlight on upper shoulder
  ctx.beginPath();
  ctx.moveTo(-36 * s, -68 * s);
  ctx.quadraticCurveTo(-28 * s, -84 * s, -16 * s, -85 * s);
  ctx.lineTo(-10 * s, -54 * s);
  ctx.closePath();
  ctx.fillStyle = blazerLight;
  ctx.fill();

  // Cel-shaded blazer shadow fold on lower side
  ctx.beginPath();
  ctx.moveTo(22 * s, -84 * s);
  ctx.bezierCurveTo(38 * s, -72 * s, 42 * s, -40 * s, 38 * s, 0);
  ctx.lineTo(14 * s, 0);
  ctx.closePath();
  ctx.fillStyle = blazerDark;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-40 * s, 0);
  ctx.bezierCurveTo(-44 * s, -40 * s, -42 * s, -74 * s, -26 * s, -86 * s);
  ctx.lineTo(26 * s, -86 * s);
  ctx.bezierCurveTo(42 * s, -74 * s, 44 * s, -40 * s, 40 * s, 0);
  ctx.lineWidth = 2.6 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Crisp cream V-blouse
  ctx.beginPath();
  ctx.moveTo(-17 * s, -86 * s);
  ctx.lineTo(0, -34 * s);
  ctx.lineTo(17 * s, -86 * s);
  ctx.closePath();
  ctx.fillStyle = '#FCF7EC';
  ctx.fill();
  ctx.lineWidth = 2.0 * s;
  ctx.strokeStyle = '#D9CBB2';
  ctx.stroke();

  // Blouse subtle center fold line
  ctx.beginPath();
  ctx.moveTo(0, -68 * s);
  ctx.lineTo(0, -36 * s);
  ctx.strokeStyle = '#CFC0A5';
  ctx.lineWidth = 1.6 * s;
  ctx.stroke();

  // Gold lapel trim + blazer collar notch
  ctx.beginPath();
  ctx.moveTo(-22 * s, -84 * s);
  ctx.lineTo(-12 * s, -58 * s);
  ctx.lineTo(-18 * s, -54 * s);
  ctx.lineTo(0, -30 * s);
  ctx.lineTo(18 * s, -54 * s);
  ctx.lineTo(12 * s, -58 * s);
  ctx.lineTo(22 * s, -84 * s);
  ctx.strokeStyle = '#E6C76B';
  ctx.lineWidth = 3.2 * s;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Gold KasBon lapel pin badge
  drawRoundedRect(ctx, 13 * s, -62 * s, 14 * s, 6.5 * s, 2.5 * s);
  ctx.fillStyle = '#E6C76B';
  ctx.fill();
  ctx.strokeStyle = '#785612';
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();
  ctx.restore();

  // --- 4. Animated Head, Expressive Anime Face & Front Long U-Cut Hair ---
  ctx.save();
  ctx.translate(0, -88 * s);
  ctx.rotate(headTilt);

  // Slender neck + cel-shaded chin shadow
  drawRoundedRect(ctx, -10.5 * s, -16 * s, 21 * s, 24 * s, 8 * s);
  ctx.fillStyle = skinBase;
  ctx.fill();
  ctx.lineWidth = 2.2 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -8 * s, 10 * s, 6 * s, 0, 0, Math.PI);
  ctx.fillStyle = skinShadow;
  ctx.fill();

  // Cute anime ears + swaying gold stud earrings
  ctx.fillStyle = skinBase;
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.ellipse(-30 * s, -42 * s, 4.5 * s, 7.5 * s, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(30 * s, -42 * s, 4.5 * s, 7.5 * s, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F2C94C';
  ctx.strokeStyle = '#8C6214';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.arc(-30.5 * s, -34 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(30.5 * s, -34 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Elegant Anime Face Jawline & Cheek Contour
  ctx.beginPath();
  ctx.moveTo(-29 * s, -52 * s);
  ctx.bezierCurveTo(-30 * s, -22 * s, -16 * s, -9 * s, 0, -8 * s);
  ctx.bezierCurveTo(16 * s, -9 * s, 30 * s, -22 * s, 29 * s, -52 * s);
  ctx.bezierCurveTo(29 * s, -82 * s, -29 * s, -82 * s, -29 * s, -52 * s);
  ctx.closePath();
  ctx.fillStyle = skinBase;
  ctx.fill();
  ctx.lineWidth = 2.4 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Soft rosy anime cheek blush + subtle highlight strokes
  ctx.fillStyle = 'rgba(238, 128, 120, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-17.5 * s, -33 * s, 7 * s, 3.8 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(17.5 * s, -33 * s, 7 * s, 3.8 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anime blush hash marks
  ctx.strokeStyle = 'rgba(218, 92, 92, 0.5)';
  ctx.lineWidth = 1.2 * s;
  ctx.beginPath();
  ctx.moveTo(-20 * s, -32 * s);
  ctx.lineTo(-18 * s, -35 * s);
  ctx.moveTo(-16 * s, -32 * s);
  ctx.lineTo(-14 * s, -35 * s);
  ctx.moveTo(14 * s, -32 * s);
  ctx.lineTo(16 * s, -35 * s);
  ctx.moveTo(18 * s, -32 * s);
  ctx.lineTo(20 * s, -35 * s);
  ctx.stroke();

  // Animated Eyebrows
  const browLift = isSpeaking ? Math.abs(Math.sin(elapsedSec * 4.8)) * 2.4 * s : 0;
  ctx.strokeStyle = '#2A1D19';
  ctx.lineWidth = 2.6 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-20.5 * s, -56.5 * s - browLift);
  ctx.quadraticCurveTo(-13.5 * s, -61.5 * s - browLift, -6.5 * s, -57 * s - browLift);
  ctx.moveTo(6.5 * s, -57 * s - browLift);
  ctx.quadraticCurveTo(13.5 * s, -61.5 * s - browLift, 20.5 * s, -56.5 * s - browLift);
  ctx.stroke();

  // --- Expressive Sparkling Anime Eyes (with smooth blink + gaze) ---
  const gazeX = (pose === 'point' || pose === 'present' ? 1.8 : 0.8) * s;
  const eyePositions = [-13.5 * s, 13.5 * s];
  for (let eIdx = 0; eIdx < eyePositions.length; eIdx += 1) {
    const ex = eyePositions[eIdx];
    const ey = -44 * s;
    const isLeftEye = eIdx === 0;
    const eyeOpenScale = Math.max(0.06, 1 - blinkClose);

    if (blinkClose > 0.72) {
      // Closed graceful curved anime eyelash blink
      ctx.beginPath();
      ctx.moveTo(ex - 7.5 * s, ey + 1 * s);
      ctx.quadraticCurveTo(ex, ey + 5.5 * s, ex + 7.5 * s, ey + 1 * s);
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 2.8 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
    } else {
      ctx.save();
      ctx.translate(ex, ey);
      ctx.scale(1, eyeOpenScale);

      // Sclera
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.2 * s, 7.8 * s, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      // Rich cel-shaded anime iris
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(0, 0, 7.0 * s, 7.5 * s, 0, 0, Math.PI * 2);
      ctx.clip();

      const irisGrad = ctx.createLinearGradient(0, -6 * s, 0, 7 * s);
      irisGrad.addColorStop(0, '#1D120F');
      irisGrad.addColorStop(0.55, '#4A2F24');
      irisGrad.addColorStop(1, '#845843');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(gazeX, 0.5 * s, 5.1 * s, 6.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep pupil
      ctx.fillStyle = '#120A08';
      ctx.beginPath();
      ctx.ellipse(gazeX, 0.3 * s, 2.5 * s, 3.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm lower iris glow crescent
      ctx.strokeStyle = 'rgba(253, 224, 178, 0.72)';
      ctx.lineWidth = 1.4 * s;
      ctx.beginPath();
      ctx.arc(gazeX, 1.0 * s, 3.8 * s, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();

      // Dual anime specular catchlights
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(gazeX - 1.8 * s, -2.5 * s, 1.9 * s, 0, Math.PI * 2);
      ctx.arc(gazeX + 2.0 * s, 2.4 * s, 0.9 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Crisp curved upper anime eyelash + winged outer corner
      ctx.beginPath();
      ctx.moveTo(-7.8 * s, -1.5 * s);
      ctx.quadraticCurveTo(0, -9.5 * s, 7.8 * s, -1.5 * s);
      if (isLeftEye) {
        ctx.moveTo(-7.8 * s, -1.5 * s);
        ctx.lineTo(-9.8 * s, -3.5 * s);
      } else {
        ctx.moveTo(7.8 * s, -1.5 * s);
        ctx.lineTo(9.8 * s, -3.5 * s);
      }
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = 2.8 * s;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Subtle lower lash hint
      ctx.beginPath();
      ctx.moveTo(-4.5 * s, 7.4 * s);
      ctx.quadraticCurveTo(0, 8.4 * s, 4.5 * s, 7.4 * s);
      ctx.strokeStyle = 'rgba(23, 16, 14, 0.45)';
      ctx.lineWidth = 1.2 * s;
      ctx.stroke();

      ctx.restore();
    }
  }

  // Delicate anime nose
  ctx.beginPath();
  ctx.moveTo(-0.5 * s, -38 * s);
  ctx.quadraticCurveTo(2.4 * s, -33.5 * s, -0.5 * s, -32.5 * s);
  ctx.strokeStyle = '#C98A68';
  ctx.lineWidth = 1.8 * s;
  ctx.lineCap = 'round';
  ctx.stroke();

  // --- Animated Anime Lip-Sync Mouth ---
  const mouthY = -23 * s;
  if (isSpeaking) {
    const wave =
      0.5 +
      0.32 * Math.sin(elapsedSec * 15.5) +
      0.18 * Math.cos(elapsedSec * 9.2);
    const openDepth = (2.8 + wave * 6.8) * s;
    const halfW = (9.6 - wave * 1.4) * s;

    ctx.beginPath();
    ctx.moveTo(-halfW, mouthY);
    ctx.quadraticCurveTo(0, mouthY + 1.5 * s, halfW, mouthY);
    ctx.quadraticCurveTo(
      halfW * 0.85,
      mouthY + openDepth + 2.8 * s,
      0,
      mouthY + openDepth + 3.2 * s
    );
    ctx.quadraticCurveTo(
      -halfW * 0.85,
      mouthY + openDepth + 2.8 * s,
      -halfW,
      mouthY
    );
    ctx.closePath();
    ctx.fillStyle = '#8F3134';
    ctx.fill();

    // Clean upper teeth arc
    ctx.beginPath();
    ctx.moveTo(-halfW * 0.72, mouthY + 0.8 * s);
    ctx.quadraticCurveTo(0, mouthY + 2.2 * s, halfW * 0.72, mouthY + 0.8 * s);
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = Math.max(1.6, 2.2 * s);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Tongue highlight when mouth opens wider
    if (openDepth > 4.5 * s) {
      ctx.beginPath();
      ctx.ellipse(
        0,
        mouthY + openDepth * 0.85,
        halfW * 0.45,
        openDepth * 0.28,
        0,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = '#E87E82';
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(-halfW, mouthY);
    ctx.quadraticCurveTo(0, mouthY + 1.5 * s, halfW, mouthY);
    ctx.quadraticCurveTo(
      halfW * 0.85,
      mouthY + openDepth + 2.8 * s,
      0,
      mouthY + openDepth + 3.2 * s
    );
    ctx.quadraticCurveTo(
      -halfW * 0.85,
      mouthY + openDepth + 2.8 * s,
      -halfW,
      mouthY
    );
    ctx.strokeStyle = '#4B1618';
    ctx.lineWidth = 1.6 * s;
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-9.2 * s, mouthY + 0.4 * s);
    ctx.quadraticCurveTo(0, mouthY + 6.5 * s, 9.2 * s, mouthY + 0.4 * s);
    ctx.strokeStyle = '#A84846';
    ctx.lineWidth = 2.6 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // --- Front Long U-Cut Hair Locks (Cascading gracefully over shoulders + curtain bangs!) ---
  const frontSwayL = Math.sin(elapsedSec * 2.5 - 0.9) * 2.8 * s;
  const frontSwayR = Math.sin(elapsedSec * 2.5 - 1.1) * 2.8 * s;

  // Left long U-cut shoulder lock
  ctx.beginPath();
  ctx.moveTo(-29 * s, -62 * s);
  ctx.bezierCurveTo(-40 * s, -32 * s, -42 * s + frontSwayL, 12 * s, -26 * s + frontSwayL, 38 * s);
  ctx.quadraticCurveTo(-18 * s + frontSwayL, 42 * s, -16 * s + frontSwayL, 26 * s);
  ctx.bezierCurveTo(-24 * s + frontSwayL * 0.5, 4 * s, -26 * s, -26 * s, -23 * s, -52 * s);
  ctx.closePath();
  ctx.fillStyle = hairBase;
  ctx.fill();
  ctx.lineWidth = 2.3 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Right long U-cut shoulder lock
  ctx.beginPath();
  ctx.moveTo(29 * s, -62 * s);
  ctx.bezierCurveTo(40 * s, -32 * s, 42 * s + frontSwayR, 12 * s, 26 * s + frontSwayR, 38 * s);
  ctx.quadraticCurveTo(18 * s + frontSwayR, 42 * s, 16 * s + frontSwayR, 26 * s);
  ctx.bezierCurveTo(24 * s + frontSwayR * 0.5, 4 * s, 26 * s, -26 * s, 23 * s, -52 * s);
  ctx.closePath();
  ctx.fillStyle = hairBase;
  ctx.fill();
  ctx.lineWidth = 2.3 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Top crown + parted airy curtain bangs
  ctx.beginPath();
  ctx.moveTo(-34 * s, -44 * s);
  ctx.bezierCurveTo(-36 * s, -84 * s, -16 * s, -94 * s, 0, -94 * s);
  ctx.bezierCurveTo(16 * s, -94 * s, 36 * s, -84 * s, 34 * s, -44 * s);
  // Right curtain bang curve
  ctx.bezierCurveTo(26 * s, -60 * s, 16 * s, -68 * s, 3 * s, -72 * s);
  // Center soft bang strand
  ctx.quadraticCurveTo(0, -56 * s, -5 * s, -54 * s);
  ctx.quadraticCurveTo(-2 * s, -66 * s, -3 * s, -73 * s);
  // Left curtain bang curve
  ctx.bezierCurveTo(-16 * s, -68 * s, -26 * s, -58 * s, -34 * s, -44 * s);
  ctx.closePath();
  ctx.fillStyle = hairBase;
  ctx.fill();
  ctx.lineWidth = 2.4 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Glossy anime hair sheen halo across crown + front locks
  ctx.beginPath();
  ctx.moveTo(-19 * s, -76 * s);
  ctx.quadraticCurveTo(-8 * s, -82 * s, -2 * s, -79 * s);
  ctx.moveTo(5 * s, -79 * s);
  ctx.quadraticCurveTo(13 * s, -82 * s, 21 * s, -75 * s);
  ctx.moveTo(-30 * s + frontSwayL * 0.4, -12 * s);
  ctx.quadraticCurveTo(-31 * s + frontSwayL * 0.7, 6 * s, -25 * s + frontSwayL * 0.9, 20 * s);
  ctx.moveTo(30 * s + frontSwayR * 0.4, -12 * s);
  ctx.quadraticCurveTo(31 * s + frontSwayR * 0.7, 6 * s, 25 * s + frontSwayR * 0.9, 20 * s);
  ctx.strokeStyle = hairSheen;
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore(); // End head transform

  // --- 5. Foreground Animated Right Arm & Expressive Hand Gesture ---
  ctx.save();
  const rShoulderX = 28 * s;
  const rShoulderY = -78 * s;
  let rHandX = 56 * s;
  let rHandY = -104 * s;
  let rElbowX = 56 * s;
  let rElbowY = -68 * s;

  if (pose === 'wave') {
    const wave = Math.sin(elapsedSec * 7.8) * 11 * s;
    rHandX = 56 * s + wave;
    rHandY = -126 * s + Math.cos(elapsedSec * 7.8) * 5 * s;
    rElbowX = 54 * s;
    rElbowY = -74 * s;
  } else if (pose === 'point' || pose === 'present') {
    const pulse = Math.sin(elapsedSec * 4.8) * 4 * s;
    if (pointTarget) {
      const dx = Math.max(46 * s, Math.min(82 * s, pointTarget.x - cx));
      const dy = Math.max(-145 * s, Math.min(-72 * s, pointTarget.y - (baseY + bobY)));
      rHandX = dx * 0.56 + pulse;
      rHandY = dy * 0.56 + Math.cos(elapsedSec * 4.8) * 3 * s;
    } else {
      rHandX = 68 * s + pulse;
      rHandY = -108 * s;
    }
    rElbowX = 52 * s;
    rElbowY = -66 * s;
  } else if (pose === 'sparkle' || pose === 'cheer' || pose === 'cta') {
    const lift = Math.sin(elapsedSec * 5.8) * 4.5 * s;
    rHandX = 58 * s + Math.cos(elapsedSec * 5.8) * 3.5 * s;
    rHandY = -120 * s + lift;
    rElbowX = 54 * s;
    rElbowY = -72 * s;
  }

  // Sleeve outline & fill
  ctx.beginPath();
  ctx.moveTo(rShoulderX, rShoulderY);
  ctx.quadraticCurveTo(rElbowX, rElbowY, rHandX, rHandY);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 21 * s;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.strokeStyle = blazerMain;
  ctx.lineWidth = 15.8 * s;
  ctx.stroke();

  // Cream blouse sleeve cuff peek
  ctx.beginPath();
  ctx.arc(rHandX, rHandY, 9.2 * s, 0, Math.PI * 2);
  ctx.fillStyle = '#FCF7EC';
  ctx.fill();
  ctx.lineWidth = 1.8 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Animated expressive anime hand / fingers
  const handAngle = Math.atan2(rHandY - rElbowY, rHandX - rElbowX);
  ctx.save();
  ctx.translate(rHandX, rHandY);
  ctx.rotate(handAngle * 0.25);
  ctx.beginPath();
  ctx.ellipse(2 * s, -2 * s, 8.2 * s, 9.4 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = skinBase;
  ctx.fill();
  ctx.lineWidth = 2.0 * s;
  ctx.strokeStyle = inkColor;
  ctx.stroke();

  // Presenting / pointing finger tip
  if (pose === 'point' || pose === 'present') {
    ctx.beginPath();
    ctx.moveTo(6 * s, -4 * s);
    ctx.lineTo(17 * s, -6 * s);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 6.2 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = skinBase;
    ctx.lineWidth = 3.2 * s;
    ctx.stroke();
  }
  ctx.restore();

  // Twinkling anime sparkles around her gesturing hand
  drawFourPointStar(
    ctx,
    rHandX + 12 * s,
    rHandY - 14 * s,
    8.5 * s * (0.85 + 0.28 * Math.sin(elapsedSec * 7.2)),
    '#FDE68A',
    elapsedSec * 1.8,
    0.95
  );
  drawFourPointStar(
    ctx,
    rHandX - 10 * s,
    rHandY - 22 * s,
    5.5 * s * (0.8 + 0.25 * Math.cos(elapsedSec * 6.0)),
    '#FFFFFF',
    -elapsedSec * 1.4,
    0.85
  );

  ctx.restore(); // End right arm
  ctx.restore(); // End Soraya rig
}

function drawAnimeDaylightSceneBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedSec: number,
  _sceneProgress: number,
  accentColor: string
): void {
  const backdropImg = promoScreenshotCache.get(ANIME_DAYLIGHT_BACKDROP_URL);
  ctx.save();

  // Rich professional indoor financial studio base gradient matching Soraya's office desk setting
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0D2619');
  bg.addColorStop(0.45, '#153823');
  bg.addColorStop(1, '#1A1813');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  if (backdropImg && backdropImg.complete && backdropImg.naturalWidth > 0) {
    const imgRatio = backdropImg.naturalWidth / backdropImg.naturalHeight;
    const canvasRatio = width / height;
    const zoom = 1.05 + Math.sin(elapsedSec * 0.38) * 0.02;
    let drawW = width * zoom;
    let drawH = drawW / imgRatio;
    if (drawH < height * zoom) {
      drawH = height * zoom;
      drawW = drawH * imgRatio;
    }
    if (canvasRatio > imgRatio && drawW < width * zoom) {
      drawW = width * zoom;
      drawH = drawW / imgRatio;
    }
    const panX = ((width - drawW) / 2) + Math.sin(elapsedSec * 0.32) * (drawW - width) * 0.2;
    const panY = ((height - drawH) / 2) + Math.cos(elapsedSec * 0.28) * (drawH - height) * 0.12;

    ctx.save();
    ctx.globalAlpha = 0.38; // Harmonized soft indoor window view texture
    ctx.drawImage(backdropImg, panX, panY, drawW, drawH);
    ctx.restore();
  }

  // Warm indoor professional studio color grade + rich dark emerald scrim for seamless blending
  const scrim = ctx.createLinearGradient(0, 0, width, height);
  scrim.addColorStop(0, 'rgba(11, 35, 22, 0.84)');
  scrim.addColorStop(0.5, 'rgba(17, 48, 30, 0.72)');
  scrim.addColorStop(1, 'rgba(14, 22, 17, 0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, height);

  // Warm indoor golden desk window rim glow positioned right behind Soraya's desk area
  const sunGlow = ctx.createRadialGradient(
    width * 0.34,
    height * 0.45,
    20,
    width * 0.34,
    height * 0.45,
    Math.max(width, height) * 0.62
  );
  sunGlow.addColorStop(0, 'rgba(230, 199, 107, 0.28)');
  sunGlow.addColorStop(0.5, `${accentColor}1A`);
  sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  ctx.restore();
}

function drawFittedScreenShot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  scrX: number,
  scrY: number,
  scrW: number,
  scrH: number,
  zoom: number,
  hotspotX: number,
  hotspotY: number,
  offsetX = 0
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const scrRatio = scrW / scrH;
  let dw = scrW * zoom;
  let dh = dw / imgRatio;
  if (dh < scrH * zoom) {
    dh = scrH * zoom;
    dw = dh * imgRatio;
  }
  if (scrRatio > imgRatio && dw < scrW * zoom) {
    dw = scrW * zoom;
    dh = dw / imgRatio;
  }
  const dx = scrX - (dw - scrW) * hotspotX + offsetX;
  const dy = scrY - (dh - scrH) * hotspotY;
  ctx.drawImage(img, dx, dy, dw, dh);
}



function drawNewSorayaCommercialCard(
  ctx: CanvasRenderingContext2D,
  params: {
    drawX: number;
    drawY: number;
    drawW: number;
    drawH: number;
    frameRadius: number;
    scene: PromoSceneSpec;
    prevScene?: PromoSceneSpec | null;
    elapsedSec: number;
    sceneProgress: number;
  }
): { loaded: boolean } {
  const { drawX, drawY, drawW, drawH, scene, prevScene, elapsedSec, sceneProgress } =
    params;

  const currUrl = scene.sorayaAssetUrl;
  const prevUrl = prevScene ? prevScene.sorayaAssetUrl : currUrl;
  const currImg = promoScreenshotCache.get(currUrl);
  const prevImg = prevUrl !== currUrl ? promoScreenshotCache.get(prevUrl) : undefined;

  if (!currImg || !currImg.complete || currImg.naturalWidth <= 0) {
    return { loaded: false };
  }

  const sceneElapsedSec = sceneProgress * scene.durationSec;
  const poseCrossfadeT =
    prevScene && prevUrl !== currUrl
      ? easeInOutCubic(Math.min(1, sceneElapsedSec / 0.65))
      : 1;

  // Continuous smooth anime breathing & gentle sway for a lively, organic feel
  const breathY = Math.sin(elapsedSec * 2.15) * 3.6;
  const swayX = Math.sin(elapsedSec * 1.45) * 2.8;
  const swayRot = Math.sin(elapsedSec * 1.55) * 0.006;
  const breathScale = 1.025 + Math.sin(elapsedSec * 2.15) * 0.009;

  ctx.save();

  // 1. Luminous golden-emerald ambient background glow / halo for seamless blending into backdrop
  const halo = ctx.createRadialGradient(
    drawX + drawW * 0.5,
    drawY + drawH * 0.45,
    drawW * 0.12,
    drawX + drawW * 0.5,
    drawY + drawH * 0.48,
    Math.max(drawW, drawH) * 0.75
  );
  halo.addColorStop(0, `${scene.accentColor}40`);
  halo.addColorStop(0.5, 'rgba(230, 199, 107, 0.22)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(
    drawX - drawW * 0.25,
    drawY - drawH * 0.2,
    drawW * 1.5,
    drawH * 1.4
  );

  // 2. Soft organic grounding contact shadow ellipse at her feet for seamless 3D depth
  ctx.fillStyle = 'rgba(7, 20, 12, 0.45)';
  ctx.beginPath();
  ctx.ellipse(
    drawX + drawW * 0.5,
    drawY + drawH - 4,
    drawW * 0.32,
    drawH * 0.06,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // 3. Render Soraya transparent cutout PNG seamlessly integrated into the video background
  const cx = drawX + drawW * 0.5;
  const cy = drawY + drawH * 0.55;
  ctx.translate(cx + swayX, cy + breathY);
  ctx.rotate(swayRot);
  ctx.scale(breathScale, breathScale);
  ctx.translate(-cx, -cy);

  const drawCutoutImage = (img: HTMLImageElement) => {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = drawW / drawH;
    let dw = drawW * 1.06;
    let dh = dw / imgRatio;
    if (boxRatio < imgRatio) {
      dh = drawH * 1.06;
      dw = dh * imgRatio;
    }
    const dx = drawX + (drawW - dw) * 0.5;
    const dy = drawY + (drawH - dh) * 0.06;
    ctx.drawImage(img, dx, dy, dw, dh);
  };

  if (
    prevImg &&
    poseCrossfadeT < 0.999 &&
    prevImg.complete &&
    prevImg.naturalWidth > 0
  ) {
    ctx.save();
    ctx.globalAlpha = 1 - poseCrossfadeT;
    drawCutoutImage(prevImg);
    ctx.restore();
  }

  ctx.save();
  ctx.globalAlpha = poseCrossfadeT;
  drawCutoutImage(currImg);
  ctx.restore();

  // 4. Soft twinkling anime highlights and sparkles around Soraya for dynamic liveliness
  drawFourPointStar(
    ctx,
    drawX + drawW * 0.16,
    drawY + drawH * 0.18 + Math.sin(elapsedSec * 2.8) * 7,
    Math.max(7, drawW * 0.024) * (0.8 + 0.3 * Math.sin(elapsedSec * 5.8)),
    '#FDE68A',
    elapsedSec * 1.2,
    0.9
  );
  drawFourPointStar(
    ctx,
    drawX + drawW * 0.84,
    drawY + drawH * 0.32 + Math.cos(elapsedSec * 2.4) * 8,
    Math.max(6, drawW * 0.02) * (0.8 + 0.3 * Math.cos(elapsedSec * 5.0)),
    '#FFFFFF',
    -elapsedSec * 1.4,
    0.85
  );

  ctx.restore();
  return { loaded: true };
}

const OPENING_HOLD_SEC = 2.25;
const OPENING_FADE_SEC = 0.75;
const OPENING_TOTAL_SEC = OPENING_HOLD_SEC + OPENING_FADE_SEC;

function drawAnimeOpeningMascotStage(
  ctx: CanvasRenderingContext2D,
  params: {
    width: number;
    height: number;
    aspectRatio: PromoAspectRatio;
    elapsedSec: number;
    openingAlpha: number;
    activeVersion: string;
    accentColor: string;
    showInteractiveOverlays: boolean;
  }
): boolean {
  const {
    width,
    height,
    aspectRatio,
    elapsedSec,
    openingAlpha,
    activeVersion,
    accentColor,
    showInteractiveOverlays,
  } = params;

  const mascotImg = promoScreenshotCache.get(SORAYA_OPENING_MASCOT_URL);
  if (!mascotImg || !mascotImg.complete || mascotImg.naturalWidth <= 0) {
    return false;
  }

  const openingProgress = Math.max(0, Math.min(1, elapsedSec / OPENING_TOTAL_SEC));
  const fadeDriftScale = 1 + (1 - openingAlpha) * 0.025;
  const kenBurnsZoom = 1.032 - easeInOutCubic(openingProgress) * 0.032;
  const gentleFloatY = Math.sin(elapsedSec * 2.2) * 3;
  const imgRatio = mascotImg.naturalWidth / mascotImg.naturalHeight;

  const drawFramedPoster = (cardX: number, cardY: number, cardW: number, cardH: number, radius: number) => {
    // Warm golden-emerald ambient glow behind the mascot card
    const halo = ctx.createRadialGradient(
      cardX + cardW * 0.5,
      cardY + cardH * 0.45,
      cardW * 0.15,
      cardX + cardW * 0.5,
      cardY + cardH * 0.48,
      Math.max(cardW, cardH) * 0.75
    );
    halo.addColorStop(0, 'rgba(230, 199, 107, 0.36)');
    halo.addColorStop(0.55, `${accentColor}1E`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.save();
    ctx.fillStyle = halo;
    ctx.fillRect(cardX - cardW * 0.18, cardY - cardH * 0.14, cardW * 1.36, cardH * 1.28);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
    ctx.shadowBlur = Math.round(cardW * 0.06);
    ctx.shadowOffsetY = Math.round(cardH * 0.016);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.fillStyle = '#142C1E';
    ctx.fill();
    ctx.restore();

    // Clipped official Soraya mascot artwork with smooth Ken Burns zoom
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
    ctx.clip();

    const drawW = cardW * kenBurnsZoom * fadeDriftScale;
    const drawH = drawW / imgRatio;
    const dx = cardX + (cardW - drawW) * 0.5;
    const dy = cardY + (cardH - drawH) * 0.5 + gentleFloatY * 0.35;
    ctx.drawImage(mascotImg, dx, dy, drawW, drawH);

    // Subtle twinkling anime highlights
    const sparkles = [
      { rx: 0.24, ry: 0.16, phase: 0.2, size: cardW * 0.014 },
      { rx: 0.76, ry: 0.28, phase: 1.9, size: cardW * 0.012 },
      { rx: 0.66, ry: 0.62, phase: 3.4, size: cardW * 0.011 },
    ];
    for (const sp of sparkles) {
      const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * 4.4 + sp.phase), 2);
      const sx = cardX + cardW * sp.rx;
      const sy = cardY + cardH * sp.ry;
      const r = sp.size * (0.75 + pulse * 0.35);
      ctx.save();
      ctx.translate(sx, sy);
      ctx.globalAlpha *= pulse * 0.85;
      ctx.fillStyle = '#FFF7D1';
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.quadraticCurveTo(0, 0, 0, r);
      ctx.quadraticCurveTo(0, 0, -r, 0);
      ctx.quadraticCurveTo(0, 0, 0, -r);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Crisp golden commercial border
    ctx.save();
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, radius);
    const borderGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    borderGrad.addColorStop(0, 'rgba(244, 217, 134, 0.96)');
    borderGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.62)');
    borderGrad.addColorStop(1, 'rgba(230, 199, 107, 0.9)');
    ctx.strokeStyle = borderGrad;
    ctx.lineWidth = Math.max(3, Math.round(cardW * 0.0055));
    ctx.stroke();

    drawRoundedRect(ctx, cardX + 5, cardY + 5, cardW - 10, cardH - 10, Math.max(8, radius - 4));
    ctx.strokeStyle = 'rgba(12, 33, 21, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  };

  ctx.save();
  ctx.globalAlpha = openingAlpha;

  if (aspectRatio === '9:16') {
    const padX = Math.round(width * 0.06);
    const maxW = width - padX * 2;

    const badgeFont = Math.round(width * 0.023);
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    const badgeLabel = `CENDANA ${activeVersion.toUpperCase()} · MASKOT SORAYA AI`;
    const badgeW = Math.min(maxW * 0.78, ctx.measureText(badgeLabel).width + badgeFont * 1.6);
    const badgeH = Math.round(badgeFont * 1.95);
    const badgeY = Math.round(height * 0.042);
    drawRoundedRect(ctx, padX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(12, 33, 21, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 199, 107, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F2D57E';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeLabel, padX + badgeFont * 0.8, badgeY + badgeH / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText('OPENING', width - padX, badgeY + badgeH * 0.68);
    ctx.textAlign = 'left';

    const cardW = Math.round(width * 0.88);
    const cardH = Math.round(cardW / imgRatio);
    const cardX = Math.round((width - cardW) * 0.5);
    const cardY = Math.round(height * 0.095);

    drawFramedPoster(cardX, cardY, cardW, cardH, Math.round(width * 0.034));

    if (showInteractiveOverlays) {
      drawComicSfxBurst(
        ctx,
        'KENALAN YUK!',
        Math.min(width - padX - 74, cardX + cardW - 22),
        cardY + 18,
        Math.max(13, Math.round(width * 0.025)),
        openingProgress
      );
    }

    const ctaY = Math.min(Math.round(height * 0.905), cardY + cardH + Math.round(height * 0.028));
    drawCustomerReactionBubble(
      ctx,
      'Maskot Resmi Soraya AI · Asisten Keuanganmu!',
      width * 0.5,
      ctaY,
      Math.round(width * 0.024),
      Math.min(1, openingProgress * 1.35),
      Math.round(maxW * 0.94),
      false
    );

    ctx.fillStyle = '#F2D57E';
    ctx.font = `800 ${Math.round(width * 0.023)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `CENDANA ${activeVersion} · Opening Resmi · ${HOSTING_DOMAIN_LABEL}`,
      padX,
      Math.round(height * 0.968)
    );
  } else {
    const padX = Math.round(width * 0.048);
    const cardH = Math.round(height * 0.855);
    const cardW = Math.round(cardH * imgRatio);
    const cardX = width - padX - cardW;
    const cardY = Math.round((height - cardH) * 0.5);
    const colLeftW = Math.max(360, cardX - padX - Math.round(width * 0.035));

    const badgeFont = Math.round(height * 0.023);
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    const badgeText = `CENDANA ${activeVersion.toUpperCase()} · MASKOT SORAYA AI  ·  OPENING`;
    const badgeW = Math.min(colLeftW, ctx.measureText(badgeText).width + badgeFont * 1.8);
    const badgeH = Math.round(badgeFont * 2.05);
    const badgeY = Math.round(height * 0.068);
    drawRoundedRect(ctx, padX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(12, 33, 21, 0.82)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 199, 107, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F2D57E';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, padX + badgeFont * 0.9, badgeY + badgeH / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';

    drawFramedPoster(cardX, cardY, cardW, cardH, Math.round(height * 0.028));

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 ${Math.round(height * 0.046)}px "Plus Jakarta Sans", sans-serif`;
    const nextY = drawWrappedText(
      ctx,
      'Kenalan Sama Soraya AI, Maskot & Asisten Keuanganmu!',
      padX,
      Math.round(height * 0.178),
      colLeftW,
      Math.round(height * 0.058),
      2
    );

    const afterBubbleY = drawCartoonSpeechBubble(ctx, {
      x: padX,
      y: nextY + Math.round(height * 0.024),
      w: colLeftW,
      speaker: 'SORAYA AI',
      text: 'Hai! Aku Soraya! Yuk kelola uang, budget, scan struk belanja & tabungan lebih cerdas bersama CENDANA!',
      accentColor,
      elapsedSec,
      sceneProgress: openingProgress,
      tailPointX: padX + colLeftW,
      tailDirection: 'right',
      fontSize: Math.round(height * 0.024),
    });

    if (showInteractiveOverlays) {
      drawComicSfxBurst(
        ctx,
        'KENALAN YUK!',
        cardX + 18,
        Math.max(76, cardY + 20),
        Math.max(14, Math.round(height * 0.024)),
        openingProgress
      );

      const chipFont = Math.round(height * 0.022);
      const chipY = afterBubbleY + Math.round(height * 0.036);
      const chipScale = 0.9 + easeOutBack(Math.min(1, openingProgress * 2.2)) * 0.1;
      drawInteractiveCalloutChip(
        ctx,
        'Maskot Resmi Soraya AI',
        accentColor,
        padX,
        chipY,
        chipFont,
        chipScale,
        openingAlpha,
        false
      );
      drawInteractiveCalloutChip(
        ctx,
        `Gratis Starter · ${HOSTING_DOMAIN_LABEL}`,
        '#E6C76B',
        padX,
        chipY + Math.round(chipFont * 2.6),
        chipFont,
        chipScale,
        openingAlpha,
        false
      );
    }

    ctx.fillStyle = '#F2D57E';
    ctx.font = `800 ${Math.round(height * 0.023)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `CENDANA ${activeVersion} · Opening Resmi · ${HOSTING_DOMAIN_LABEL}`,
      padX,
      Math.round(height * 0.942)
    );
  }

  ctx.restore();
  return true;
}

function drawAnimeSorayaCommercialPresenter(
  ctx: CanvasRenderingContext2D,
  params: {
    x: number;
    y: number;
    w: number;
    h: number;
    pose: SorayaCartoonPose;
    elapsedSec: number;
    sceneProgress: number;
    accentColor: string;
    isLandscape: boolean;
    pointTarget?: { x: number; y: number };
  }
): void {
  const { x, y, w, h, pose, elapsedSec, sceneProgress, pointTarget } = params;
  drawCartoonSoraya(
    ctx,
    x + w * 0.5,
    y + h,
    h,
    pose,
    elapsedSec,
    sceneProgress,
    pointTarget
  );
}

function drawCartoonCustomer(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  charHeight: number,
  elapsedSec: number,
  sceneProgress: number
): void {
  const enter = easeOutBack(Math.min(1, (sceneProgress - 0.05) * 3.8));
  const exitFade = sceneProgress > 0.92 ? Math.max(0.2, 1 - (sceneProgress - 0.92) / 0.08) : 1;
  const s = charHeight / 100;
  const excitedNod =
    sceneProgress > 0.38
      ? Math.abs(Math.sin((sceneProgress - 0.38) * Math.PI * 5)) * 3.2 * s
      : Math.sin(elapsedSec * 3.2) * 1.4 * s;
  const blinkPhase = ((elapsedSec + 1.55) * 0.32) % 1;
  const isBlinking = blinkPhase > 0.93;

  ctx.save();
  ctx.globalAlpha = Math.min(1, enter * 1.15) * exitFade;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY - 2 * s, 25 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(cx, baseY + (1 - enter) * 18 * s);
  ctx.scale(0.82 + enter * 0.18, 0.82 + enter * 0.18);

  // Casual hoodie / jacket torso (warm sage & terracotta accent)
  ctx.beginPath();
  ctx.moveTo(-20 * s, -6 * s);
  ctx.quadraticCurveTo(-21 * s, -38 * s, -12 * s, -43 * s);
  ctx.lineTo(12 * s, -43 * s);
  ctx.quadraticCurveTo(21 * s, -38 * s, 20 * s, -6 * s);
  ctx.closePath();
  ctx.fillStyle = '#294D40';
  ctx.fill();
  ctx.lineWidth = 2.1 * s;
  ctx.strokeStyle = '#0D2118';
  ctx.stroke();

  // Warm cream inner shirt + golden collar drawstring
  ctx.beginPath();
  ctx.moveTo(-7.5 * s, -43 * s);
  ctx.lineTo(0, -28 * s);
  ctx.lineTo(7.5 * s, -43 * s);
  ctx.closePath();
  ctx.fillStyle = '#F7F1E3';
  ctx.fill();

  // Hand holding smartphone / raising thumbs-up when impressed!
  const armWave = sceneProgress > 0.38 ? Math.sin(elapsedSec * 7) * 3 * s : 0;
  ctx.beginPath();
  ctx.moveTo(-14 * s, -36 * s);
  ctx.quadraticCurveTo(-24 * s, -30 * s, -22 * s, -44 * s + armWave);
  ctx.strokeStyle = '#294D40';
  ctx.lineWidth = 7.4 * s;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Little phone in customer's hand
  drawRoundedRect(ctx, -27 * s, -54 * s + armWave, 9 * s, 14 * s, 2.2 * s);
  ctx.fillStyle = '#111915';
  ctx.fill();
  ctx.strokeStyle = '#E6C76B';
  ctx.lineWidth = 1.2 * s;
  ctx.stroke();
  drawRoundedRect(ctx, -25.6 * s, -52.2 * s + armWave, 6.2 * s, 10.4 * s, 1.2 * s);
  ctx.fillStyle = '#34D399';
  ctx.fill();

  // Head nodding toward Soraya (left side)
  ctx.save();
  ctx.translate(0, -45 * s + excitedNod);
  ctx.rotate(sceneProgress > 0.38 ? -0.05 : -0.02);

  // Neck
  drawRoundedRect(ctx, -5 * s, -7 * s, 10 * s, 11 * s, 4 * s);
  ctx.fillStyle = '#DFB28E';
  ctx.fill();

  // Short stylish hair back
  ctx.beginPath();
  ctx.ellipse(0, -25 * s, 18.5 * s, 19.5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#241D1A';
  ctx.fill();

  // Face oval
  ctx.beginPath();
  ctx.ellipse(0, -23 * s, 15.8 * s, 17.5 * s, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ECC5A6';
  ctx.fill();
  ctx.lineWidth = 1.8 * s;
  ctx.strokeStyle = '#4A2B1B';
  ctx.stroke();

  // Top wavy cartoon hair
  ctx.beginPath();
  ctx.moveTo(-16.5 * s, -24.5 * s);
  ctx.quadraticCurveTo(-17 * s, -43 * s, 1 * s, -43 * s);
  ctx.quadraticCurveTo(17.5 * s, -42.5 * s, 16.8 * s, -24 * s);
  ctx.quadraticCurveTo(8 * s, -34 * s, -3 * s, -32 * s);
  ctx.quadraticCurveTo(-11 * s, -33 * s, -16.5 * s, -24.5 * s);
  ctx.closePath();
  ctx.fillStyle = '#241D1A';
  ctx.fill();

  // Friendly round glasses
  const lookLeft = -1.2 * s;
  ctx.strokeStyle = '#C8AD7F';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  ctx.arc(-6.2 * s, -24 * s, 4.4 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6.2 * s, -24 * s, 4.4 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-1.8 * s, -24 * s);
  ctx.lineTo(1.8 * s, -24 * s);
  ctx.stroke();

  // Eyes behind glasses
  if (isBlinking) {
    ctx.strokeStyle = '#231915';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.moveTo(-8.8 * s, -24 * s);
    ctx.lineTo(-3.6 * s, -24 * s);
    ctx.moveTo(3.6 * s, -24 * s);
    ctx.lineTo(8.8 * s, -24 * s);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-6.2 * s, -24 * s, 2.9 * s, 0, Math.PI * 2);
    ctx.arc(6.2 * s, -24 * s, 2.9 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#231915';
    ctx.beginPath();
    ctx.arc(-6.2 * s + lookLeft, -24 * s, 1.9 * s, 0, Math.PI * 2);
    ctx.arc(6.2 * s + lookLeft, -24 * s, 1.9 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5.6 * s + lookLeft, -24.9 * s, 0.75 * s, 0, Math.PI * 2);
    ctx.arc(6.8 * s + lookLeft, -24.9 * s, 0.75 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  // Impressed cheerful smile / excited grin
  const smileY = -14.8 * s;
  if (sceneProgress > 0.36 && sceneProgress < 0.78) {
    ctx.beginPath();
    ctx.moveTo(-4.8 * s, smileY);
    ctx.quadraticCurveTo(0, smileY + 0.6 * s, 4.8 * s, smileY);
    ctx.quadraticCurveTo(3.8 * s, smileY + 4.4 * s, 0, smileY + 4.6 * s);
    ctx.quadraticCurveTo(-3.8 * s, smileY + 4.4 * s, -4.8 * s, smileY);
    ctx.closePath();
    ctx.fillStyle = '#8F2D2D';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-3.5 * s, smileY + 0.4 * s);
    ctx.quadraticCurveTo(0, smileY + 1.0 * s, 3.5 * s, smileY + 0.4 * s);
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = Math.max(1.1, 1.2 * s);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-4.8 * s, smileY);
    ctx.quadraticCurveTo(0, smileY + 3.6 * s, 4.8 * s, smileY);
    ctx.strokeStyle = '#8F3C37';
    ctx.lineWidth = 1.9 * s;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

function drawComicSfxBurst(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  fontSize: number,
  sceneProgress: number
): void {
  if (sceneProgress < 0.22 || sceneProgress > 0.9 || !text) return;
  const pop = easeOutBack(Math.min(1, (sceneProgress - 0.22) / 0.18));
  const exit = sceneProgress > 0.8 ? Math.max(0, 1 - (sceneProgress - 0.8) / 0.1) : 1;

  ctx.save();
  ctx.globalAlpha = exit;
  ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const padX = Math.round(fontSize * 0.95);
  const bw = ctx.measureText(text).width + padX * 2;
  const bh = Math.round(fontSize * 2.15);

  ctx.translate(cx, cy);
  ctx.rotate(-0.07);
  ctx.scale(0.5 + pop * 0.5, 0.5 + pop * 0.5);

  // Comic ink shadow
  drawRoundedRect(ctx, -bw / 2 + 3, -bh / 2 + 4, bw, bh, Math.round(fontSize * 0.65));
  ctx.fillStyle = '#0B1710';
  ctx.fill();

  drawRoundedRect(ctx, -bw / 2, -bh / 2, bw, bh, Math.round(fontSize * 0.65));
  ctx.fillStyle = '#FACC15';
  ctx.fill();
  ctx.lineWidth = Math.max(2, fontSize * 0.14);
  ctx.strokeStyle = '#0F2D1D';
  ctx.stroke();

  ctx.fillStyle = '#0F2D1D';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

function drawInteractiveCalloutChip(
  ctx: CanvasRenderingContext2D,
  text: string,
  accentColor: string,
  x: number,
  y: number,
  fontSize: number,
  scale: number,
  alpha: number,
  alignRight = false
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.font = `800 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  const padX = Math.round(fontSize * 0.85);
  const dotR = Math.max(3, Math.round(fontSize * 0.24));
  const textW = ctx.measureText(text).width;
  const pillW = padX * 2 + dotR * 2 + Math.round(fontSize * 0.5) + textW;
  const pillH = Math.round(fontSize * 2.1);
  const drawX = alignRight ? x - pillW : x;

  ctx.globalAlpha = alpha;
  ctx.translate(drawX + pillW / 2, y + pillH / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(drawX + pillW / 2), -(y + pillH / 2));

  ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
  ctx.shadowBlur = Math.round(fontSize * 0.85);
  ctx.shadowOffsetY = Math.round(fontSize * 0.24);

  drawRoundedRect(ctx, drawX, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = 'rgba(13, 33, 21, 0.94)';
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = Math.max(1.5, fontSize * 0.1);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(drawX + padX + dotR, y + pillH / 2, dotR, 0, Math.PI * 2);
  ctx.fillStyle = accentColor;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, drawX + padX + dotR * 2 + Math.round(fontSize * 0.5), y + pillH / 2 + 0.5);
  ctx.restore();
}

function drawRealAppPhoneCapture(
  ctx: CanvasRenderingContext2D,
  scene: PromoSceneSpec,
  progress: number,
  areaX: number,
  areaY: number,
  areaW: number,
  areaH: number,
  showInteractiveOverlays: boolean,
  cartoonMode: boolean,
  seamlessOpts?: {
    prevScene?: PromoSceneSpec | null;
    elapsedSec: number;
    suppressSideChips?: boolean;
  }
): { centerX: number; centerY: number; frameX: number; frameY: number; frameW: number; frameH: number } {
  const isSeamless = Boolean(seamlessOpts);
  const enter = isSeamless ? 1 : easeOutCubic(Math.min(1, progress * 2.8));
  const exitFade = isSeamless
    ? 1
    : progress > 0.91
      ? Math.max(0, 1 - (progress - 0.91) / 0.09)
      : 1;
  const floatY = isSeamless && seamlessOpts
    ? Math.sin(seamlessOpts.elapsedSec * 2.15) * Math.max(2.5, areaH * 0.005)
    : Math.sin(progress * Math.PI * 2.2) * Math.max(3, areaH * 0.008);
  const slideY = (1 - enter) * 28 + floatY;
  const scale = isSeamless ? 1 : 0.93 + enter * 0.07;
  const img = promoScreenshotCache.get(scene.screenshotUrl);

  const imgRatio =
    img && img.naturalWidth > 0 && img.naturalHeight > 0
      ? img.naturalWidth / img.naturalHeight
      : 390 / 844;

  const bezelPad = Math.max(7, Math.round(Math.min(areaW, areaH) * 0.024));
  const maxScreenH = Math.max(110, areaH - bezelPad * 2);
  const maxScreenW = Math.max(95, areaW - bezelPad * 2);

  let screenH = maxScreenH;
  let screenW = screenH * imgRatio;
  if (screenW > maxScreenW) {
    screenW = maxScreenW;
    screenH = screenW / imgRatio;
  }

  const frameW = screenW + bezelPad * 2;
  const frameH = screenH + bezelPad * 2;
  const frameX = areaX + (areaW - frameW) / 2;
  const frameY = areaY + (areaH - frameH) / 2 + slideY;
  const outerRadius = Math.round(Math.min(frameW, frameH) * 0.095);
  const innerRadius = Math.max(8, outerRadius - Math.round(bezelPad * 0.6));
  const cx = frameX + frameW / 2;
  const cy = frameY + frameH / 2;

  ctx.save();
  ctx.globalAlpha = Math.min(1, (0.25 + enter * 0.75) * exitFade);

  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.translate(-cx, -cy);

  // Luminous aura halo behind the real app capture
  const halo = ctx.createRadialGradient(
    cx,
    cy,
    frameW * 0.14,
    cx,
    cy,
    Math.max(frameW, frameH) * 0.68
  );
  halo.addColorStop(0, `${scene.accentColor}38`);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - frameW * 0.9, cy - frameH * 0.65, frameW * 1.8, frameH * 1.3);

  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = Math.round(frameW * 0.14);
  ctx.shadowOffsetY = Math.round(frameH * 0.025);

  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, outerRadius);
  ctx.fillStyle = '#0F1512';
  ctx.fill();

  ctx.shadowColor = 'transparent';
  const rimGrad = ctx.createLinearGradient(frameX, frameY, frameX + frameW, frameY + frameH);
  rimGrad.addColorStop(0, 'rgba(230, 199, 107, 0.92)');
  rimGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)');
  rimGrad.addColorStop(1, 'rgba(230, 199, 107, 0.65)');
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(2.2, frameW * 0.0085);
  ctx.stroke();

  const screenX = frameX + bezelPad;
  const screenY = frameY + bezelPad;
  ctx.save();
  drawRoundedRect(ctx, screenX, screenY, screenW, screenH, innerRadius);
  ctx.clip();

  if (img && img.complete && img.naturalWidth > 0) {
    ctx.fillStyle = '#FAF8F3';
    ctx.fillRect(screenX, screenY, screenW, screenH);
    const prevScene = seamlessOpts?.prevScene || null;
    const sceneElapsedSec = progress * scene.durationSec;
    const crossfadeT =
      isSeamless && prevScene
        ? easeInOutCubic(Math.min(1, sceneElapsedSec / 0.65))
        : 1;
    const prevShotImg =
      isSeamless && prevScene ? promoScreenshotCache.get(prevScene.screenshotUrl) : undefined;

    if (
      prevScene &&
      crossfadeT < 0.999 &&
      prevShotImg &&
      prevShotImg.complete &&
      prevShotImg.naturalWidth > 0
    ) {
      ctx.save();
      ctx.globalAlpha *= 1 - crossfadeT;
      drawFittedScreenShot(
        ctx,
        prevShotImg,
        screenX,
        screenY,
        screenW,
        screenH,
        1.035,
        prevScene.tapHotspot.x,
        prevScene.tapHotspot.y,
        -22 * crossfadeT
      );
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha *= crossfadeT;
    const zoom = 1 + easeInOutCubic(progress) * 0.035;
    drawFittedScreenShot(
      ctx,
      img,
      screenX,
      screenY,
      screenW,
      screenH,
      zoom,
      scene.tapHotspot.x,
      scene.tapHotspot.y,
      isSeamless && prevScene ? 22 * (1 - crossfadeT) : 0
    );
    ctx.restore();

    if (progress < 0.45) {
      const sweepT = progress / 0.45;
      const sweepX = screenX - screenW * 0.4 + sweepT * screenW * 1.8;
      const sheen = ctx.createLinearGradient(sweepX, screenY, sweepX + screenW * 0.35, screenY + screenH * 0.25);
      sheen.addColorStop(0, 'rgba(255,255,255,0)');
      sheen.addColorStop(0.5, 'rgba(255,255,255,0.24)');
      sheen.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sheen;
      ctx.fillRect(screenX, screenY, screenW, screenH);
    }

    if (showInteractiveOverlays && progress >= 0.16 && progress <= 0.92) {
      const localT = (progress - 0.16) / 0.76;
      const pulsePhase = (localT * 2.4) % 1;
      const hx = screenX + screenW * scene.tapHotspot.x;
      const hy = screenY + screenH * scene.tapHotspot.y;
      const baseR = Math.max(9, screenW * 0.048);

      ctx.save();
      ctx.beginPath();
      ctx.arc(hx, hy, baseR + pulsePhase * baseR * 2.4, 0, Math.PI * 2);
      ctx.strokeStyle = scene.accentColor;
      ctx.globalAlpha = (1 - pulsePhase) * 0.85;
      ctx.lineWidth = Math.max(2, screenW * 0.01);
      ctx.stroke();

      const pulse2 = (pulsePhase + 0.5) % 1;
      ctx.beginPath();
      ctx.arc(hx, hy, baseR * 0.7 + pulse2 * baseR * 1.8, 0, Math.PI * 2);
      ctx.strokeStyle = '#FFFFFF';
      ctx.globalAlpha = (1 - pulse2) * 0.65;
      ctx.lineWidth = Math.max(1.5, screenW * 0.007);
      ctx.stroke();

      ctx.globalAlpha = 0.95;
      ctx.beginPath();
      ctx.arc(hx, hy, baseR * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = scene.accentColor;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(2, screenW * 0.009);
      ctx.stroke();

      const tipFont = Math.max(10, Math.round(screenW * 0.045));
      ctx.font = `800 ${tipFont}px "Plus Jakarta Sans", sans-serif`;
      const tipText = scene.tapHotspot.label;
      const tipPad = Math.round(tipFont * 0.7);
      const tipW = ctx.measureText(tipText).width + tipPad * 2;
      const tipH = Math.round(tipFont * 1.9);
      const tipX = Math.max(
        screenX + 8,
        Math.min(screenX + screenW - tipW - 8, hx - tipW / 2)
      );
      const tipY = hy - baseR * 1.3 - tipH > screenY + 10
        ? hy - baseR * 1.3 - tipH
        : hy + baseR * 1.35;

      drawRoundedRect(ctx, tipX, tipY, tipW, tipH, tipH / 2);
      ctx.fillStyle = 'rgba(12, 31, 20, 0.92)';
      ctx.fill();
      ctx.strokeStyle = scene.accentColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textBaseline = 'middle';
      ctx.fillText(tipText, tipX + tipPad, tipY + tipH / 2 + 0.5);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = '#1A2D20';
    ctx.fillRect(screenX, screenY, screenW, screenH);
    ctx.fillStyle = '#E8D59B';
    ctx.font = `700 ${Math.max(12, Math.round(screenW * 0.05))}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('Memuat capture asli CENDANA...', screenX + screenW / 2, screenY + screenH / 2);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // Top speaker pill
  const notchW = frameW * 0.24;
  const notchH = Math.max(4, bezelPad * 0.42);
  drawRoundedRect(
    ctx,
    frameX + (frameW - notchW) / 2,
    frameY + bezelPad * 0.28,
    notchW,
    notchH,
    notchH / 2
  );
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.fill();

  if (showInteractiveOverlays) {
    if (!seamlessOpts?.suppressSideChips) {
      const chipFont = Math.max(10, Math.round(frameW * 0.044));
      const chip1Enter = easeOutBack(Math.max(0, Math.min(1, (progress - 0.14) / 0.2)));
      const chip1Alpha = Math.max(0, Math.min(1, (progress - 0.14) / 0.14)) * exitFade;
      const chip2Enter = easeOutBack(Math.max(0, Math.min(1, (progress - 0.3) / 0.2)));
      const chip2Alpha = Math.max(0, Math.min(1, (progress - 0.3) / 0.14)) * exitFade;

      drawInteractiveCalloutChip(
        ctx,
        scene.callouts[0],
        scene.accentColor,
        Math.max(areaX - Math.round(frameW * 0.12), frameX - Math.round(frameW * 0.14)),
        frameY + Math.round(frameH * 0.22),
        chipFont,
        0.85 + chip1Enter * 0.15,
        chip1Alpha,
        false
      );

      drawInteractiveCalloutChip(
        ctx,
        scene.callouts[1],
        '#E6C76B',
        Math.min(areaX + areaW + Math.round(frameW * 0.12), frameX + frameW + Math.round(frameW * 0.14)),
        frameY + Math.round(frameH * 0.78),
        chipFont,
        0.85 + chip2Enter * 0.15,
        chip2Alpha,
        true
      );
    }

    if (cartoonMode) {
      drawComicSfxBurst(
        ctx,
        scene.cartoonSfx,
        frameX + frameW - Math.round(frameW * 0.08),
        frameY + Math.round(frameH * 0.08),
        Math.max(11, Math.round(frameW * 0.052)),
        progress
      );
    }
  }

  ctx.restore();
  return { centerX: cx, centerY: cy, frameX, frameY, frameW, frameH };
}

export function renderPromoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  aspectRatio: PromoAspectRatio,
  elapsedSec: number,
  options?: PromoRenderOptions
): PromoTimelineState {
  const scenes = options?.scenes && options.scenes.length > 0
    ? options.scenes
    : buildLivePromoScenes({
        activeVersion: options?.activeVersion,
        latestReleaseSummary: options?.latestReleaseSummary,
        sorayaMaintenance: options?.sorayaMaintenance,
      });
  const showInteractiveOverlays = options?.showInteractiveOverlays !== false;
  const cartoonMode = options?.cartoonMode !== false;
  const activeVersion = (options?.activeVersion || APP_INFO.version).trim() || APP_INFO.version;

  const state = computePromoTimeline(elapsedSec, scenes);
  const { scene, sceneIndex, sceneProgress } = state;
  const prevScene = sceneIndex > 0 ? scenes[sceneIndex - 1] : null;
  const sceneElapsedSec = sceneProgress * scene.durationSec;
  const sceneRemainingSec = (1 - sceneProgress) * scene.durationSec;

  if (typeof window !== 'undefined') {
    if (!promoScreenshotCache.has(scene.screenshotUrl)) {
      void loadPromoImageElement(scene.screenshotUrl);
    }
    const nextScene = sceneIndex + 1 < scenes.length ? scenes[sceneIndex + 1] : null;
    if (nextScene && !promoScreenshotCache.has(nextScene.screenshotUrl)) {
      void loadPromoImageElement(nextScene.screenshotUrl);
    }
    for (const assetUrl of PROMO_ANIME_ASSETS) {
      if (!promoScreenshotCache.has(assetUrl)) {
        void loadPromoImageElement(assetUrl);
      }
    }
  }

  if (cartoonMode) {
    drawAnimeDaylightSceneBackdrop(
      ctx,
      width,
      height,
      elapsedSec,
      sceneProgress,
      scene.accentColor
    );
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, '#0C2115');
    bg.addColorStop(0.54, '#153421');
    bg.addColorStop(1, '#1F1D15');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
  }

  drawCartoonBackdropEffects(ctx, width, height, elapsedSec, scene.accentColor, cartoonMode);

  // Determine whether the Opening Mascot stage is active (0..3.0s) and cross-dissolve into Scene 01
  const mascotReadyImg = promoScreenshotCache.get(SORAYA_OPENING_MASCOT_URL);
  const canShowOpeningMascot =
    cartoonMode &&
    sceneIndex === 0 &&
    elapsedSec < OPENING_TOTAL_SEC &&
    Boolean(mascotReadyImg && mascotReadyImg.complete && mascotReadyImg.naturalWidth > 0);
  const openingAlpha = canShowOpeningMascot
    ? elapsedSec <= OPENING_HOLD_SEC
      ? 1
      : 1 - easeInOutCubic((elapsedSec - OPENING_HOLD_SEC) / OPENING_FADE_SEC)
    : 0;
  const storyboardAlpha = 1 - openingAlpha;

  // Smooth S-curve enter/exit dissolve for storyboard text overlays
  const textEnter = easeInOutCubic(Math.min(1, sceneElapsedSec / 0.45));
  const textExit =
    sceneIndex < scenes.length - 1
      ? sceneRemainingSec < 0.38
        ? easeInOutCubic(Math.max(0, sceneRemainingSec / 0.38))
        : 1
      : 1;
  const textSlide = (1 - textEnter) * 10;

  if (storyboardAlpha > 0.005) {
    ctx.save();
    ctx.globalAlpha = textEnter * textExit * storyboardAlpha;

  if (aspectRatio === '9:16') {
    const padX = Math.round(width * 0.06);
    const maxW = width - padX * 2;

    // Top badge pill & scene index
    const badgeFont = Math.round(width * 0.023);
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    const badgeW = Math.min(maxW * 0.76, ctx.measureText(scene.badge).width + badgeFont * 1.6);
    const badgeH = Math.round(badgeFont * 1.95);
    const badgeY = Math.round(height * 0.042) + textSlide * 0.4;
    drawRoundedRect(ctx, padX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(12, 33, 21, 0.78)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 199, 107, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F2D57E';
    ctx.textBaseline = 'middle';
    ctx.fillText(scene.badge, padX + badgeFont * 0.8, badgeY + badgeH / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(`${scene.index} / ${scenes.length}`, width - padX, badgeY + badgeH * 0.68);
    ctx.textAlign = 'left';

    if (cartoonMode) {
      // Punchy anime commercial title
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(width * 0.042)}px "Plus Jakarta Sans", sans-serif`;
      const afterTitleY = drawWrappedText(
        ctx,
        scene.title,
        padX,
        Math.round(height * 0.102) + textSlide * 0.6,
        maxW,
        Math.round(width * 0.05),
        1
      );

      // Soraya speech bubble right below title
      const afterBubbleY = drawCartoonSpeechBubble(ctx, {
        x: padX,
        y: afterTitleY + Math.round(height * 0.005),
        w: maxW,
        speaker: 'SORAYA AI',
        text: scene.sorayaDialogue,
        accentColor: scene.accentColor,
        elapsedSec,
        sceneProgress,
        tailPointX: padX + Math.round(maxW * 0.34),
        tailDirection: 'down',
        fontSize: Math.round(width * 0.027),
      });

      // Mid Hero Stage: New Soraya Character Frame (left) + Continuous Live KasBon Smartphone (right)
      const stageTop = Math.max(Math.round(height * 0.252), afterBubbleY + Math.round(height * 0.016));
      const stageBottom = Math.round(height * 0.78);
      const stageH = Math.max(360, stageBottom - stageTop);
      const colGap = Math.round(width * 0.02);
      const sorayaW = Math.round(maxW * 0.475);
      const sorayaH = Math.min(stageH, Math.round(sorayaW * 1.5));
      const sorayaX = padX;
      const sorayaY = stageTop + Math.round((stageH - sorayaH) * 0.45);
      const phoneAreaX = sorayaX + sorayaW + colGap;
      const phoneAreaW = maxW - sorayaW - colGap;

      // Keep both Soraya Commercial Card & Smartphone frame steady at full opacity across scenes
      // (while smoothly fading in behind the Opening Mascot during the initial 0.75s cross-dissolve)
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = storyboardAlpha;
      const sorayaCard = drawNewSorayaCommercialCard(ctx, {
        drawX: sorayaX,
        drawY: sorayaY,
        drawW: sorayaW,
        drawH: sorayaH,
        frameRadius: Math.round(width * 0.026),
        scene,
        prevScene,
        elapsedSec,
        sceneProgress,
      });

      if (!sorayaCard.loaded) {
        const sorayaFallbackH = Math.round(stageH * 0.62);
        const sorayaFallbackW = Math.round(sorayaFallbackH * 0.72);
        drawAnimeSorayaCommercialPresenter(ctx, {
          x: padX,
          y: stageBottom - sorayaFallbackH,
          w: sorayaFallbackW,
          h: sorayaFallbackH,
          pose: scene.sorayaPose,
          elapsedSec,
          sceneProgress,
          accentColor: scene.accentColor,
          isLandscape: false,
          pointTarget: { x: phoneAreaX + phoneAreaW * 0.5, y: stageTop + stageH * 0.5 },
        });
      }

      drawRealAppPhoneCapture(
        ctx,
        scene,
        sceneProgress,
        phoneAreaX,
        stageTop,
        phoneAreaW,
        stageH,
        showInteractiveOverlays,
        true,
        { prevScene, elapsedSec, suppressSideChips: true }
      );
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = textEnter * textExit * storyboardAlpha;

      if (showInteractiveOverlays) {
        const chipFont = Math.round(width * 0.023);
        const chipY = Math.round(height * 0.798);
        const chipEnter = easeOutBack(Math.max(0, Math.min(1, (sceneProgress - 0.14) / 0.2)));
        const chipAlpha = Math.max(0, Math.min(1, (sceneProgress - 0.14) / 0.14)) * textExit;

        drawInteractiveCalloutChip(
          ctx,
          scene.callouts[0],
          scene.accentColor,
          padX,
          chipY,
          chipFont,
          0.88 + chipEnter * 0.12,
          chipAlpha,
          false
        );
        drawInteractiveCalloutChip(
          ctx,
          scene.callouts[1],
          '#E6C76B',
          width - padX,
          chipY + Math.round(chipFont * 2.55),
          chipFont,
          0.88 + chipEnter * 0.12,
          chipAlpha,
          true
        );
      }

      // Enthusiastic customer reaction chip cleanly below callouts
      drawCustomerReactionBubble(
        ctx,
        scene.customerReaction,
        width * 0.5,
        Math.round(height * 0.922),
        Math.round(width * 0.023),
        sceneProgress,
        Math.round(maxW * 0.88)
      );
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(width * 0.05)}px "Plus Jakarta Sans", sans-serif`;
      const nextY = drawWrappedText(
        ctx,
        scene.headline,
        padX,
        Math.round(height * 0.128) + textSlide,
        maxW,
        Math.round(width * 0.062)
      );

      ctx.fillStyle = 'rgba(243, 241, 235, 0.86)';
      ctx.font = `500 ${Math.round(width * 0.029)}px "Plus Jakarta Sans", sans-serif`;
      const afterSubY = drawWrappedText(
        ctx,
        scene.subcopy,
        padX,
        nextY + Math.round(height * 0.01),
        maxW,
        Math.round(width * 0.041)
      );

      const phoneTop = Math.max(Math.round(height * 0.305), afterSubY + Math.round(height * 0.018));
      const phoneBottom = Math.round(height * 0.905);
      drawRealAppPhoneCapture(
        ctx,
        scene,
        sceneProgress,
        padX,
        phoneTop,
        maxW,
        Math.max(180, phoneBottom - phoneTop),
        showInteractiveOverlays,
        false
      );
    }

    ctx.fillStyle = '#F2D57E';
    ctx.font = `800 ${Math.round(width * 0.023)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `CENDANA ${activeVersion} · ${scene.screenshotLabel} · ${HOSTING_DOMAIN_LABEL}`,
      padX,
      Math.round(height * 0.968)
    );
  } else {
    // 16:9 Widescreen Anime Commercial Stage (Soraya Long U-Cut left + Real KasBon Capture right)
    const padX = Math.round(width * 0.045);
    const leftW = Math.round(width * 0.46);
    const rightX = padX + leftW + Math.round(width * 0.03);
    const rightW = width - rightX - padX;

    const badgeFont = Math.round(height * 0.023);
    ctx.font = `800 ${badgeFont}px "Plus Jakarta Sans", sans-serif`;
    const badgeText = `${scene.badge}  ·  ${scene.index}/${scenes.length}`;
    const badgeW = Math.min(leftW, ctx.measureText(badgeText).width + badgeFont * 1.8);
    const badgeH = Math.round(badgeFont * 2.05);
    const badgeY = Math.round(height * 0.065) + textSlide * 0.4;
    drawRoundedRect(ctx, padX, badgeY, badgeW, badgeH, badgeH / 2);
    ctx.fillStyle = 'rgba(12, 33, 21, 0.8)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 199, 107, 0.72)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F2D57E';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, padX + badgeFont * 0.9, badgeY + badgeH / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';

    if (cartoonMode) {
      // 16:9 Widescreen Anime Commercial Stage:
      // Left Column = Headline + Soraya Speech Bubble + Callouts + Customer Reaction
      // Center-Right = New Soraya Character Commercial Card (2:3)
      // Far-Right = Continuous Live KasBon Smartphone Capture
      const phoneAreaW = Math.round(width * 0.215);
      const phoneAreaH = Math.round(height * 0.81);
      const phoneAreaX = width - padX - phoneAreaW;
      const phoneAreaY = Math.round(height * 0.088);

      const sorayaH = Math.round(height * 0.785);
      const sorayaW = Math.round(sorayaH * (1024 / 1536));
      const sorayaGap = Math.round(width * 0.022);
      const sorayaX = phoneAreaX - sorayaGap - sorayaW;
      const sorayaY = Math.round((height - sorayaH) * 0.47);
      const colLeftW = Math.max(340, sorayaX - padX - Math.round(width * 0.026));

      ctx.restore();
      ctx.save();
      ctx.globalAlpha = storyboardAlpha;
      const sorayaCard = drawNewSorayaCommercialCard(ctx, {
        drawX: sorayaX,
        drawY: sorayaY,
        drawW: sorayaW,
        drawH: sorayaH,
        frameRadius: Math.round(height * 0.026),
        scene,
        prevScene,
        elapsedSec,
        sceneProgress,
      });

      const phoneBox = drawRealAppPhoneCapture(
        ctx,
        scene,
        sceneProgress,
        phoneAreaX,
        phoneAreaY,
        phoneAreaW,
        phoneAreaH,
        showInteractiveOverlays,
        true,
        { prevScene, elapsedSec, suppressSideChips: true }
      );

      if (!sorayaCard.loaded) {
        const fbSorayaH = Math.round(height * 0.52);
        const fbSorayaW = Math.round(fbSorayaH * 0.74);
        drawAnimeSorayaCommercialPresenter(ctx, {
          x: sorayaX + (sorayaW - fbSorayaW) * 0.5,
          y: sorayaY + sorayaH - fbSorayaH,
          w: fbSorayaW,
          h: fbSorayaH,
          pose: scene.sorayaPose,
          elapsedSec,
          sceneProgress,
          accentColor: scene.accentColor,
          isLandscape: true,
          pointTarget: { x: phoneBox.centerX, y: phoneBox.centerY },
        });
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = textEnter * textExit * storyboardAlpha;

      // Headline at top-left (completely clear of Soraya's portrait & live phone)
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 ${Math.round(height * 0.04)}px "Plus Jakarta Sans", sans-serif`;
      const nextY = drawWrappedText(
        ctx,
        scene.headline,
        padX,
        Math.round(height * 0.155) + textSlide * 0.6,
        colLeftW,
        Math.round(height * 0.05),
        2
      );

      // Speech bubble pointing right directly toward Soraya!
      const afterBubbleY = drawCartoonSpeechBubble(ctx, {
        x: padX,
        y: nextY + Math.round(height * 0.02),
        w: colLeftW,
        speaker: 'SORAYA AI',
        text: scene.sorayaDialogue,
        accentColor: scene.accentColor,
        elapsedSec,
        sceneProgress,
        tailPointX: padX + colLeftW,
        tailDirection: 'right',
        fontSize: Math.round(height * 0.023),
      });

      if (showInteractiveOverlays) {
        const chipFont = Math.round(height * 0.021);
        const chipStartY = afterBubbleY + Math.round(height * 0.032);
        const chipEnter = easeOutBack(Math.max(0, Math.min(1, (sceneProgress - 0.16) / 0.2)));
        const chipAlpha = Math.max(0, Math.min(1, (sceneProgress - 0.16) / 0.14)) * textExit;

        drawInteractiveCalloutChip(
          ctx,
          scene.callouts[0],
          scene.accentColor,
          padX,
          chipStartY,
          chipFont,
          0.88 + chipEnter * 0.12,
          chipAlpha,
          false
        );
        drawInteractiveCalloutChip(
          ctx,
          scene.callouts[1],
          '#E6C76B',
          padX,
          chipStartY + Math.round(chipFont * 2.55),
          chipFont,
          0.88 + chipEnter * 0.12,
          chipAlpha,
          false
        );
      }

      drawCustomerReactionBubble(
        ctx,
        scene.customerReaction,
        padX + Math.round(colLeftW * 0.45),
        Math.round(height * 0.875),
        Math.round(height * 0.021),
        sceneProgress,
        colLeftW
      );
    } else {
      const phoneTop = Math.round(height * 0.075);
      const phoneH = Math.round(height * 0.84);
      drawRealAppPhoneCapture(
        ctx,
        scene,
        sceneProgress,
        rightX,
        phoneTop,
        rightW,
        phoneH,
        showInteractiveOverlays,
        false
      );

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 ${Math.round(height * 0.056)}px "Plus Jakarta Sans", sans-serif`;
      const nextY = drawWrappedText(
        ctx,
        scene.headline,
        padX,
        Math.round(height * 0.24) + textSlide,
        leftW,
        Math.round(height * 0.072)
      );

      ctx.fillStyle = 'rgba(243, 241, 235, 0.88)';
      ctx.font = `500 ${Math.round(height * 0.03)}px "Plus Jakarta Sans", sans-serif`;
      const afterSub = drawWrappedText(
        ctx,
        scene.subcopy,
        padX,
        nextY + Math.round(height * 0.022),
        leftW,
        Math.round(height * 0.045)
      );

      if (options?.latestReleaseSummary) {
        const noteY = Math.min(Math.round(height * 0.72), afterSub + Math.round(height * 0.04));
        const noteFont = Math.round(height * 0.021);
        ctx.font = `700 ${noteFont}px "Plus Jakarta Sans", sans-serif`;
        const pillText = `Update ${activeVersion}: ${options.latestReleaseSummary.slice(0, 74)}`;
        drawRoundedRect(ctx, padX, noteY, leftW, Math.round(noteFont * 2.5), 14);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#E8D59B';
        ctx.textBaseline = 'middle';
        ctx.fillText(pillText, padX + 16, noteY + noteFont * 1.25);
        ctx.textBaseline = 'alphabetic';
      }
    }

    ctx.fillStyle = '#F2D57E';
    ctx.font = `800 ${Math.round(height * 0.023)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(
      `CENDANA ${activeVersion} · ${scene.screenshotLabel} · ${HOSTING_DOMAIN_LABEL}`,
      padX,
      Math.round(height * 0.942)
    );
  }

  ctx.restore();
  }

  if (openingAlpha > 0.005) {
    drawAnimeOpeningMascotStage(ctx, {
      width,
      height,
      aspectRatio,
      elapsedSec,
      openingAlpha,
      activeVersion,
      accentColor: scene.accentColor,
      showInteractiveOverlays,
    });
  }

  return state;
}

function selectSupportedVideoMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const item of candidates) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(item.mimeType)) {
      return item;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

export async function exportPromoVideoBlob(params: {
  aspectRatio: PromoAspectRatio;
  options?: PromoRenderOptions;
  onProgress?: (percent: number, sceneTitle: string) => void;
  signal?: AbortSignal;
}): Promise<{
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
}> {
  const { aspectRatio, options, onProgress, signal } = params;
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('Browser ini belum mendukung perekaman video langsung.');
  }

  const scenes = options?.scenes && options.scenes.length > 0
    ? options.scenes
    : buildLivePromoScenes({
        activeVersion: options?.activeVersion,
        latestReleaseSummary: options?.latestReleaseSummary,
        sorayaMaintenance: options?.sorayaMaintenance,
      });
  const totalDur = getTotalPromoDurationSec(scenes);

  await preloadPromoScreenshots(scenes);

  const { width, height } = getExportCanvasDimensions(aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Gagal menginisialisasi kanvas video.');
  }

  const stream = canvas.captureStream(30);
  const { mimeType, ext } = selectSupportedVideoMime();
  const recorder = mimeType
    ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_500_000 })
    : new MediaRecorder(stream, { videoBitsPerSecond: 6_500_000 });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const renderOpts: PromoRenderOptions = { ...options, scenes };
  const activeVersionSlug = (options?.activeVersion || APP_INFO.version)
    .replace(/[^a-zA-Z0-9._-]/g, '');

  return await new Promise((resolve, reject) => {
    let rafId = 0;
    let stopped = false;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      stream.getTracks().forEach((track) => track.stop());
    };

    const handleAbort = () => {
      stopped = true;
      try {
        if (recorder.state !== 'inactive') recorder.stop();
      } catch {
        // ignore stop error
      }
      cleanup();
      reject(new Error('Pembuatan video dibatalkan.'));
    };

    if (signal) {
      if (signal.aborted) {
        handleAbort();
        return;
      }
      signal.addEventListener('abort', handleAbort, { once: true });
    }

    recorder.onerror = () => {
      stopped = true;
      cleanup();
      reject(new Error('Terjadi kesalahan saat merekam video promosi.'));
    };

    recorder.onstop = () => {
      if (signal) signal.removeEventListener('abort', handleAbort);
      if (stopped) return;
      cleanup();
      const resolvedMime = mimeType || 'video/webm';
      const blob = new Blob(chunks, { type: resolvedMime });
      const url = URL.createObjectURL(blob);
      const ratioSlug = aspectRatio === '9:16' ? 'reels-9x16' : 'lanskap-16x9';
      resolve({
        blob,
        url,
        fileName: `CENDANA-Kartun-Soraya-${activeVersionSlug}-${ratioSlug}.${ext}`,
        mimeType: resolvedMime,
      });
    };

    renderPromoFrame(ctx, width, height, aspectRatio, 0, renderOpts);
    recorder.start(250);
    const startMs = performance.now();

    const step = (nowMs: number) => {
      if (stopped) return;
      const elapsedSec = (nowMs - startMs) / 1000;
      const state = renderPromoFrame(ctx, width, height, aspectRatio, elapsedSec, renderOpts);
      onProgress?.(
        Math.min(100, Math.round((elapsedSec / totalDur) * 100)),
        state.scene.title
      );

      if (elapsedSec >= totalDur) {
        onProgress?.(100, state.scene.title);
        setTimeout(() => {
          if (!stopped && recorder.state !== 'inactive') {
            recorder.stop();
          }
        }, 120);
        return;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
  });
}
