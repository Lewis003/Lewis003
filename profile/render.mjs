import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT_DIR, 'README.md');

const FONT_REGULAR_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2',
);
const FONT_BOLD_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2',
);

const LOOP_SECONDS = 12;

// 5x7 bitmap font for the header pixel name
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

const FALLBACK_ICON_PATHS = {
  code: 'M8.7 16.3 3.4 11l5.3-5.3 1.4 1.4L6.2 11l3.9 3.9-1.4 1.4Zm6.6 0-1.4-1.4 3.9-3.9-3.9-3.9 1.4-1.4L20.6 11l-5.3 5.3Z',
  linkedin: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2ZM8.3 18H5.7V9.8h2.6V18ZM7 8.6a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3ZM18.3 18h-2.6v-4c0-1 0-2.2-1.3-2.2s-1.5 1-1.5 2.1V18h-2.6V9.8h2.5v1.1h.1c.3-.7 1.2-1.4 2.5-1.4 2.7 0 3.2 1.8 3.2 4V18Z',
  mail: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 4-8 5-8-5V6l8 5 8-5v2Z',
  css: 'M4 3l1.5 16L12 21l6.5-2L20 3H4zm12.7 5.3l-.2 2.2H9.6l.2 2h6.5l-.5 5.2L12 19l-3.8-1.3-.3-3h2.1l.1 1.4L12 16.8l1.9-.7.2-2.2H7.9l-.5-5.6h9.3z',
};

function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function formatRange(start, end) {
  if (!start || !end) return 'No active days';
  if (start === end) return formatShortDate(start);
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  const sStr = s.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
    timeZone: 'UTC',
  });
  const eStr = e.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `${sStr} – ${eStr}`;
}

