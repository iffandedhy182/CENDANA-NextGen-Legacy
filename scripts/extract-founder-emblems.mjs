import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const SOURCE_FILENAME = 'Cendana_The_Founder_Emblem_e195329d.png';
const EM_TITLE = 'CENDANA THE FOUNDER — Imperial Diamond Emblem V1.0';

function parsePngDimensions(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buf = Buffer.alloc(24);
    fs.readSync(fd, buf, 0, 24, 0);
    // PNG signature (8 bytes) + IHDR length (4) + "IHDR" (4) + width (4) + height (4)
    return {
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  } finally {
    fs.closeSync(fd);
  }
}

export function generateFounderEmblemDataUrls(rootDir = process.cwd()) {
  const sourcePath = path.resolve(rootDir, 'public', 'assets', 'aistudio', SOURCE_FILENAME);
  const cacheDir = path.resolve(rootDir, '.private-dist');
  const cachePath = path.join(cacheDir, 'founder-emblem-cache.json');

  if (!fs.existsSync(sourcePath)) {
    if (fs.existsSync(cachePath)) {
      return JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    }
    return {
      title: EM_TITLE,
      symbolUrl: '',
      fullUrl: '',
      avatarUrl: '',
    };
  }

  const stat = fs.statSync(sourcePath);
  const fingerprint = `${stat.size}:${Math.floor(stat.mtimeMs)}:v1`;

  if (fs.existsSync(cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (
        cached &&
        cached.fingerprint === fingerprint &&
        cached.symbolUrl &&
        cached.fullUrl &&
        cached.avatarUrl
      ) {
        return cached;
      }
    } catch {
      // rebuild cache
    }
  }

  const { width: w, height: h } = parsePngDimensions(sourcePath);
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', sourcePath, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 64 * 1024 * 1024 }
  );

  // Estimate smooth local deep-navy background on a 32x32 grid
  const gx = 32;
  const gy = 32;
  const gridR = new Float32Array(gx * gy);
  const gridG = new Float32Array(gx * gy);
  const gridB = new Float32Array(gx * gy);

  for (let cy = 0; cy < gy; cy++) {
    for (let cx = 0; cx < gx; cx++) {
      const x0 = Math.floor((cx * w) / gx);
      const x1 = Math.floor(((cx + 1) * w) / gx);
      const y0 = Math.floor((cy * h) / gy);
      const y1 = Math.floor(((cy + 1) * h) / gy);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let cnt = 0;
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          const i = (y * w + x) * 3;
          const r = raw[i];
          const g = raw[i + 1];
          const b = raw[i + 2];
          if (r < 22 && b >= r + 4) {
            sr += r;
            sg += g;
            sb += b;
            cnt++;
          }
        }
      }
      const idx = cy * gx + cx;
      if (cnt > 10) {
        gridR[idx] = sr / cnt;
        gridG[idx] = sg / cnt;
        gridB[idx] = sb / cnt;
      } else {
        gridR[idx] = 3;
        gridG[idx] = 12;
        gridB[idx] = 32;
      }
    }
  }

  const sampleBg = (x, y) => {
    const fx = Math.max(0, Math.min(gx - 1.001, ((x + 0.5) * gx) / w - 0.5));
    const fy = Math.max(0, Math.min(gy - 1.001, ((y + 0.5) * gy) / h - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(gx - 1, x0 + 1);
    const y1 = Math.min(gy - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const i00 = y0 * gx + x0;
    const i10 = y0 * gx + x1;
    const i01 = y1 * gx + x0;
    const i11 = y1 * gx + x1;
    const bilerp = (g) =>
      (g[i00] * (1 - tx) + g[i10] * tx) * (1 - ty) +
      (g[i01] * (1 - tx) + g[i11] * tx) * ty;
    return [bilerp(gridR), bilerp(gridG), bilerp(gridB)];
  };

  // Horizontal divider row separating top symbol from bottom typography
  const symbolSplitY = Math.round(h * 0.586);
  const rgba = Buffer.alloc(w * h * 4);
  let fullMinX = w;
  let fullMaxX = 0;
  let fullMinY = h;
  let fullMaxY = 0;
  let symMinX = w;
  let symMaxX = 0;
  let symMinY = h;
  let symMaxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3;
      const o = (y * w + x) * 4;
      const r = raw[i];
      const g = raw[i + 1];
      const b = raw[i + 2];
      const [br, bg, bb] = sampleBg(x, y);
      const dr = Math.max(0, r - br);
      const dg = Math.max(0, g - bg);
      const warm = Math.max(0, r - b * 0.65);
      const rawSig = Math.max(dr, dg * 0.8);
      let alpha = 0;
      if (rawSig > 11 && (warm > 6 || (r > 115 && g > 100))) {
        alpha = Math.min(1, (rawSig - 11) / 86);
        alpha = Math.pow(alpha, 0.92);
      }
      if (alpha <= 0.02) {
        rgba[o] = 0;
        rgba[o + 1] = 0;
        rgba[o + 2] = 0;
        rgba[o + 3] = 0;
      } else {
        const inv = 1 / Math.max(alpha, 0.08);
        let fr = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * br) * inv)));
        let fg = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * bg) * inv)));
        let fb = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * bb) * inv)));
        if (alpha < 0.45 && fr < 210) {
          const boost = (0.45 - alpha) / 0.45;
          fr = Math.round(fr + (228 - fr) * boost * 0.75);
          fg = Math.round(fg + (182 - fg) * boost * 0.75);
          fb = Math.round(fb + (108 - fb) * boost * 0.65);
        }
        rgba[o] = fr;
        rgba[o + 1] = fg;
        rgba[o + 2] = fb;
        rgba[o + 3] = Math.round(alpha * 255);
        if (alpha > 0.25) {
          if (x < fullMinX) fullMinX = x;
          if (x > fullMaxX) fullMaxX = x;
          if (y < fullMinY) fullMinY = y;
          if (y > fullMaxY) fullMaxY = y;
          if (y < symbolSplitY) {
            if (x < symMinX) symMinX = x;
            if (x > symMaxX) symMaxX = x;
            if (y < symMinY) symMinY = y;
            if (y > symMaxY) symMaxY = y;
          }
        }
      }
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cendana-emblem-'));
  try {
    const rawPath = path.join(tmpDir, 'full.rgba');
    const fullPng = path.join(tmpDir, 'full.png');
    const symPng = path.join(tmpDir, 'sym.png');
    const fullWebp = path.join(tmpDir, 'full.webp');
    const symWebp = path.join(tmpDir, 'sym.webp');
    const avatarPng = path.join(tmpDir, 'avatar.png');
    const avatarWebp = path.join(tmpDir, 'avatar.webp');

    fs.writeFileSync(rawPath, rgba);

    const padF = 18;
    const fx = Math.max(0, fullMinX - padF);
    const fy = Math.max(0, fullMinY - padF);
    const fw = Math.min(w - fx, fullMaxX - fullMinX + padF * 2);
    const fh = Math.min(h - fy, fullMaxY - fullMinY + padF * 2);

    const sw0 = symMaxX - symMinX;
    const sh0 = symMaxY - symMinY;
    const sSide = Math.max(sw0, sh0) + 32;
    const sCx = Math.round((symMinX + symMaxX) / 2);
    const sCy = Math.round((symMinY + symMaxY) / 2);
    const sx = Math.max(0, sCx - Math.round(sSide / 2));
    const sy = Math.max(0, sCy - Math.round(sSide / 2));
    const sSideClamped = Math.min(sSide, w - sx, symbolSplitY - sy);

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`,
      '-i', rawPath,
      '-vf', `crop=${fw}:${fh}:${fx}:${fy},scale=520:-1:flags=lanczos`,
      fullPng,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`,
      '-i', rawPath,
      '-vf', `crop=${sSideClamped}:${sSideClamped}:${sx}:${sy},scale=256:256:flags=lanczos`,
      symPng,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', fullPng,
      '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6',
      fullWebp,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', symPng,
      '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6',
      symWebp,
    ]);
    execFileSync('convert', [
      '-size', '256x256', 'radial-gradient:#10203B-#050A14',
      symPng, '-resize', '202x202', '-gravity', 'center', '-composite',
      avatarPng,
    ]);
    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', avatarPng,
      '-c:v', 'libwebp', '-quality', '88', '-compression_level', '6',
      avatarWebp,
    ]);

    const result = {
      fingerprint,
      title: EM_TITLE,
      symbolUrl: `data:image/webp;base64,${fs.readFileSync(symWebp).toString('base64')}`,
      fullUrl: `data:image/webp;base64,${fs.readFileSync(fullWebp).toString('base64')}`,
      avatarUrl: `data:image/webp;base64,${fs.readFileSync(avatarWebp).toString('base64')}`,
    };

    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(result));
    return result;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const CONCIERGE_SYMBOL_FILENAME = 'Silver_Archway_Key_Emblem_7b9f56fa.png';
