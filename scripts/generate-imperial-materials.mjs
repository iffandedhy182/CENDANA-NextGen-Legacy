import { execFileSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

const MATERIALS_FINGERPRINT = 'clgms-v1.2-imperial-six-materials-v2';

// Locked color accents for Heritage Pattern tinting per caste
const CASTE_PATTERN_TINTS = {
  imperial: [220, 173, 108], // #DCAD6C Signature Gold
  obsidian: [200, 173, 127], // #C8AD7F Accent Gold
  sapphire: [167, 196, 234], // #A7C4EA Royal Highlight
  sovereign: [200, 173, 127], // #C8AD7F Sovereign Gold
  heritage: [191, 161, 122], // #BFA17A Antique Gold
  platinum: [182, 189, 201], // #B6BDC9 Platinum Accent
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Generates a tileable 256x256 grayscale/tinted RGBA luxury paper texture buffer.
 * Rendered at exact 5% opacity (CLGMS V1.2 Texture Intensity: 5%).
 */
function buildPaperTextureRGBA(casteId, size = 256) {
  const buf = Buffer.alloc(size * size * 4);
  const seeds = {
    imperial: 1011,
    obsidian: 2027,
    sapphire: 3037,
    sovereign: 4049,
    heritage: 5059,
    platinum: 6067,
  };
  const rand = mulberry32(seeds[casteId] || 1011);

  // Tileable base noise field
  const noise = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    noise[i] = rand() * 2 - 1;
  }

  const sampleNoise = (x, y) => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return noise[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let lum = 128;

      if (casteId === 'imperial') {
        // Imperial Velvet Paper: fine plush directional vertical nap + soft micro-pile
        const vNap =
          (sampleNoise(x, y - 2) +
            sampleNoise(x, y - 1) * 1.6 +
            sampleNoise(x, y) * 2.2 +
            sampleNoise(x, y + 1) * 1.6 +
            sampleNoise(x, y + 2)) /
          7.4;
        const fine = sampleNoise(x, y);
        const softWave = Math.sin((x * 2 * Math.PI) / 64 + Math.sin((y * 2 * Math.PI) / 128) * 0.8) * 16;
        lum = 148 + vNap * 54 + fine * 26 + softWave;
      } else if (casteId === 'obsidian') {
        // Imperial Onyx Paper: dense matte volcanic mineral grain + subtle oblique crystalline veins
        const fine = sampleNoise(x, y);
        const diag =
          (sampleNoise(x - 1, y - 1) + sampleNoise(x, y) * 2 + sampleNoise(x + 1, y + 1)) / 4;
        const vein =
          Math.sin(((x * 2 + y) * 2 * Math.PI) / size) *
          Math.cos(((x - y * 2) * 2 * Math.PI) / size) *
          24;
        lum = 136 + diag * 48 + fine * 36 + vein;
      } else if (casteId === 'sapphire') {
        // Royal Silk Paper: fine diagonal silk twill weave + lustrous weft threads
        const twill = Math.sin(((x + y) * 2 * Math.PI) / 8) * 28;
        const weft = Math.sin((y * 2 * Math.PI) / 4) * 14;
        const luster = Math.sin(((x - y) * 2 * Math.PI) / 32) * 18;
        const fine = sampleNoise(x, y) * 22;
        lum = 152 + twill + weft + luster + fine;
      } else if (casteId === 'sovereign') {
        // Emerald Cotton Paper: organic pressed deckle cotton fiber grain
        const horiz = (sampleNoise(x - 2, y) + sampleNoise(x - 1, y) + sampleNoise(x, y) + sampleNoise(x + 1, y)) / 4;
        const vert = (sampleNoise(x, y - 2) + sampleNoise(x, y - 1) + sampleNoise(x, y) + sampleNoise(x, y + 1)) / 4;
        const cotton = (horiz + vert) * 0.5;
        const pulp = Math.sin((x * 2 * Math.PI) / 24) * Math.sin((y * 2 * Math.PI) / 24) * 12;
        lum = 146 + cotton * 58 + sampleNoise(x, y) * 24 + pulp;
      } else if (casteId === 'heritage') {
        // Antique Heritage Paper: fine horizontal laid-paper chain/wire lines + organic rag grain
        const laidLine = Math.sin((y * 2 * Math.PI) / 6) * 24;
        const chainLine = Math.exp(-Math.pow((((x % 64) - 32) / 2.2), 2)) * 22;
        const rag =
          (sampleNoise(x - 1, y) + sampleNoise(x, y) * 2 + sampleNoise(x + 1, y)) / 4;
        lum = 144 + laidLine + chainLine + rag * 42 + sampleNoise(x, y) * 20;
      } else if (casteId === 'platinum') {
        // Platinum Metallic Paper: precision brushed horizontal satin hairline grain
        let hSum = 0;
        for (let k = -4; k <= 4; k++) {
          hSum += sampleNoise(x + k, y);
        }
        const brushed = hSum / 9;
        const microStreak = Math.sin((y * 2 * Math.PI) / 3) * 10;
        const satinSheen = Math.sin((x * 2 * Math.PI) / 128) * 16;
        lum = 156 + brushed * 62 + microStreak + satinSheen + sampleNoise(x, y) * 14;
      }

      const o = (y * size + x) * 4;
      const c = clampByte(lum);
      buf[o] = c;
      buf[o + 1] = c;
      buf[o + 2] = c;
      buf[o + 3] = 255;
    }
  }

  return buf;
}