function wrapText(text, maxChars) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function hexLuminance(hex) {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getIcon(slug) {
  const key = String(slug || '').toLowerCase();
  const exportName = `si${key.charAt(0).toUpperCase()}${key.slice(1)}`;
  const found = simpleIcons[exportName];
  if (found) {
    return { path: found.path, hex: `#${found.hex}` };
  }
  // Search by exact slug
  for (const val of Object.values(simpleIcons)) {
    if (val && typeof val === 'object' && val.slug === key) {
      return { path: val.path, hex: `#${val.hex}` };
    }
  }
  if (FALLBACK_ICON_PATHS[key]) {
    return { path: FALLBACK_ICON_PATHS[key], hex: key === 'linkedin' ? '#0A66C2' : key === 'css' ? '#663399' : '#E1141A' };
  }
  return { path: FALLBACK_ICON_PATHS.code, hex: '#E1141A' };
}

function adjustIconColor(hex, theme, palette) {
  const lum = hexLuminance(hex);
  if (theme === 'dark' && lum < 0.2) return palette.text;
  if (theme === 'light' && lum > 0.85) return palette.text;
  return hex;
}

function generateSampleData() {
  const today = new Date('2026-12-28T00:00:00Z');
  const days = [];
  const rand = seededRand(20261228);

  // Build 365 days ending on today
  for (let i = 364; i >= 0; i -= 1) {
    const d = new Date(today.getTime() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    let count = 0;
    const roll = rand();
    if (roll > 0.52) count = Math.floor(1 + rand() * 3);
    if (roll > 0.78) count = Math.floor(4 + rand() * 5);
    if (roll > 0.92) count = Math.floor(9 + rand() * 6);
    days.push({ date: iso, count, level: 0 });
  }

  // Inject a clear 19-day longest streak for visual demonstration
  for (let i = 200; i <= 218; i += 1) {
    days[i].count = Math.max(days[i].count, Math.floor(3 + rand() * 9));
  }
  // Inject a clear 6-day current streak
  for (let i = 359; i <= 364; i += 1) {
    days[i].count = Math.max(days[i].count, Math.floor(2 + rand() * 6));
  }

  for (const day of days) {
    if (day.count === 0) day.level = 0;
    else if (day.count <= 2) day.level = 1;
    else if (day.count <= 5) day.level = 2;
    else if (day.count <= 9) day.level = 3;
    else day.level = 4;
  }

  let totalContributions = 0;
  let longest = { length: 0, start: null, end: null };
  let run = 0;
  let runStart = null;
  for (const day of days) {
    totalContributions += day.count;
    if (day.count > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > longest.length) longest = { length: run, start: runStart, end: day.date };
    } else {
      run = 0;
      runStart = null;
    }
  }

  return {
    source: 'sample',
    stats: {
      commits: 642,
      prs: 28,
      issues: 14,
      stars: 19,
      repos: 18,
      followers: 10,
    },
    languages: [
      { name: 'PHP', color: '#777BB4', percent: 38 },
      { name: 'JavaScript', color: '#F1E05A', percent: 24 },
      { name: 'Blade', color: '#F7523F', percent: 14 },
      { name: 'CSS', color: '#663399', percent: 11 },
      { name: 'HTML', color: '#E34C26', percent: 8 },
      { name: 'Other', color: '#8A7370', percent: 5 },
    ],
    streak: {
      totalContributions,
      current: { length: 6, start: days[359].date, end: days[364].date },
      longest,
      days,
    },
  };
}

async function loadFonts() {
  try {
    const [regular, bold] = await Promise.all([
      fs.readFile(FONT_REGULAR_PATH),
      fs.readFile(FONT_BOLD_PATH),
    ]);
    return { regular, bold };
  } catch {
    return null;
  }
}

async function buildFontCss(fonts, text) {
  if (!fonts) return '';
  const unique = [...new Set(`${text} 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-_/:@(),&+→↗$`)].join('');
  try {
    const [subReg, subBold] = await Promise.all([
      subsetFont(fonts.regular, unique, { targetFormat: 'woff2' }),
      subsetFont(fonts.bold, unique, { targetFormat: 'woff2' }),
    ]);
    const b64Reg = Buffer.from(subReg).toString('base64');
    const b64Bold = Buffer.from(subBold).toString('base64');
    return `
      @font-face {
        font-family: 'JBMono';
        font-weight: 400;
        font-style: normal;
        src: url("data:font/woff2;base64,${b64Reg}") format('woff2');
      }
      @font-face {
        font-family: 'JBMono';
        font-weight: 700;
        font-style: normal;
        src: url("data:font/woff2;base64,${b64Bold}") format('woff2');
      }
    `;
  } catch (err) {
    console.warn('Font subsetting skipped:', err.message);
    return '';
  }
}

function wrapSvg({ width, height, title, css, body, fontsCss }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontsCss}
    text {
      font-family: 'JBMono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    ${css}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
  </style>
  ${body}
</svg>
`;
}

function cardHeader({ width, title, subtitle, palette, badge }) {
  const badgeSvg = badge
    ? (() => {
        const bw = Math.max(88, badge.length * 7.8 + 20);
        const bx = width - 28 - bw;
        return `
          <rect x="${bx}" y="19" width="${bw}" height="22" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
          <text x="${bx + bw / 2}" y="34" font-size="10.5" font-weight="700" fill="${palette.muted}" text-anchor="middle">${esc(badge)}</text>
        `;
      })()
    : '';
  const titleX = 48;
  const subX = titleX + title.length * 9.5 + 18;
  return `
    <rect x="30" y="25" width="9" height="9" rx="2" fill="${palette.squares[3]}"/>
    <text x="${titleX}" y="34" font-size="15" font-weight="700" fill="${palette.text}">${esc(title)}</text>
    <text x="${subX}" y="34" font-size="12.5" font-weight="400" fill="${palette.muted}">${esc(subtitle)}</text>
    ${badgeSvg}
  `;
}

async function sampleAvatarGrid(avatarPath, crop = {}) {
  const size = 40;
  const absPath = path.resolve(ROOT_DIR, avatarPath);
  const meta = await sharp(absPath).rotate().metadata();
  const imgW = meta.width || 400;
  const imgH = meta.height || 400;
  const minDim = Math.min(imgW, imgH);

  const fracSize = Math.min(1, Math.max(0.25, crop.size ?? 0.72));
  const box = Math.round(minDim * fracSize);
  const left = Math.max(0, Math.min(imgW - box, Math.round(imgW * (crop.x ?? (1 - fracSize) / 2))));
  const top = Math.max(0, Math.min(imgH - box, Math.round(imgH * (crop.y ?? 0.1))));

  const { data } = await sharp(absPath)
    .rotate()
    .extract({ left, top, width: box, height: box })
    .resize(size, size, { fit: 'cover' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 3;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      pixels.push({ x, y, r, g, b, lum, isBg: false });
    }
  }

  // Estimate dominant background color from corners + outer border
  const borderSamples = pixels.filter((p) => p.x <= 1 || p.x >= size - 2 || p.y <= 1);
  const sortedR = borderSamples.map((p) => p.r).sort((a, b) => a - b);
  const sortedG = borderSamples.map((p) => p.g).sort((a, b) => a - b);
  const sortedB = borderSamples.map((p) => p.b).sort((a, b) => a - b);
  const mid = Math.floor(borderSamples.length / 2);
  const bgR = sortedR[mid];
  const bgG = sortedG[mid];
  const bgB = sortedB[mid];
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  if (crop.removeBackground !== false) {
    // Flood-fill from outer border for smooth plain-background removal (works for light or dark bg)
    const threshold = bgLum > 165 ? 46 : 42;
    const dist = (p) => Math.hypot(p.r - bgR, p.g - bgG, p.b - bgB);
    const visited = new Uint8Array(size * size);
    const queue = [];

    for (let x = 0; x < size; x += 1) {
      queue.push(x); // top row
      queue.push((size - 1) * size + x); // bottom row
    }
    for (let y = 0; y < size; y += 1) {
      queue.push(y * size);
      queue.push(y * size + (size - 1));
    }

    while (queue.length > 0) {
      const idx = queue.pop();
      if (visited[idx]) continue;
      visited[idx] = 1;
      const p = pixels[idx];
      if (dist(p) <= threshold) {
        p.isBg = true;
        const { x, y } = p;
        if (x > 0) queue.push(idx - 1);
        if (x < size - 1) queue.push(idx + 1);
        if (y > 0) queue.push(idx - size);
        if (y < size - 1) queue.push(idx + size);
      }
    }

    // Remove bright 1px anti-aliasing halo pixels adjacent to a light background
    if (bgLum > 165) {
      const halo = [];
      for (let idx = 0; idx < pixels.length; idx += 1) {
        const p = pixels[idx];
        if (p.isBg) continue;
        const { x, y } = p;
        const touchesBg =
          (x > 0 && pixels[idx - 1].isBg) ||
          (x < size - 1 && pixels[idx + 1].isBg) ||
          (y > 0 && pixels[idx - size].isBg) ||
          (y < size - 1 && pixels[idx + size].isBg);
        if (touchesBg && p.lum > bgLum - 110) {
          halo.push(idx);
        }
      }
      for (const idx of halo) pixels[idx].isBg = true;
    }
  }

  const fg = pixels.filter((p) => !p.isBg);
  const fgLums = fg.map((p) => p.lum).sort((a, b) => a - b);
  const pLow = fgLums[Math.floor(fgLums.length * 0.05)] ?? 0;
  const pHigh = fgLums[Math.floor(fgLums.length * 0.94)] ?? 255;
  const span = Math.max(20, pHigh - pLow);

  const grid = pixels.map((p) => {
    if (p.isBg) return 0;
    const norm = Math.max(0, Math.min(1, (p.lum - pLow) / span));
    // Store normalized luminance [1..6] (0 reserved for background)
    const shade = Math.max(1, Math.min(6, Math.round(1 + norm * 5)));
    return shade;
  });

  return { size, grid, bgLum };
}

function buildNameBitmap(name) {
  const clean = String(name || 'DEV').toUpperCase();
  const rows = 7;
  const matrix = Array.from({ length: rows }, () => []);
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const glyph = PIXEL_FONT[ch] || PIXEL_FONT[' '];
    for (let r = 0; r < rows; r += 1) {
      matrix[r].push(...glyph[r].split('').map((c) => c === '1'));
      if (i < clean.length - 1) matrix[r].push(false);
    }
  }
  return matrix;
}

async function renderHeader(config, theme, palette, avatarData, fonts) {
  const width = 1280;
  const height = 420;
  const { size, grid, bgLum } = avatarData;

  const portCell = 7.3;
  const portGap = 1.45;
  const portTotal = size * portCell + (size - 1) * portGap;
  const portX = 38;
  const portY = (height - portTotal) / 2;

  const isLightBg = bgLum > 165;
  const avatarShades = palette.avatarShades;

  const avatarRects = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const val = grid[y * size + x];
      let fill = avatarShades[0];
      if (val > 0) {
        // Flip shades between light and dark mode so the face always reads cleanly.
        // If source photo has a light background, shadows are darker in light mode & highlights glow in dark mode.
        const shadeIndex = theme === 'light'
          ? (isLightBg ? 7 - val : 7 - val)
          : (isLightBg ? val : val);
        fill = avatarShades[Math.max(1, Math.min(6, shadeIndex))];
      }
      const wave = Math.min(11, Math.floor(((x + y) / (2 * size)) * 12));
      const rx = (portX + x * (portCell + portGap)).toFixed(1);
      const ry = (portY + y * (portCell + portGap)).toFixed(1);
      avatarRects.push(
        `<rect class="av w${wave}" x="${rx}" y="${ry}" width="${portCell}" height="${portCell}" rx="1.6" fill="${fill}"/>`,
      );
    }
  }

  // Name pixel grid on the right
  const bitmap = buildNameBitmap(config.headerName);
  const nameRows = bitmap.length;
  const nameCols = bitmap[0].length;
  const padX = 2;
  const padY = 1;
  const totalCols = nameCols + padX * 2;
  const totalRows = nameRows + padY * 2;
  const areaX = 432;
  const areaW = 810;
  const areaY = 56;
  const step = areaW / totalCols;
  const gGap = 4.2;
  const gCell = step - gGap;

  const rand = seededRand(9941);
  const nameRects = [];
  const bgSquareBase = theme === 'dark' ? '#1E0E0F' : '#F2E5E0';
  const randShades = palette.squares;
  for (let r = 0; r < totalRows; r += 1) {
    for (let c = 0; c < totalCols; c += 1) {
      const gx = (areaX + c * step).toFixed(1);
      const gy = (areaY + r * step).toFixed(1);
      const inName = r >= padY && r < padY + nameRows && c >= padX && c < padX + nameCols;
      const lit = inName && bitmap[r - padY][c - padX];

      if (lit) {
        const delayClass = `nc${Math.min(15, Math.floor((c / totalCols) * 16))}`;
        const sweepDelay = `sw${Math.min(15, Math.floor((c / totalCols) * 16))}`;
        nameRects.push(
          `<rect class="px-on ${delayClass}" x="${gx}" y="${gy}" width="${gCell.toFixed(1)}" height="${gCell.toFixed(1)}" rx="3.4" fill="${palette.squares[3]}"/>`,
        );
        nameRects.push(
          `<rect class="px-sweep ${sweepDelay}" x="${gx}" y="${gy}" width="${gCell.toFixed(1)}" height="${gCell.toFixed(1)}" rx="3.4" fill="${theme === 'dark' ? '#FF8B8E' : '#FFFFFF'}"/>`,
        );
      } else {
        const roll = rand();
        const level = roll > 0.85 ? 2 : roll > 0.58 ? 1 : 0;
        const rndFill = level === 0 ? bgSquareBase : randShades[level];
        nameRects.push(
          `<rect x="${gx}" y="${gy}" width="${gCell.toFixed(1)}" height="${gCell.toFixed(1)}" rx="3.4" fill="${bgSquareBase}"/>`,
        );
        if (level > 0) {
          nameRects.push(
            `<rect class="px-noise" x="${gx}" y="${gy}" width="${gCell.toFixed(1)}" height="${gCell.toFixed(1)}" rx="3.4" fill="${rndFill}"/>`,
          );
        }
      }
    }
  }

  const waveCss = Array.from({ length: 12 }, (_, i) => {
    const start = (i * 1.4).toFixed(1);
    const end = (start * 1 + 4.5).toFixed(1);
    return `
      .w${i} {
        animation: avWave${i} ${LOOP_SECONDS}s ease-in-out infinite;
      }
      @keyframes avWave${i} {
        0%, ${start}% { opacity: 0.14; }
        ${end}%, 88% { opacity: 1; }
        95%, 100% { opacity: 0.14; }
      }
    `;
  }).join('\n');

  const nameCss = Array.from({ length: 16 }, (_, i) => {
    const start = (4 + i * 1.25).toFixed(2);
    const peak = (Number(start) + 3.2).toFixed(2);
    const swStart = (42 + i * 1.1).toFixed(2);
    const swPeak = (Number(swStart) + 3.0).toFixed(2);
    const swEnd = (Number(swStart) + 7.5).toFixed(2);
    return `
      .nc${i} {
        animation: nmLit${i} ${LOOP_SECONDS}s ease-out infinite;
      }
      @keyframes nmLit${i} {
        0%, ${start}% { opacity: 0; }
        ${peak}%, 88% { opacity: 1; }
        95%, 100% { opacity: 0; }
      }
      .sw${i} {
        opacity: 0;
        animation: nmSw${i} ${LOOP_SECONDS}s ease-in-out infinite;
      }
      @keyframes nmSw${i} {
        0%, ${swStart}% { opacity: 0; }
        ${swPeak}% { opacity: ${theme === 'dark' ? '0.52' : '0.45'}; }
        ${swEnd}%, 100% { opacity: 0; }
      }
    `;
  }).join('\n');

  const css = `
    .px-noise {
      opacity: 0.14;
      animation: noiseFade ${LOOP_SECONDS}s ease-in-out infinite;
    }
    @keyframes noiseFade {
      0%, 1% { opacity: 0.14; }
      4%, 8% { opacity: 0.85; }
      22%, 88% { opacity: 0.1; }
      95%, 100% { opacity: 0.14; }
    }
    .hdr-meta {
      animation: metaFade ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes metaFade {
      0%, 16% { opacity: 0; transform: translateY(6px); }
      26%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(4px); }
    }
    ${waveCss}
    ${nameCss}
    @media (prefers-reduced-motion: reduce) {
      .av, .px-on, .hdr-meta { opacity: 1 !important; transform: none !important; }
      .px-sweep { opacity: 0 !important; }
      .px-noise { opacity: 0.08 !important; }
    }
  `;

  const roleY = areaY + totalRows * step + 48;
  const locY = roleY + 34;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    <rect x="${portX - 6}" y="${portY - 6}" width="${(portTotal + 12).toFixed(1)}" height="${(portTotal + 12).toFixed(1)}" rx="10" fill="${theme === 'dark' ? '#1A0C0D' : '#F6ECE7'}" stroke="${palette.border}" stroke-width="1"/>
    ${avatarRects.join('')}
    ${nameRects.join('')}
    <g class="hdr-meta">
      <text x="${areaX}" y="${roleY.toFixed(1)}" font-size="21" font-weight="700" fill="${palette.text}">${esc(config.role)}</text>
      <rect x="${areaX}" y="${(locY - 10).toFixed(1)}" width="10" height="10" rx="2.2" fill="${palette.squares[3]}"/>
      <text x="${areaX + 18}" y="${locY.toFixed(1)}" font-size="16" font-weight="400" fill="${palette.muted}">${esc(config.location)}</text>
    </g>
  `;

  const textUsed = `${config.role} ${config.location}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({
    width,
    height,
    title: `${config.fullName} — ${config.role}`,
    css,
    body,
    fontsCss,
  });
}

async function renderAbout(config, theme, palette, fonts) {
  const width = 1280;
  const items = config.about || [];
  const rowH = 44;
  const startY = 84;
  const height = startY + items.length * rowH + 22;
  const lineX = 46;
  const lineLen = Math.max(0, (items.length - 1) * rowH);

  const rowsSvg = items.map((item, i) => {
    const y = startY + i * rowH;
    const hash = shortHash(`${item.message}:${item.date}`);
    const isHead = i === 0;
    const hashX = 72;
    const headText = isHead ? '(HEAD -> main) ' : '';
    const msgX = isHead ? hashX + 72 + headText.length * 7.8 : hashX + 72;

    return `
      <g class="cm cm${i}">
        ${
          isHead
            ? `<rect x="${lineX - 6}" y="${y - 9}" width="12" height="12" rx="2.5" fill="${palette.card}" stroke="${palette.squares[3]}" stroke-width="2.2"/>`
            : `<rect x="${lineX - 4.5}" y="${y - 7.5}" width="9" height="9" rx="2" fill="${palette.squares[3]}"/>`
        }
        <text x="${hashX}" y="${y}" font-size="13.5" font-weight="400" fill="${palette.muted}">${hash}</text>
        ${
          isHead
            ? `<text x="${hashX + 74}" y="${y}" font-size="13.5" font-weight="700" fill="${palette.squares[theme === 'dark' ? 4 : 3]}">${esc(headText)}</text>`
            : ''
        }
        <text x="${msgX.toFixed(1)}" y="${y}" font-size="14" font-weight="400" fill="${palette.text}">${esc(item.message)}</text>
        <text x="${width - 34}" y="${y}" font-size="13" font-weight="400" fill="${palette.muted}" text-anchor="end">${esc(item.date)}</text>
      </g>
    `;
  }).join('');

  const rowCss = items.map((_, i) => {
    const start = (4 + i * 3.8).toFixed(1);
    const end = (Number(start) + 4.5).toFixed(1);
    return `
      .cm${i} { animation: cmIn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes cmIn${i} {
        0%, ${start}% { opacity: 0; transform: translateX(-8px); }
        ${end}%, 88% { opacity: 1; transform: translateX(0); }
        95%, 100% { opacity: 0; transform: translateX(-4px); }
      }
    `;
  }).join('\n');

  const css = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine ${LOOP_SECONDS}s ease-in-out infinite;
    }
    @keyframes drawLine {
      0%, 2% { stroke-dashoffset: ${lineLen}; }
      26%, 88% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    ${rowCss}
    @media (prefers-reduced-motion: reduce) {
      .branch-line { stroke-dashoffset: 0 !important; }
      .cm { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    ${cardHeader({ width, title: 'about', subtitle: 'git log --graph', palette })}
    <line class="branch-line" x1="${lineX}" y1="${startY - 3}" x2="${lineX}" y2="${startY + lineLen - 3}" stroke="${palette.squares[3]}" stroke-width="2.5" stroke-linecap="round"/>
    ${rowsSvg}
  `;

  const textUsed = `about git log --graph (HEAD -> main) ${items.map((x) => `${x.message} ${x.date} ${shortHash(x.message + ':' + x.date)}`).join(' ')}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: 'About — git log', css, body, fontsCss });
}

async function renderStack(config, theme, palette, fonts) {
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.ceil(tools.length / cols);
  const padX = 32;
  const startY = 66;
  const gap = 14;
  const tileW = (width - padX * 2 - gap * (cols - 1)) / cols;
  const tileH = 120;
  const height = startY + rows * tileH + Math.max(0, rows - 1) * gap + 30;

  const tilesSvg = tools.map((tool, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const tx = padX + col * (tileW + gap);
    const ty = startY + row * (tileH + gap);
    const icon = getIcon(tool.slug);
    const iconColor = adjustIconColor(icon.hex, theme, palette);
    const iconSize = 40;
    const iconX = tx + (tileW - iconSize) / 2;
    const iconY = ty + 24;

    return `
      <g class="tk tk${i}" style="transform-origin: ${(tx + tileW / 2).toFixed(1)}px ${(ty + tileH / 2).toFixed(1)}px;">
        <rect x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" width="${tileW.toFixed(1)}" height="${tileH}" rx="10" fill="${theme === 'dark' ? '#1B0D0E' : '#F5EAE4'}" stroke="${palette.border}" stroke-width="1"/>
        <svg x="${iconX.toFixed(1)}" y="${iconY.toFixed(1)}" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24">
          <path d="${icon.path}" fill="${iconColor}"/>
        </svg>
        <text x="${(tx + tileW / 2).toFixed(1)}" y="${(ty + 96).toFixed(1)}" font-size="12.5" font-weight="700" fill="${palette.text}" text-anchor="middle">${esc(tool.name)}</text>
      </g>
    `;
  }).join('');

  const tileCss = tools.map((_, i) => {
    const start = (2 + i * 1.35).toFixed(2);
    const end = (Number(start) + 4.5).toFixed(2);
    return `
      .tk${i} { animation: flipIn${i} ${LOOP_SECONDS}s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      @keyframes flipIn${i} {
        0%, ${start}% { opacity: 0; transform: scaleX(0.05); }
        ${end}%, 88% { opacity: 1; transform: scaleX(1); }
        95%, 100% { opacity: 0; transform: scaleX(0.05); }
      }
    `;
  }).join('\n');

  const css = `
    ${tileCss}
    @media (prefers-reduced-motion: reduce) {
      .tk { opacity: 1 !important; transform: none !important; }
    }
  `;

  const subtitle = `ls ~/stack | wc -l  ${tools.length}`;
  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    ${cardHeader({ width, title: 'stack', subtitle, palette })}
    ${tilesSvg}
  `;

  const textUsed = `stack ${subtitle} ${tools.map((t) => t.name).join(' ')}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: 'Tech Stack', css, body, fontsCss });
}

async function renderStats(data, theme, palette, fonts) {
  const width = 630;
  const height = 382;
  const isSample = data.source !== 'github';
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos },
  ];

  const maxLog = Math.max(...metrics.map((m) => Math.log10(m.value + 1)), 1);
  const maxBlocks = 9;
  const padX = 48;
  const colSpan = (width - padX * 2) / metrics.length;
  const blockW = 54;
  const blockH = 19;
  const gap = 5;
  const baseY = 326;

  const towersSvg = metrics.map((m, ci) => {
    const cx = padX + colSpan * ci + colSpan / 2;
    const bx = cx - blockW / 2;
    const count = m.value <= 0
      ? 0
      : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks)));

    const slots = [];
    for (let b = 0; b < maxBlocks; b += 1) {
      const by = baseY - (b + 1) * (blockH + gap);
      slots.push(
        `<rect x="${bx.toFixed(1)}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[0]}" opacity="0.55"/>`,
      );
    }

    const filled = [];
    for (let b = 0; b < count; b += 1) {
      const by = baseY - (b + 1) * (blockH + gap);
      const shadeIdx = Math.min(4, Math.max(1, Math.round(1 + (b / Math.max(1, maxBlocks - 1)) * 3)));
      const cls = `sb sb-${ci}-${b}`;
      filled.push(
        `<rect class="${cls}" x="${bx.toFixed(1)}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${palette.squares[shadeIdx]}"/>`,
      );
    }

    const topY = baseY - count * (blockH + gap) - 12;
    return `
      ${slots.join('')}
      ${filled.join('')}
      <text class="sv sv-${ci}" x="${cx.toFixed(1)}" y="${topY}" font-size="18" font-weight="700" fill="${palette.text}" text-anchor="middle">${esc(formatNumber(m.value))}</text>
      <text x="${cx.toFixed(1)}" y="${baseY + 24}" font-size="13" font-weight="700" fill="${palette.muted}" text-anchor="middle">${esc(m.label)}</text>
    `;
  }).join('');

  const animRules = [];
  metrics.forEach((m, ci) => {
    const count = m.value <= 0
      ? 0
      : Math.max(1, Math.min(maxBlocks, Math.round((Math.log10(m.value + 1) / maxLog) * maxBlocks)));
    for (let b = 0; b < count; b += 1) {
      const start = (2 + ci * 2.1 + b * 0.9).toFixed(2);
      const end = (Number(start) + 4.2).toFixed(2);
      animRules.push(`
        .sb-${ci}-${b} { animation: drop-${ci}-${b} ${LOOP_SECONDS}s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
        @keyframes drop-${ci}-${b} {
          0%, ${start}% { opacity: 0; transform: translateY(-28px); }
          ${end}%, 88% { opacity: 1; transform: translateY(0); }
          95%, 100% { opacity: 0; transform: translateY(8px); }
        }
      `);
    }
    const vStart = (6 + ci * 2.1 + count * 0.9).toFixed(2);
    const vEnd = (Number(vStart) + 3.8).toFixed(2);
    animRules.push(`
      .sv-${ci} { animation: svIn-${ci} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes svIn-${ci} {
        0%, ${vStart}% { opacity: 0; transform: translateY(6px); }
        ${vEnd}%, 88% { opacity: 1; transform: translateY(0); }
        95%, 100% { opacity: 0; }
      }
    `);
  });

  const css = `
    ${animRules.join('\n')}
    @media (prefers-reduced-motion: reduce) {
      .sb, .sv { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    ${cardHeader({ width, title: 'stats', subtitle: 'log scale', palette, badge: isSample ? 'Sample data' : '' })}
    ${towersSvg}
  `;

  const textUsed = `stats log scale Sample data ${metrics.map((m) => `${m.label} ${formatNumber(m.value)}`).join(' ')}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: 'GitHub Stats', css, body, fontsCss });
}

async function renderLanguages(data, theme, palette, fonts) {
  const width = 630;
  const height = 382;
  const isSample = data.source !== 'github';
  const langs = (data.languages || []).slice(0, 6);

  // Build exact 100-square array
  const cells = [];
  for (const lang of langs) {
    for (let i = 0; i < lang.percent && cells.length < 100; i += 1) {
      cells.push({ name: lang.name, color: lang.color });
    }
  }
  while (cells.length < 100) {
    cells.push({ name: 'Other', color: palette.squares[0] });
  }

  const gridX = 32;
  const gridY = 78;
  const cellSize = 23;
  const cellGap = 4.6;

  const rects = cells.map((cell, i) => {
    const col = i % 10;
    const row = Math.floor(i / 10);
    const x = gridX + col * (cellSize + cellGap);
    const y = gridY + row * (cellSize + cellGap);
    const wave = Math.min(15, Math.floor((i / 100) * 16));
    return `<rect class="lg lg${wave}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cellSize}" height="${cellSize}" rx="4" fill="${cell.color}"/>`;
  }).join('');

  const legendX = 336;
  const legendStartY = 98;
  const legendGapY = 40;
  const legendSvg = langs.map((lang, i) => {
    const y = legendStartY + i * legendGapY;
    const barW = Math.max(8, Math.round((lang.percent / 100) * 238));
    return `
      <g class="ll ll${i}">
        <rect x="${legendX}" y="${y - 11}" width="12" height="12" rx="3" fill="${lang.color}"/>
        <text x="${legendX + 22}" y="${y}" font-size="14" font-weight="700" fill="${palette.text}">${esc(lang.name)}</text>
        <text x="${width - 32}" y="${y}" font-size="14" font-weight="700" fill="${palette.muted}" text-anchor="end">${lang.percent}%</text>
        <rect x="${legendX + 22}" y="${y + 8}" width="238" height="5" rx="2.5" fill="${palette.squares[0]}"/>
        <rect x="${legendX + 22}" y="${y + 8}" width="${barW}" height="5" rx="2.5" fill="${lang.color}"/>
      </g>
    `;
  }).join('');

  const waveCss = Array.from({ length: 16 }, (_, i) => {
    const start = (2 + i * 1.4).toFixed(2);
    const end = (Number(start) + 3.2).toFixed(2);
    return `
      .lg${i} { animation: lgIn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes lgIn${i} {
        0%, ${start}% { opacity: 0.12; transform: scale(0.8); }
        ${end}%, 88% { opacity: 1; transform: scale(1); }
        95%, 100% { opacity: 0.12; }
      }
    `;
  }).join('\n');

  const legendCss = langs.map((_, i) => {
    const start = (5 + i * 2.4).toFixed(2);
    const end = (Number(start) + 4.5).toFixed(2);
    return `
      .ll${i} { animation: llIn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes llIn${i} {
        0%, ${start}% { opacity: 0; transform: translateX(8px); }
        ${end}%, 88% { opacity: 1; transform: translateX(0); }
        95%, 100% { opacity: 0; }
      }
    `;
  }).join('\n');

  const css = `
    .lg { transform-box: fill-box; transform-origin: center; }
    ${waveCss}
    ${legendCss}
    @media (prefers-reduced-motion: reduce) {
      .lg, .ll { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    ${cardHeader({ width, title: 'languages', subtitle: '1 sq = 1%', palette, badge: isSample ? 'Sample data' : '' })}
    ${rects}
    ${legendSvg}
  `;

  const textUsed = `languages 1 sq = 1% Sample data ${langs.map((l) => `${l.name} ${l.percent}%`).join(' ')}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: 'Languages Breakdown', css, body, fontsCss });
}

async function renderStreak(data, theme, palette, fonts) {
  const width = 1280;
  const height = 276;
  const isSample = data.source !== 'github';
  const days = data.streak.days || [];
  const longestStart = data.streak.longest?.start;
  const longestEnd = data.streak.longest?.end;

  // Group into weeks (columns of 7 days starting Sunday)
  const firstDate = days[0] ? new Date(`${days[0].date}T00:00:00Z`) : new Date();
  const leadingBlanks = firstDate.getUTCDay();
  const padded = [
    ...Array.from({ length: leadingBlanks }, () => null),
    ...days,
  ];
  const weeks = [];
  for (let i = 0; i < padded.length; i += 7) {
    weeks.push(padded.slice(i, i + 7));
  }

  const gridX = 32;
  const gridY = 98;
  const cell = 11.4;
  const gap = 3.2;
  const step = cell + gap;

  const monthLabels = [];
  let prevMonth = -1;
  let lastLabelWeek = -4;
  const dayRects = [];
  let streakIndex = 0;
  const streakTotal = Math.max(1, data.streak.longest?.length || 1);

  weeks.forEach((week, wi) => {
    const firstValid = week.find(Boolean);
    if (firstValid) {
      const d = new Date(`${firstValid.date}T00:00:00Z`);
      const m = d.getUTCMonth();
      const skipPartialFirst = wi === 0 && d.getUTCDate() > 15;
      if (!skipPartialFirst && m !== prevMonth && wi < weeks.length - 1 && wi - lastLabelWeek >= 3) {
        prevMonth = m;
        lastLabelWeek = wi;
        const mName = d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
        monthLabels.push(
          `<text x="${(gridX + wi * step).toFixed(1)}" y="${gridY - 12}" font-size="11" fill="${palette.muted}">${mName}</text>`,
        );
      }
    }

    week.forEach((day, di) => {
      if (!day) return;
      const x = gridX + wi * step;
      const y = gridY + di * step;
      const fill = palette.squares[Math.max(0, Math.min(4, day.level))];
      const inLongest = longestStart && longestEnd && day.date >= longestStart && day.date <= longestEnd;

      dayRects.push(
        `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2.4" fill="${fill}"/>`,
      );

      if (inLongest) {
        const wave = Math.min(19, Math.floor((streakIndex / streakTotal) * 20));
        streakIndex += 1;
        const glowColor = theme === 'dark' ? '#FF5A5E' : '#E1141A';
        dayRects.push(
          `<rect class="stk s${wave}" x="${(x - 0.8).toFixed(1)}" y="${(y - 0.8).toFixed(1)}" width="${(cell + 1.6).toFixed(1)}" height="${(cell + 1.6).toFixed(1)}" rx="2.8" fill="${glowColor}" stroke="${palette.text}" stroke-width="0.9"/>`,
        );
      }
    });
  });

  // Right-side summary metrics
  const panelX = 838;
  const panelW = width - panelX - 32;
  const cards = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: formatNumber(data.streak.totalContributions),
      sub: 'Past 365 days',
    },
    {
      label: 'CURRENT STREAK',
      value: `${data.streak.current?.length || 0} days`,
      sub: formatRange(data.streak.current?.start, data.streak.current?.end),
    },
    {
      label: 'LONGEST STREAK',
      value: `${data.streak.longest?.length || 0} days`,
      sub: formatRange(data.streak.longest?.start, data.streak.longest?.end),
      highlight: true,
    },
  ];

  const kpiSvg = cards.map((c, i) => {
    const cy = 72 + i * 62;
    return `
      <g class="kp kp${i}">
        <rect x="${panelX}" y="${cy}" width="${panelW}" height="52" rx="10" fill="${theme === 'dark' ? '#1B0D0E' : '#F5EAE4'}" stroke="${c.highlight ? palette.squares[3] : palette.border}" stroke-width="${c.highlight ? 1.5 : 1}"/>
        <text x="${panelX + 18}" y="${cy + 21}" font-size="10.5" font-weight="700" fill="${palette.muted}">${esc(c.label)}</text>
        <text x="${panelX + 18}" y="${cy + 40}" font-size="12" font-weight="400" fill="${palette.muted}">${esc(c.sub)}</text>
        <text x="${panelX + panelW - 18}" y="${cy + 33}" font-size="20" font-weight="700" fill="${c.highlight ? palette.squares[theme === 'dark' ? 4 : 3] : palette.text}" text-anchor="end">${esc(c.value)}</text>
      </g>
    `;
  }).join('');

  const legendY = gridY + 7 * step + 18;
  const heatLegend = [
    `<text x="${gridX}" y="${legendY + 9}" font-size="11" fill="${palette.muted}">Less</text>`,
    ...palette.squares.map((sq, i) =>
      `<rect x="${gridX + 36 + i * 15}" y="${legendY}" width="11" height="11" rx="2.2" fill="${sq}"/>`,
    ),
    `<text x="${gridX + 36 + 5 * 15 + 4}" y="${legendY + 9}" font-size="11" fill="${palette.muted}">More</text>`,
    `<rect x="${gridX + 178}" y="${legendY}" width="11" height="11" rx="2.2" fill="${palette.squares[theme === 'dark' ? 4 : 3]}" stroke="${palette.text}" stroke-width="0.9"/>`,
    `<text x="${gridX + 195}" y="${legendY + 9}" font-size="11" fill="${palette.muted}">Longest streak highlight</text>`,
  ].join('');

  const streakCss = Array.from({ length: 20 }, (_, i) => {
    const start = (4 + i * 1.4).toFixed(2);
    const end = (Number(start) + 2.8).toFixed(2);
    return `
      .s${i} { animation: stkOn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes stkOn${i} {
        0%, ${start}% { opacity: 0; }
        ${end}%, 88% { opacity: 1; }
        95%, 100% { opacity: 0; }
      }
    `;
  }).join('\n');

  const kpiCss = cards.map((_, i) => {
    const start = (12 + i * 5).toFixed(1);
    const end = (Number(start) + 6).toFixed(1);
    return `
      .kp${i} { animation: kpIn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes kpIn${i} {
        0%, ${start}% { opacity: 0.25; transform: translateX(6px); }
        ${end}%, 88% { opacity: 1; transform: translateX(0); }
        95%, 100% { opacity: 0.25; }
      }
    `;
  }).join('\n');

  const css = `
    ${streakCss}
    ${kpiCss}
    @media (prefers-reduced-motion: reduce) {
      .stk, .kp { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    ${cardHeader({ width, title: 'streak', subtitle: '365-day contribution graph', palette, badge: isSample ? 'Sample data' : '' })}
    ${monthLabels.join('')}
    ${dayRects.join('')}
    ${heatLegend}
    ${kpiSvg}
  `;

  const textUsed = `streak 365-day contribution graph Sample data Less More Longest streak highlight Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec ${cards.map((c) => `${c.label} ${c.value} ${c.sub}`).join(' ')}`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: 'Contribution Streak', css, body, fontsCss });
}