const CONCIERGE_FULL_FILENAME = 'Cendana_Concierge_Gateway_Emblem-2_09cd2cf5.png';
const CONCIERGE_EM_TITLE =
  'CENDANA THE CONCIERGE — The Concierge Gateway — Signature Edition V1.0';

function extractTransparentSilverFromNavyPng(sourcePath, maxYRatio = 1.0) {
  const { width: w, height: h } = parsePngDimensions(sourcePath);
  const raw = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', sourcePath, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 64 * 1024 * 1024 }
  );

  const gx = 32;
  const gy = 32;
  const gridR = new Float32Array(gx * gy);
  const gridG = new Float32Array(gx * gy);
  const gridB = new Float32Array(gx * gy);

  for (let cy = 0; cy < gy; cy++) {
    for (let cx = 0; cx < gx; cx++) {
      const x0 = Math.floor((cx * w) / gx);
      const x1 = Math.floor(((cx + 1) * w) / gx);
      const y0 = Math.floor((cy * h) / gy);
      const y1 = Math.floor(((cy + 1) * h) / gy);
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let cnt = 0;
      for (let y = y0; y < y1; y += 2) {
        for (let x = x0; x < x1; x += 2) {
          const i = (y * w + x) * 3;
          const r = raw[i];
          const g = raw[i + 1];
          const b = raw[i + 2];
          if (r < 28 && g < 44 && b < 80 && b >= r + 6) {
            sr += r;
            sg += g;
            sb += b;
            cnt++;
          }
        }
      }
      const idx = cy * gx + cx;
      if (cnt > 10) {
        gridR[idx] = sr / cnt;
        gridG[idx] = sg / cnt;
        gridB[idx] = sb / cnt;
      } else {
        gridR[idx] = 4;
        gridG[idx] = 16;
        gridB[idx] = 38;
      }
    }
  }

  const sampleBg = (x, y) => {
    const fx = Math.max(0, Math.min(gx - 1.001, ((x + 0.5) * gx) / w - 0.5));
    const fy = Math.max(0, Math.min(gy - 1.001, ((y + 0.5) * gy) / h - 0.5));
    const x0 = Math.floor(fx);
    const y0 = Math.floor(fy);
    const x1 = Math.min(gx - 1, x0 + 1);
    const y1 = Math.min(gy - 1, y0 + 1);
    const tx = fx - x0;
    const ty = fy - y0;
    const i00 = y0 * gx + x0;
    const i10 = y0 * gx + x1;
    const i01 = y1 * gx + x0;
    const i11 = y1 * gx + x1;
    const bilerp = (g) =>
      (g[i00] * (1 - tx) + g[i10] * tx) * (1 - ty) +
      (g[i01] * (1 - tx) + g[i11] * tx) * ty;
    return [bilerp(gridR), bilerp(gridG), bilerp(gridB)];
  };

  const cutoffY = Math.round(h * maxYRatio);
  const rgba = Buffer.alloc(w * h * 4);
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      if (y >= cutoffY) {
        rgba[o] = 0;
        rgba[o + 1] = 0;
        rgba[o + 2] = 0;
        rgba[o + 3] = 0;
        continue;
      }
      const i = (y * w + x) * 3;
      const r = raw[i];
      const g = raw[i + 1];
      const b = raw[i + 2];
      const [br, bg, bb] = sampleBg(x, y);
      const dr = Math.max(0, r - br);
      const dg = Math.max(0, g - bg);
      const db = Math.max(0, b - bb);
      // Silver & gold have much higher red/green than deep navy background
      const rawSig = Math.max(dr, dg * 0.92, db * 0.65);
      let alpha = 0;
      if (rawSig > 12) {
        alpha = Math.min(1, (rawSig - 12) / 78);
        alpha = Math.pow(alpha, 0.9);
      }
      if (alpha <= 0.025) {
        rgba[o] = 0;
        rgba[o + 1] = 0;
        rgba[o + 2] = 0;
        rgba[o + 3] = 0;
      } else {
        const inv = 1 / Math.max(alpha, 0.1);
        let fr = Math.max(0, Math.min(255, Math.round((r - (1 - alpha) * br) * inv)));
        let fg = Math.max(0, Math.min(255, Math.round((g - (1 - alpha) * bg) * inv)));
        let fb = Math.max(0, Math.min(255, Math.round((b - (1 - alpha) * bb) * inv)));
        if (alpha < 0.45 && fr < 200) {
          const boost = (0.45 - alpha) / 0.45;
          fr = Math.round(fr + (210 - fr) * boost * 0.7);
          fg = Math.round(fg + (220 - fg) * boost * 0.7);
          fb = Math.round(fb + (232 - fb) * boost * 0.7);
        }
        rgba[o] = fr;
        rgba[o + 1] = fg;
        rgba[o + 2] = fb;
        rgba[o + 3] = Math.round(alpha * 255);
        if (alpha > 0.25) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  return { w, h, rgba, minX, maxX, minY, maxY, cutoffY };
}