/**
 * Generates a tileable 384x384 RGBA CENDANA Nusantara Heritage Pattern buffer
 * (diamond-kawung royal lattice filigree) tinted to each caste's locked accent color,
 * then Lanczos-downscaled to 192x192 WebP for ultra-crisp anti-aliased lines.
 * Rendered at exact 12% opacity (CLGMS V1.2 Heritage Pattern Opacity: 12%).
 */
function buildHeritagePatternRGBA(rgb, hiRes = 384) {
  const buf = Buffer.alloc(hiRes * hiRes * 4);
  const [tr, tg, tb] = rgb;
  const half = hiRes / 2;
  const quarter = hiRes / 4;

  const drawPixel = (x, y, strength) => {
    const wx = ((Math.round(x) % hiRes) + hiRes) % hiRes;
    const wy = ((Math.round(y) % hiRes) + hiRes) % hiRes;
    const o = (wy * hiRes + wx) * 4;
    const nextA = Math.min(1, buf[o + 3] / 255 + strength);
    buf[o] = tr;
    buf[o + 1] = tg;
    buf[o + 2] = tb;
    buf[o + 3] = clampByte(nextA * 255);
  };

  for (let y = 0; y < hiRes; y++) {
    for (let x = 0; x < hiRes; x++) {
      // Normalized periodic coordinates in [-1, 1] centered at tile center & corners
      const u = ((x % half) / half) * 2 - 1; // [-1, 1] in each 192x192 cell
      const v = ((y % half) / half) * 2 - 1;
      const au = Math.abs(u);
      const av = Math.abs(v);

      // 1. Primary Royal Diamond Lattice (|u| + |v| = 1)
      const dDiamondOuter = Math.abs(au + av - 1.0);
      let alpha = 0;
      if (dDiamondOuter < 0.022) {
        alpha = Math.max(alpha, (1 - dDiamondOuter / 0.022) * 0.72);
      }

      // 2. Inner Nested Faceted Diamond (|u| + |v| = 0.68) echoing Imperial Diamond Emblem
      const dDiamondInner = Math.abs(au + av - 0.68);
      if (dDiamondInner < 0.015) {
        alpha = Math.max(alpha, (1 - dDiamondInner / 0.015) * 0.45);
      }

      // 3. Kawung Nusantara Four-Petal Arc Motif inside each diamond cell
      // Four intersecting quarter-circles centered at (±0.5, ±0.5) with radius 0.36
      const du = au - 0.36;
      const dv = av - 0.36;
      const rPetal = Math.hypot(du, dv);
      const dKawung = Math.abs(rPetal - 0.36);
      if (dKawung < 0.014 && au + av < 0.98) {
        alpha = Math.max(alpha, (1 - dKawung / 0.014) * 0.52);
      }

      // 4. Center Jewel Lozenge at (0, 0) & Corner Intersections at (±1, ±1)
      const dCenterLozenge = Math.abs(au + av - 0.14);
      if (dCenterLozenge < 0.016) {
        alpha = Math.max(alpha, (1 - dCenterLozenge / 0.016) * 0.78);
      }
      if (au + av < 0.055) {
        alpha = Math.max(alpha, (1 - (au + av) / 0.055) * 0.62);
      }

      // Corner vertex diamond star
      const cu = 1 - au;
      const cv = 1 - av;
      const dCornerStar = Math.abs(cu + cv - 0.14);
      if (dCornerStar < 0.016) {
        alpha = Math.max(alpha, (1 - dCornerStar / 0.016) * 0.78);
      }
      if (cu + cv < 0.055) {
        alpha = Math.max(alpha, (1 - (cu + cv) / 0.055) * 0.62);
      }

      // 5. Subtle axial filigree micro-dots at midpoints (±0.5, 0) & (0, ±0.5)
      const dMidH = Math.hypot(au - 0.5, av);
      const dMidV = Math.hypot(au, av - 0.5);
      const dMid = Math.min(dMidH, dMidV);
      if (dMid < 0.032) {
        alpha = Math.max(alpha, (1 - dMid / 0.032) * 0.58);
      }

      // Subtle alternate tile accent ring on the larger 384x384 macro grid
      const gx = (x - quarter) / quarter;
      const gy = (y - quarter) / quarter;
      const macroCheck = (Math.floor(x / half) + Math.floor(y / half)) % 2 === 0;
      if (macroCheck && Math.abs(Math.abs(gx) + Math.abs(gy) - 0.42) < 0.009) {
        alpha = Math.max(alpha, 0.25);
      }

      if (alpha > 0.01) {
        drawPixel(x, y, alpha);
      }
    }
  }

  return buf;
}