async function renderProjectsHeading(palette, fonts) {
  const width = 1280;
  const height = 62;
  const css = `
    .ph-dot { animation: phPulse ${LOOP_SECONDS}s ease-in-out infinite; }
    @keyframes phPulse {
      0%, 20%, 88%, 100% { opacity: 1; }
      54% { opacity: 0.45; }
    }
  `;
  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    <rect class="ph-dot" x="30" y="26.5" width="9" height="9" rx="2" fill="${palette.squares[3]}"/>
    <text x="48" y="36" font-size="15" font-weight="700" fill="${palette.text}">projects</text>
    <text x="142" y="36" font-size="12.5" font-weight="400" fill="${palette.muted}">ls ~/repos --featured</text>
    <text x="${width - 32}" y="36" font-size="12" font-weight="400" fill="${palette.muted}" text-anchor="end">click any card to view repo ↗</text>
  `;
  const fontsCss = await buildFontCss(fonts, 'projects ls ~/repos --featured click any card to view repo ↗');
  return wrapSvg({ width, height, title: 'Featured Projects', css, body, fontsCss });
}

async function renderProjectCard(project, index, theme, palette, fonts) {
  const width = 630;
  const height = 198;
  const descLines = wrapText(project.description, 56).slice(0, 2);

  let tagX = 32;
  const tags = (project.tags || []).slice(0, 3);
  const tagY = 148;
  const tagsSvg = tags.map((tag) => {
    const tw = Math.max(54, tag.length * 7.8 + 20);
    const svg = `
      <rect x="${tagX}" y="${tagY}" width="${tw}" height="24" rx="6" fill="${theme === 'dark' ? '#1F0F10' : '#F4E6E0'}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${(tagX + tw / 2).toFixed(1)}" y="${tagY + 16}" font-size="11.5" font-weight="700" fill="${palette.muted}" text-anchor="middle">${esc(tag)}</text>
    `;
    tagX += tw + 8;
    return svg;
  }).join('');

  const langText = project.language || 'Code';
  const langX = width - 32;
  const start = (4 + index * 3.5).toFixed(1);
  const end = (Number(start) + 6).toFixed(1);

  const css = `
    .pj-bar {
      stroke-dasharray: 162;
      stroke-dashoffset: 0;
      animation: barDraw ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes barDraw {
      0%, ${start}% { stroke-dashoffset: 162; }
      ${end}%, 88% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: 162; }
    }
    .pj-in {
      animation: pjFade ${LOOP_SECONDS}s ease-out infinite;
    }
    @keyframes pjFade {
      0%, ${start}% { opacity: 0.2; transform: translateY(5px); }
      ${end}%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0.2; }
    }
    @media (prefers-reduced-motion: reduce) {
      .pj-bar { stroke-dashoffset: 0 !important; }
      .pj-in { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    <line class="pj-bar" x1="1.5" y1="18" x2="1.5" y2="${height - 18}" stroke="${palette.squares[3]}" stroke-width="3" stroke-linecap="round"/>
    <g class="pj-in">
      <rect x="32" y="28" width="10" height="10" rx="2.2" fill="${palette.squares[3]}"/>
      <text x="50" y="38" font-size="18" font-weight="700" fill="${palette.text}">${esc(project.name)}</text>
      <text x="${width - 32}" y="38" font-size="16" font-weight="700" fill="${palette.muted}" text-anchor="end">↗</text>
      ${descLines.map((line, i) =>
        `<text x="32" y="${74 + i * 24}" font-size="14" font-weight="400" fill="${palette.muted}">${esc(line)}</text>`,
      ).join('')}
      ${tagsSvg}
      <text x="${langX}" y="${tagY + 16}" font-size="12.5" font-weight="700" fill="${palette.text}" text-anchor="end">${esc(langText)}</text>
      <rect x="${(langX - langText.length * 7.5 - 16).toFixed(1)}" y="${tagY + 6.5}" width="10" height="10" rx="2.5" fill="${project.languageColor || palette.squares[3]}"/>
    </g>
  `;

  const textUsed = `${project.name} ${project.description} ${langText} ${tags.join(' ')} ↗`;
  const fontsCss = await buildFontCss(fonts, textUsed);
  return wrapSvg({ width, height, title: project.name, css, body, fontsCss });
}

async function renderLinkCard(link, index, theme, palette, fonts) {
  const width = 294;
  const height = 84;
  const icon = getIcon(link.slug);
  const iconColor = adjustIconColor(icon.hex, theme, palette);
  const start = (3 + index * 2.8).toFixed(1);
  const end = (Number(start) + 5.5).toFixed(1);

  const css = `
    .lk-in { animation: lkPop ${LOOP_SECONDS}s ease-out infinite; transform-origin: center; transform-box: fill-box; }
    @keyframes lkPop {
      0%, ${start}% { opacity: 0.25; transform: translateY(4px); }
      ${end}%, 88% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0.25; }
    }
    @media (prefers-reduced-motion: reduce) {
      .lk-in { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    <g class="lk-in">
      <rect x="18" y="18" width="48" height="48" rx="10" fill="${theme === 'dark' ? '#1E0E0F' : '#F4E6E0'}" stroke="${palette.border}" stroke-width="1"/>
      <svg x="30" y="30" width="24" height="24" viewBox="0 0 24 24">
        <path d="${icon.path}" fill="${iconColor}"/>
      </svg>
      <text x="80" y="38" font-size="15.5" font-weight="700" fill="${palette.text}">${esc(link.label)}</text>
      <text x="80" y="58" font-size="12.5" font-weight="400" fill="${palette.muted}">${esc(link.handle)}</text>
      <rect x="${width - 22}" y="18" width="7" height="7" rx="1.5" fill="${palette.squares[3]}"/>
    </g>
  `;

  const fontsCss = await buildFontCss(fonts, `${link.label} ${link.handle}`);
  return wrapSvg({ width, height, title: `${link.label} (${link.handle})`, css, body, fontsCss });
}

async function renderFooter(palette, fonts) {
  const width = 1280;
  const height = 92;
  const barCount = 34;
  const barStartX = 278;
  const barCell = 15;
  const barGap = 5.5;

  const squares = Array.from({ length: barCount }, (_, i) => {
    const x = barStartX + i * (barCell + barGap);
    return `
      <rect x="${x.toFixed(1)}" y="38" width="${barCell}" height="${barCell}" rx="3" fill="${palette.squares[0]}"/>
      <rect class="fp fp${i}" x="${x.toFixed(1)}" y="38" width="${barCell}" height="${barCell}" rx="3" fill="${palette.squares[Math.min(4, 2 + Math.floor((i / barCount) * 2.5))]}"/>
    `;
  }).join('');

  const barCss = Array.from({ length: barCount }, (_, i) => {
    const start = (3 + i * 0.72).toFixed(2);
    const end = (Number(start) + 2.0).toFixed(2);
    return `
      .fp${i} { animation: fpOn${i} ${LOOP_SECONDS}s ease-out infinite; }
      @keyframes fpOn${i} {
        0%, ${start}% { opacity: 0; }
        ${end}%, 88% { opacity: 1; }
        95%, 100% { opacity: 0; }
      }
    `;
  }).join('\n');

  const css = `
    ${barCss}
    .done-msg { animation: doneFade ${LOOP_SECONDS}s ease-out infinite; }
    @keyframes doneFade {
      0%, 27% { opacity: 0; transform: translateX(6px); }
      33%, 88% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .fp, .done-msg { opacity: 1 !important; transform: none !important; }
    }
  `;

  const body = `
    <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
    <text x="32" y="51" font-size="14.5" font-weight="700" fill="${palette.squares[3]}">$</text>
    <text x="50" y="51" font-size="14.5" font-weight="700" fill="${palette.text}">git push origin main</text>
    ${squares}
    <g class="done-msg">
      <rect x="1028" y="40" width="11" height="11" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="1048" y="51" font-size="14.5" font-weight="700" fill="${palette.text}">Everything up-to-date</text>
    </g>
  `;

  const fontsCss = await buildFontCss(fonts, '$ git push origin main Everything up-to-date');
  return wrapSvg({ width, height, title: 'git push origin main — Everything up-to-date', css, body, fontsCss });
}

function picture(name, alt, widthAttr = '100%') {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthAttr}"></picture>`;
}

function buildReadme(config) {
  const p = config.projects || [];
  const l = config.links || [];

  const lines = [
    `<p align="center">`,
    `  ${picture('header', `${config.fullName} — ${config.role}`, '100%')}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${picture('about', 'About — git log graph', '100%')}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${picture('stack', 'Tech Stack', '100%')}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${picture('stats', 'GitHub Stats', '49%')}`,
    `  &nbsp;`,
    `  ${picture('languages', 'Languages Breakdown', '49%')}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${picture('streak', 'Contribution Streak', '100%')}`,
    `</p>`,
    ``,
    `<p align="center">`,
    `  ${picture('projects-heading', 'Featured Projects', '100%')}`,
    `</p>`,
    ``,
  ];

  if (p.length >= 2) {
    lines.push(`<p align="center">`);
    lines.push(`  <a href="${esc(p[0].url)}">${picture('project-1', p[0].name, '49%')}</a>`);
    lines.push(`  &nbsp;`);
    lines.push(`  <a href="${esc(p[1].url)}">${picture('project-2', p[1].name, '49%')}</a>`);
    lines.push(`</p>`);
    lines.push(``);
  }
  if (p.length >= 4) {
    lines.push(`<p align="center">`);
    lines.push(`  <a href="${esc(p[2].url)}">${picture('project-3', p[2].name, '49%')}</a>`);
    lines.push(`  &nbsp;`);
    lines.push(`  <a href="${esc(p[3].url)}">${picture('project-4', p[3].name, '49%')}</a>`);
    lines.push(`</p>`);
    lines.push(``);
  }

  if (l.length > 0) {
    lines.push(`<p align="center">`);
    l.slice(0, 4).forEach((link, idx) => {
      lines.push(`  <a href="${esc(link.url)}">${picture(`link-${idx + 1}`, `${link.label} (${link.handle})`, '23%')}</a>`);
      if (idx < Math.min(4, l.length) - 1) lines.push(`  &nbsp;`);
    });
    lines.push(`</p>`);
    lines.push(``);
  }

  lines.push(`<p align="center">`);
  lines.push(`  ${picture('footer', 'git push origin main — Everything up-to-date', '100%')}`);
  lines.push(`</p>`);
  lines.push(``);

  return lines.join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    console.log(`Loaded live GitHub data from ${DATA_PATH} (${data.fetchedAt})`);
  } catch {
    data = generateSampleData();
    console.log('No profile/data/github.json found — using clearly labeled sample data.');
  }

  const [fonts, avatarData] = await Promise.all([
    loadFonts(),
    sampleAvatarGrid(config.avatar, config.avatarCrop),
  ]);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const theme of ['light', 'dark']) {
    const palette = config.palette[theme];
    const outputs = [
      ['header', await renderHeader(config, theme, palette, avatarData, fonts)],
      ['about', await renderAbout(config, theme, palette, fonts)],
      ['stack', await renderStack(config, theme, palette, fonts)],
      ['stats', await renderStats(data, theme, palette, fonts)],
      ['languages', await renderLanguages(data, theme, palette, fonts)],
      ['streak', await renderStreak(data, theme, palette, fonts)],
      ['projects-heading', await renderProjectsHeading(palette, fonts)],
      ...await Promise.all(
        (config.projects || []).slice(0, 4).map(async (proj, idx) => [
          `project-${idx + 1}`,
          await renderProjectCard(proj, idx, theme, palette, fonts),
        ]),
      ),
      ...await Promise.all(
        (config.links || []).slice(0, 4).map(async (link, idx) => [
          `link-${idx + 1}`,
          await renderLinkCard(link, idx, theme, palette, fonts),
        ]),
      ),
      ['footer', await renderFooter(palette, fonts)],
    ];

    for (const [name, svg] of outputs) {
      const outPath = path.join(CARDS_DIR, `${name}-${theme}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      written.push(`${name}-${theme}.svg`);
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${written.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