export function generateConciergeEmblemDataUrls(rootDir = process.cwd()) {
  const symbolSourcePath = path.resolve(
    rootDir,
    'public',
    'assets',
    'aistudio',
    CONCIERGE_SYMBOL_FILENAME
  );
  const fullSourcePath = path.resolve(
    rootDir,
    'public',
    'assets',
    'aistudio',
    CONCIERGE_FULL_FILENAME
  );
  const cacheDir = path.resolve(rootDir, '.private-dist');
  const cachePath = path.join(cacheDir, 'concierge-emblem-cache.json');

  if (!fs.existsSync(symbolSourcePath) || !fs.existsSync(fullSourcePath)) {
    if (fs.existsSync(cachePath)) {
      return JSON.parse(fs.readFileSync(cachePath, 'utf8'));
    }
    return {
      title: CONCIERGE_EM_TITLE,
      symbolUrl: '',
      fullUrl: '',
      avatarUrl: '',
    };
  }

  const symStat = fs.statSync(symbolSourcePath);
  const fullStat = fs.statSync(fullSourcePath);
  const fingerprint = `${symStat.size}:${Math.floor(symStat.mtimeMs)}:${fullStat.size}:${Math.floor(fullStat.mtimeMs)}:v1`;

  if (fs.existsSync(cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (
        cached &&
        cached.fingerprint === fingerprint &&
        cached.symbolUrl &&
        cached.fullUrl &&
        cached.avatarUrl
      ) {
        return cached;
      }
    } catch {
      // rebuild cache
    }
  }

  const symExtracted = extractTransparentSilverFromNavyPng(symbolSourcePath, 0.822);
  const fullExtracted = extractTransparentSilverFromNavyPng(fullSourcePath, 0.965);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cendana-concierge-'));
  try {
    const symRawPath = path.join(tmpDir, 'sym.rgba');
    const fullRawPath = path.join(tmpDir, 'full.rgba');
    const symPng = path.join(tmpDir, 'sym.png');
    const fullPng = path.join(tmpDir, 'full.png');
    const symWebp = path.join(tmpDir, 'sym.webp');
    const fullWebp = path.join(tmpDir, 'full.webp');
    const avatarPng = path.join(tmpDir, 'avatar.png');
    const avatarWebp = path.join(tmpDir, 'avatar.webp');

    fs.writeFileSync(symRawPath, symExtracted.rgba);
    fs.writeFileSync(fullRawPath, fullExtracted.rgba);

    // Square crop for symbol
    const sw0 = symExtracted.maxX - symExtracted.minX;
    const sh0 = symExtracted.maxY - symExtracted.minY;
    const sSide = Math.max(sw0, sh0) + 36;
    const sCx = Math.round((symExtracted.minX + symExtracted.maxX) / 2);
    const sCy = Math.round((symExtracted.minY + symExtracted.maxY) / 2);
    const sx = Math.max(0, sCx - Math.round(sSide / 2));
    const sy = Math.max(0, sCy - Math.round(sSide / 2));
    const sSideClamped = Math.min(
      sSide,
      symExtracted.w - sx,
      symExtracted.cutoffY - sy
    );

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${symExtracted.w}x${symExtracted.h}`,
      '-i', symRawPath,
      '-vf', `crop=${sSideClamped}:${sSideClamped}:${sx}:${sy},scale=256:256:flags=lanczos`,
      symPng,
    ]);

    // Full framed emblem crop
    const padF = 16;
    const fx = Math.max(0, fullExtracted.minX - padF);
    const fy = Math.max(0, fullExtracted.minY - padF);
    const fw = Math.min(
      fullExtracted.w - fx,
      fullExtracted.maxX - fullExtracted.minX + padF * 2
    );
    const fh = Math.min(
      fullExtracted.h - fy,
      fullExtracted.maxY - fullExtracted.minY + padF * 2
    );

    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${fullExtracted.w}x${fullExtracted.h}`,
      '-i', fullRawPath,
      '-vf', `crop=${fw}:${fh}:${fx}:${fy},scale=560:-1:flags=lanczos`,
      fullPng,
    ]);

    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', symPng,
      '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6',
      symWebp,
    ]);

    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', fullPng,
      '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6',
      fullWebp,
    ]);

    execFileSync('convert', [
      '-size', '256x256', 'radial-gradient:#182638-#101C2B',
      symPng, '-resize', '204x204', '-gravity', 'center', '-composite',
      avatarPng,
    ]);

    execFileSync('ffmpeg', [
      '-y', '-v', 'error', '-i', avatarPng,
      '-c:v', 'libwebp', '-quality', '90', '-compression_level', '6',
      avatarWebp,
    ]);

    const result = {
      fingerprint,
      title: CONCIERGE_EM_TITLE,
      symbolUrl: `data:image/webp;base64,${fs.readFileSync(symWebp).toString('base64')}`,
      fullUrl: `data:image/webp;base64,${fs.readFileSync(fullWebp).toString('base64')}`,
      avatarUrl: `data:image/webp;base64,${fs.readFileSync(avatarWebp).toString('base64')}`,
    };

    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(result));
    return result;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