function encodeRawRgbaToWebpDataUrl(rgbaBuf, inW, inH, outW, outH, tmpDir, name, quality = 86) {
  const rawPath = path.join(tmpDir, `${name}.rgba`);
  const webpPath = path.join(tmpDir, `${name}.webp`);
  fs.writeFileSync(rawPath, rgbaBuf);

  const args = [
    '-y',
    '-v',
    'error',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    `${inW}x${inH}`,
    '-i',
    rawPath,
  ];
  if (inW !== outW || inH !== outH) {
    args.push('-vf', `scale=${outW}:${outH}:flags=lanczos`);
  }
  args.push('-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6', webpPath);

  execFileSync('ffmpeg', args);
  const b64 = fs.readFileSync(webpPath).toString('base64');
  return `data:image/webp;base64,${b64}`;
}

export function generateImperialMaterialDataUrls(rootDir = process.cwd()) {
  const cacheDir = path.resolve(rootDir, '.private-dist');
  const cachePath = path.join(cacheDir, 'imperial-materials-cache.json');

  if (fs.existsSync(cachePath)) {
    try {
      const cached = JSON.parse(fs.readFileSync(cachePath, 'utf8'));
      if (
        cached &&
        cached.fingerprint === MATERIALS_FINGERPRINT &&
        cached.textures &&
        cached.patterns &&
        Object.keys(CASTE_PATTERN_TINTS).every((k) => cached.textures[k] && cached.patterns[k])
      ) {
        return cached;
      }
    } catch {
      // regenerate
    }
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cendana-imperial-mat-'));
  try {
    const textures = {};
    const patterns = {};

    for (const [casteId, rgb] of Object.entries(CASTE_PATTERN_TINTS)) {
      const paperBuf = buildPaperTextureRGBA(casteId, 160);
      textures[casteId] = encodeRawRgbaToWebpDataUrl(
        paperBuf,
        160,
        160,
        160,
        160,
        tmpDir,
        `paper_${casteId}`,
        70
      );

      const patternBuf = buildHeritagePatternRGBA(rgb, 288);
      patterns[casteId] = encodeRawRgbaToWebpDataUrl(
        patternBuf,
        288,
        288,
        144,
        144,
        tmpDir,
        `pattern_${casteId}`,
        82
      );
    }

    const result = {
      fingerprint: MATERIALS_FINGERPRINT,
      textures,
      patterns,
    };

    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(cachePath, JSON.stringify(result));
    return result;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = generateImperialMaterialDataUrls(process.cwd());
  const texSizes = Object.entries(out.textures).map(([k, v]) => `${k}:${v.length}c`).join(', ');
  const patSizes = Object.entries(out.patterns).map(([k, v]) => `${k}:${v.length}c`).join(', ');
  console.log('[Imperial Materials] Generated WebP textures:', texSizes);
  console.log('[Imperial Materials] Generated WebP patterns:', patSizes);
}
