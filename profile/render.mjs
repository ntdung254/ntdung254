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
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT_DIR,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const MODES = ['light', 'dark'];

// 5x7 pixel font for header name
const PIXEL_FONT = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10011', '10001', '10001', '01111'],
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
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  '.': ['000', '000', '000', '000', '000', '010', '010'],
};

// Simple line icon fallbacks when simple-icons does not have a matching slug
const LINE_ICONS = {
  sql: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-13"/><path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3"/>',
  database:
    '<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-13"/><path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3"/>',
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13.5c0-1.6 1.2-2.5 2.5-2.5s2.5.9 2.5 2.5V17"/>',
  email:
    '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3.5 3L7 15M12.5 15h4.5"/>',
  repo: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  pin: '<path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
  default: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 12h6M12 9v6"/>',
};

const ICON_BY_SLUG = new Map();
for (const entry of Object.values(simpleIcons)) {
  if (entry && typeof entry === 'object' && entry.slug && entry.path) {
    ICON_BY_SLUG.set(entry.slug.toLowerCase(), entry.path);
  }
}

function getIconSvgInner(slug, color) {
  const key = String(slug || '').toLowerCase();
  if (key === 'sql' || key === 'database') {
    return `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${LINE_ICONS.sql}</g>`;
  }
  const siPath = ICON_BY_SLUG.get(key);
  if (siPath) {
    return `<path d="${siPath}" fill="${color}"/>`;
  }
  const line = LINE_ICONS[key] ?? LINE_ICONS.default;
  return `<g fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${line}</g>`;
}

function escapeXml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function fmt(num) {
  return Number(num).toLocaleString('en-US');
}

function fmtShortDate(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function fmtMonthYear(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function fmtMonth(iso) {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
}

function hashSeed(input) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        current = word;
      } else {
        current = word;
      }
    }
    if (lines.length === maxLines) break;
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  // Truncate final line if original text overflowed
  const joinedLen = lines.join(' ').length;
  const fullLen = words.join(' ').length;
  if (joinedLen < fullLen && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] =
      last.length > maxChars - 1 ? `${last.slice(0, maxChars - 1).trimEnd()}…` : `${last}…`;
  } else if (lines.length > 0 && lines[lines.length - 1].length > maxChars) {
    lines[lines.length - 1] = `${lines[lines.length - 1].slice(0, maxChars - 1)}…`;
  }
  return lines;
}

function truncateText(text, maxChars) {
  const s = String(text || '');
  return s.length > maxChars ? `${s.slice(0, maxChars - 1)}…` : s;
}

function largestRemainderPercents(items) {
  const total = items.reduce((sum, item) => sum + item.size, 0);
  if (total <= 0) return [];
  const raw = items.map((item) => {
    const exact = (item.size / total) * 100;
    return {
      name: item.name,
      size: item.size,
      exact,
      floor: Math.floor(exact),
      rem: exact - Math.floor(exact),
    };
  });
  let remaining = 100 - raw.reduce((sum, r) => sum + r.floor, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem || b.size - a.size);
  for (let i = 0; i < byRem.length && remaining > 0; i++) {
    byRem[i].floor += 1;
    remaining -= 1;
  }
  return raw
    .map((r) => ({ name: r.name, percent: r.floor }))
    .filter((r) => r.percent > 0);
}

// Deterministic sample data (used only when profile/data/github.json is missing)
function buildSampleData() {
  const rng = mulberry32(hashSeed('ntdung254-sample-v1'));
  const today = new Date('2026-12-21T00:00:00Z');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 364);
  // Align start to Sunday
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const weeks = [];
  let cursor = new Date(start);
  let total = 0;
  let dayIdx = 0;
  const streakStartIdx = 262;
  const streakEndIdx = 285; // 24-day sample longest streak

  while (cursor <= today) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      if (cursor > today) break;
      const iso = cursor.toISOString().slice(0, 10);
      let count = 0;
      const isWeekend = d === 0 || d === 6;
      const inLongest = dayIdx >= streakStartIdx && dayIdx <= streakEndIdx;
      const inCurrent = dayIdx >= 358; // sample 7-day current streak
      if (inLongest || inCurrent) {
        count = 2 + Math.floor(rng() * 7);
      } else {
        const activeProb = isWeekend ? 0.32 : 0.56;
        if (rng() < activeProb) {
          const r = rng();
          count = r < 0.45 ? 1 + Math.floor(rng() * 2) : r < 0.8 ? 3 + Math.floor(rng() * 4) : 7 + Math.floor(rng() * 6);
        }
      }
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 8 ? 3 : 4;
      total += count;
      week.push({ date: iso, count, level });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      dayIdx++;
    }
    if (week.length) weeks.push(week);
  }

  return {
    isSample: true,
    stats: {
      commits: 412,
      pullRequests: 18,
      issues: 9,
      stars: 24,
      repos: 12,
      followers: 15,
    },
    calendar: {
      totalContributions: total,
      weeks,
    },
    languages: [
      { name: 'Python', size: 46000 },
      { name: 'JavaScript', size: 22000 },
      { name: 'SQL', size: 11000 },
      { name: 'Shell', size: 9000 },
      { name: 'C++', size: 7000 },
      { name: 'HTML', size: 5000 },
    ],
    repos: [],
  };
}

function computeStreaks(weeks) {
  const days = weeks.flat().filter(Boolean);
  if (!days.length) {
    return {
      firstDate: '',
      lastDate: '',
      total: 0,
      longest: { length: 0, start: '', end: '' },
      current: { length: 0, start: '', end: '' },
      longestSet: new Set(),
      longestOrdered: [],
    };
  }

  let bestLen = 0;
  let bestStart = '';
  let bestEnd = '';
  let runLen = 0;
  let runStart = '';

  for (const day of days) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen >= bestLen) {
        bestLen = runLen;
        bestStart = runStart;
        bestEnd = day.date;
      }
    } else {
      runLen = 0;
    }
  }

  // Current streak (count backwards from today; allow today == 0 if yesterday > 0)
  let curLen = 0;
  let curStart = '';
  let curEnd = '';
  let idx = days.length - 1;
  if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    if (curLen === 0) curEnd = days[idx].date;
    curStart = days[idx].date;
    curLen += 1;
    idx -= 1;
  }

  const longestOrdered = [];
  const longestSet = new Set();
  if (bestLen > 0) {
    for (const day of days) {
      if (day.date >= bestStart && day.date <= bestEnd) {
        longestOrdered.push(day.date);
        longestSet.add(day.date);
      }
    }
  }

  return {
    firstDate: days[0].date,
    lastDate: days[days.length - 1].date,
    total: days.reduce((s, d) => s + d.count, 0),
    longest: { length: bestLen, start: bestStart, end: bestEnd },
    current: { length: curLen, start: curStart, end: curEnd },
    longestSet,
    longestOrdered,
  };
}

// Convert profile photo into a grid x grid array of shade indices (0 = empty bg, 1..7 = accent shades)
async function buildAvatarGrid(avatarConfig) {
  const size = avatarConfig.grid ?? 40;
  const imgPath = path.resolve(ROOT_DIR, avatarConfig.path);
  let pipeline = sharp(imgPath);
  const meta = await pipeline.metadata();

  if (avatarConfig.crop) {
    const { left, top, width, height } = avatarConfig.crop;
    const safeLeft = Math.max(0, Math.min(left, (meta.width ?? width) - 1));
    const safeTop = Math.max(0, Math.min(top, (meta.height ?? height) - 1));
    const safeW = Math.min(width, (meta.width ?? width) - safeLeft);
    const safeH = Math.min(height, (meta.height ?? height) - safeTop);
    pipeline = pipeline.extract({ left: safeLeft, top: safeTop, width: safeW, height: safeH });
  }

  const fitMode = avatarConfig.fit === 'contain' ? 'contain' : 'cover';
  const padBg =
    avatarConfig.bgMode === 'light'
      ? { r: 255, g: 255, b: 255, alpha: 1 }
      : { r: 0, g: 0, b: 0, alpha: 1 };

  const { data, info } = await pipeline
    .resize(size, size, { fit: fitMode, background: padBg, kernel: 'lanczos3' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = [];
  for (let i = 0; i < size * size; i++) {
    const r = data[i * info.channels];
    const g = data[i * info.channels + 1];
    const b = data[i * info.channels + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    pixels.push({ r, g, b, lum });
  }

  // Estimate background luminance & color from border ring
  const border = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (x === 0 || x === size - 1 || y === 0 || y === size - 1) {
        border.push(pixels[y * size + x]);
      }
    }
  }
  const avgLum = border.reduce((s, p) => s + p.lum, 0) / border.length;
  const avgR = border.reduce((s, p) => s + p.r, 0) / border.length;
  const avgG = border.reduce((s, p) => s + p.g, 0) / border.length;
  const avgB = border.reduce((s, p) => s + p.b, 0) / border.length;

  const isDarkBg =
    avatarConfig.bgMode === 'dark' ? true : avatarConfig.bgMode === 'light' ? false : avgLum < 100;
  const customThreshold = typeof avatarConfig.threshold === 'number' ? avatarConfig.threshold : null;
  const gamma = typeof avatarConfig.gamma === 'number' ? avatarConfig.gamma : 1;

  // Optional clean cloud-silhouette mask to strip away outer server-rack / background noise
  const inIsolateMask = (idx) => {
    if (avatarConfig.isolate !== 'cloud') return true;
    const x = idx % size;
    const y = Math.floor(idx / size);
    // Normalized coords aligned to a 40x40 grid around the centered cloud+padlock
    const nx = (x / (size - 1)) * 39;
    const ny = (y / (size - 1)) * 39;
    if (ny < 6 || ny > 32.5) return false;
    // Leftmost & rightmost hard bounds outside the cloud lobes
    const inTopDome = Math.hypot((nx - 20) / 8.8, (ny - 15.5) / 9.8) <= 1.0;
    const inLeftLobe = Math.hypot((nx - 12.2) / 10.6, (ny - 21.8) / 10.4) <= 1.0;
    const inRightLobe = Math.hypot((nx - 27.6) / 9.8, (ny - 21.8) / 10.2) <= 1.0;
    const inBaseBar = ny >= 24 && ny <= 32.2 && nx >= 5.5 && nx <= 33.8;
    const inPadlock = ny >= 11 && ny <= 29 && nx >= 13 && nx <= 26;
    return inTopDome || inLeftLobe || inRightLobe || inBaseBar || inPadlock;
  };

  const scores = pixels.map((p, idx) => {
    if (!inIsolateMask(idx)) {
      return { raw: 0, isBg: true };
    }
    const dist = Math.hypot(p.r - avgR, p.g - avgG, p.b - avgB);
    if (isDarkBg) {
      // Bright glowing foreground on dark background
      const isBg = customThreshold !== null ? p.lum < customThreshold : p.lum < avgLum + 22 && dist < 48;
      return { raw: p.lum, isBg };
    }
    // Portrait / dark subject on light background
    const darkSignal = 255 - p.lum;
    const isBg = customThreshold !== null ? darkSignal < customThreshold : dist < 34;
    return { raw: darkSignal, isBg };
  });

  const fgValues = scores
    .filter((s) => !s.isBg)
    .map((s) => s.raw)
    .sort((a, b) => a - b);

  const minFg = fgValues[Math.floor(fgValues.length * 0.03)] ?? 0;
  const maxFg = fgValues[Math.floor(fgValues.length * 0.96)] ?? 255;
  const span = Math.max(1, maxFg - minFg);

  return scores.map((s) => {
    if (s.isBg || fgValues.length === 0) return 0;
    const linear = Math.max(0, Math.min(1, (s.raw - minFg) / span));
    const norm = Math.pow(linear, gamma);
    return 1 + Math.min(6, Math.floor(norm * 7));
  });
}

function buildPixelNameMatrix(text) {
  const upper = String(text || 'NTD').toUpperCase();
  const rows = 7;
  const glyphs = [...upper].map((ch) => PIXEL_FONT[ch] ?? PIXEL_FONT[' ']);
  const letterGap = upper.length <= 4 ? 2 : 1;
  const letterWidth = glyphs.reduce((sum, g) => sum + g[0].length, 0) + Math.max(0, glyphs.length - 1) * letterGap;
  const cols = Math.max(letterWidth + 6, 29);
  const padLeft = Math.floor((cols - letterWidth) / 2);
  const totalRows = rows + 2; // 1 row padding top & bottom

  const mask = Array.from({ length: totalRows }, () => Array(cols).fill(false));
  let x = padLeft;
  for (const glyph of glyphs) {
    const gw = glyph[0].length;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < gw; c++) {
        if (glyph[r][c] === '1') {
          mask[r + 1][x + c] = true;
        }
      }
    }
    x += gw + letterGap;
  }
  return { mask, rows: totalRows, cols };
}

async function fontFaceCss(text, regularBuf, boldBuf) {
  const chars = [...new Set([...String(text), ' '])].sort().join('');
  const [subReg, subBold] = await Promise.all([
    subsetFont(regularBuf, chars, { targetFormat: 'woff2' }),
    subsetFont(boldBuf, chars, { targetFormat: 'woff2' }),
  ]);
  return [
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${subReg.toString('base64')}) format('woff2');}`,
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${subBold.toString('base64')}) format('woff2');}`,
  ].join('');
}

function renderPillBadge(x, y, label, theme, { dot = false, alignRight = true } = {}) {
  const w = Math.max(66, Math.round(label.length * 6.8 + (dot ? 28 : 20)));
  const h = 24;
  const rx = alignRight ? x - w : x;
  const dotMarkup = dot
    ? `<circle cx="${rx + 12}" cy="${y + h / 2}" r="3" fill="${theme.accent}"/>`
    : '';
  const tx = dot ? rx + 21 : rx + w / 2;
  const anchor = dot ? 'start' : 'middle';
  return `
    <g>
      <rect x="${rx}" y="${y}" width="${w}" height="${h}" rx="6" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>
      ${dotMarkup}
      <text x="${tx}" y="${y + 16}" text-anchor="${anchor}" font-size="11" font-weight="400" fill="${theme.accent}">${escapeXml(label)}</text>
    </g>`;
}

function renderCardHeaderBar(x, y, width, title, rightLabel, theme, isSample = false, subtitle = '') {
  const titleText = escapeXml(title);
  const subX = x + 18 + title.length * 9.5 + 10;
  const subtitleMarkup = subtitle
    ? `<text x="${subX}" y="${y + 11}" font-size="12" font-weight="400" fill="${theme.muted}">${escapeXml(subtitle)}</text>`
    : '';
  const rightContent = isSample
    ? renderPillBadge(x + width, y - 6, 'Sample data', theme, { dot: true, alignRight: true })
    : rightLabel
      ? renderPillBadge(x + width, y - 6, rightLabel, theme, { dot: false, alignRight: true })
      : '';
  return `
    <g>
      <rect x="${x}" y="${y + 2}" width="9" height="9" rx="2.5" fill="${theme.accent}"/>
      <text x="${x + 18}" y="${y + 11}" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="0.08em">${titleText}</text>
      ${subtitleMarkup}
      ${rightContent}
    </g>`;
}

async function wrapSvg({ width, height, title, textUsed, css, defs = '', body, theme, regularBuf, boldBuf }) {
  const fontCss = await fontFaceCss(textUsed, regularBuf, boldBuf);
  const fullCss = [
    fontCss,
    `text{font-family:'JetBrains Mono',monospace;}`,
    css,
    `@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;}}`,
  ].join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>${fullCss}</style>
  <defs>${defs}</defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="1"/>
  ${body}
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, avatarGrid, mode, fonts) {
  const theme = config.theme[mode];
  const W = 1280;
  const H = 420;
  const gridN = config.avatar.grid ?? 40;
  const aCell = 7.2;
  const aGap = 1.4;
  const aTotal = gridN * aCell + (gridN - 1) * aGap; // ~342.6
  const aFrameX = 34;
  const aFrameY = 26;
  const aFrameSize = 368;
  const aStartX = aFrameX + (aFrameSize - aTotal) / 2;
  const aStartY = aFrameY + (aFrameSize - aTotal) / 2;

  const avatarRects = [];
  const avatarBgRects = [];
  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const shadeIdx = avatarGrid[r * gridN + c];
      const x = (aStartX + c * (aCell + aGap)).toFixed(1);
      const y = (aStartY + r * (aCell + aGap)).toFixed(1);
      avatarBgRects.push(
        `<rect x="${x}" y="${y}" width="${aCell}" height="${aCell}" rx="1.8" fill="${theme.levels[0]}"/>`
      );
      if (shadeIdx > 0) {
        const fill = theme.avatarShades[shadeIdx - 1];
        const bucket = Math.min(19, Math.floor(((r + c) / (2 * (gridN - 1))) * 20));
        avatarRects.push(
          `<rect class="av-${bucket}" x="${x}" y="${y}" width="${aCell}" height="${aCell}" rx="1.8" fill="${fill}"/>`
        );
      }
    }
  }

  // Name pixel grid on the right:
  // Finished = crisp two-tone bright blue letters on quiet uniform levels[0] grid.
  // Empty transition = FULL lively random contribution graph across every cell!
  const { mask, rows, cols } = buildPixelNameMatrix(config.name);
  const rightX = 446;
  const rightW = 796;
  const nGap = 5;
  const nCell = Math.min(22, Math.floor((rightW - (cols - 1) * nGap) / cols));
  const nGridW = cols * nCell + (cols - 1) * nGap;
  const nGridH = rows * nCell + (rows - 1) * nGap;
  const nStartX = rightX;
  const nStartY = 60 + Math.max(0, (242 - nGridH) / 2);

  const rng = mulberry32(hashSeed(`header-${config.name}-${config.username}`));
  const nameRects = [];
  const colBuckets = Math.min(14, cols);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (nStartX + c * (nCell + nGap)).toFixed(1);
      const y = (nStartY + r * (nCell + nGap)).toFixed(1);
      const randLevel = rng() < 0.34 ? 0 : rng() < 0.62 ? 1 : rng() < 0.82 ? 2 : rng() < 0.94 ? 3 : 4;
      const b = Math.min(colBuckets - 1, Math.floor((c / cols) * colBuckets));
      if (mask[r][c]) {
        const shadeCls = rng() < 0.42 ? 'hi' : 'mid';
        const litFill = shadeCls === 'hi' ? theme.levels[4] : theme.levels[3];
        nameRects.push(
          `<rect class="nm-${b} nm-${shadeCls}-r${randLevel}" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="4.5" fill="${litFill}"/>`
        );
      } else {
        nameRects.push(
          `<rect class="nb-${b} nb-r${randLevel}" x="${x}" y="${y}" width="${nCell}" height="${nCell}" rx="4.5" fill="${theme.levels[0]}"/>`
        );
      }
    }
  }

  // Generate CSS keyframes (12s loop)
  // Avatar: 0-68% finished, 72-80% completely EMPTY frame (opacity 0), 82-97% ripple build!
  const cssParts = [];
  for (let b = 0; b < 20; b++) {
    const clearStart = (68 + b * 0.22).toFixed(2);
    const clearEnd = (72 + b * 0.22).toFixed(2);
    const buildStart = (82 + b * 0.56).toFixed(2);
    const buildEnd = (86 + b * 0.56).toFixed(2);
    cssParts.push(
      `@keyframes avk${b}{0%,${clearStart}%,${buildEnd}%,100%{opacity:1;transform:scale(1);}${clearEnd}%,${buildStart}%{opacity:0;transform:scale(0.45);}}` +
        `.av-${b}{transform-box:fill-box;transform-origin:center;animation:avk${b} 12s ease-in-out infinite;}`
    );
  }

  // Name letters + background cells morph together into a full random contribution graph,
  // then NTD lights up cleanly from left to right!
  for (let b = 0; b < colBuckets; b++) {
    const toRandStart = (66 + b * 0.22).toFixed(2);
    const toRandEnd = (71 + b * 0.22).toFixed(2);
    const revealStart = (80 + b * 0.85).toFixed(2);
    const revealEnd = (83.5 + b * 0.85).toFixed(2);
    for (let rl = 0; rl <= 4; rl++) {
      const randColor = theme.levels[rl];
      cssParts.push(
        `@keyframes nmk-mid-${b}-r${rl}{0%,${toRandStart}%,${revealEnd}%,100%{fill:${theme.levels[3]};transform:scale(1);}${toRandEnd}%,${revealStart}%{fill:${randColor};transform:scale(0.95);}}` +
          `@keyframes nmk-hi-${b}-r${rl}{0%,${toRandStart}%,${revealEnd}%,100%{fill:${theme.levels[4]};transform:scale(1);}${toRandEnd}%,${revealStart}%{fill:${randColor};transform:scale(0.95);}}` +
          `.nm-${b}.nm-mid-r${rl}{transform-box:fill-box;transform-origin:center;animation:nmk-mid-${b}-r${rl} 12s ease-in-out infinite;}` +
          `.nm-${b}.nm-hi-r${rl}{transform-box:fill-box;transform-origin:center;animation:nmk-hi-${b}-r${rl} 12s ease-in-out infinite;}`
      );
      if (rl > 0) {
        cssParts.push(
          `@keyframes nbk-${b}-r${rl}{0%,${toRandStart}%,${revealEnd}%,100%{fill:${theme.levels[0]};}${toRandEnd}%,${revealStart}%{fill:${randColor};}}` +
            `.nb-${b}.nb-r${rl}{animation:nbk-${b}-r${rl} 12s ease-in-out infinite;}`
        );
      }
    }
  }

  // Breadcrumb, role, location & badge fade out cleanly during the empty/graph state
  cssParts.push(
    `@keyframes hdrFade{0%,66%,95%,100%{opacity:1;}71%,86%{opacity:0;}}` +
      `.hdr-meta{animation:hdrFade 12s ease-in-out infinite;}`
  );

  // Light sweep band across the name grid (starts hidden at opacity 0)
  cssParts.push(
    `@keyframes sweepMove{0%,16%{transform:translateX(-260px);opacity:0;}20%{opacity:${theme.sweepOpacity};}34%{opacity:${theme.sweepOpacity};}39%,100%{transform:translateX(${nGridW + 260}px);opacity:0;}}` +
      `.sweep{opacity:0;animation:sweepMove 12s ease-in-out infinite;}`
  );

  const roleY = 342;
  const locY = 374;
  const handleText = `@${config.username}`;
  const badgeW = Math.max(114, handleText.length * 8.4 + 28);
  const badgeX = nStartX + nGridW - badgeW;
  const crumbText = `profile / ${config.username}`;

  const textUsed = `${crumbText}${config.role}${config.location}${handleText}`;
  const defs = `
    <clipPath id="nameClip">
      <rect x="${nStartX.toFixed(1)}" y="${nStartY.toFixed(1)}" width="${nGridW.toFixed(1)}" height="${nGridH.toFixed(1)}" rx="6"/>
    </clipPath>
    <linearGradient id="sweepGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${theme.sweep}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${theme.sweep}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${theme.sweep}" stop-opacity="0"/>
    </linearGradient>`;

  const body = `
    <rect x="${aFrameX}" y="${aFrameY}" width="${aFrameSize}" height="${aFrameSize}" rx="14" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <g>${avatarBgRects.join('')}</g>
    <g>${avatarRects.join('')}</g>

    <g class="hdr-meta">
      <rect x="${rightX}" y="31" width="9" height="9" rx="2" fill="${theme.levels[1]}"/>
      <rect x="${rightX + 13}" y="31" width="9" height="9" rx="2" fill="${theme.levels[2]}"/>
      <rect x="${rightX + 26}" y="31" width="9" height="9" rx="2" fill="${theme.levels[3]}"/>
      <text x="${rightX + 46}" y="40" font-size="13" font-weight="400" fill="${theme.muted}">${escapeXml(crumbText)}</text>
    </g>

    <g clip-path="url(#nameClip)">
      <g>${nameRects.join('')}</g>
      <g class="sweep">
        <rect x="${(nStartX - 80).toFixed(1)}" y="${(nStartY - 30).toFixed(1)}" width="150" height="${(nGridH + 60).toFixed(1)}" fill="url(#sweepGrad)" transform="rotate(14 ${nStartX.toFixed(1)} ${(nStartY + nGridH / 2).toFixed(1)})"/>
      </g>
    </g>

    <g class="hdr-meta">
      <text x="${rightX}" y="${roleY}" font-size="25" font-weight="700" fill="${theme.text}" letter-spacing="-0.02em">${escapeXml(config.role)}</text>

      <g transform="translate(${rightX}, ${locY - 15}) scale(0.76)">
        ${getIconSvgInner('pin', theme.muted)}
      </g>
      <text x="${rightX + 25}" y="${locY}" font-size="15.5" font-weight="400" fill="${theme.muted}">${escapeXml(config.location)}</text>

      <g>
        <rect x="${badgeX}" y="${roleY - 14}" width="${badgeW}" height="34" rx="8" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>
        <text x="${badgeX + badgeW / 2}" y="${roleY + 8}" text-anchor="middle" font-size="13.5" font-weight="400" fill="${theme.accent}">${escapeXml(handleText)}</text>
      </g>
    </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — ${config.role} (${config.location})`,
    textUsed,
    css: cssParts.join(''),
    defs,
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 2. STACK CARD (1280 x dynamic rows of 8 square tiles)
// ---------------------------------------------------------------------------
async function renderStackCard(config, mode, fonts) {
  const theme = config.theme[mode];
  const items = config.stack ?? [];
  const W = 1280;
  const padX = 36;
  const perRow = 8;
  const gap = 16;
  const innerW = W - padX * 2;
  const tileSize = Math.floor((innerW - gap * (perRow - 1)) / perRow);
  const rows = Math.max(1, Math.ceil(items.length / perRow));
  const gridTop = 74;
  const H = gridTop + rows * tileSize + (rows - 1) * gap + 34;

  const tiles = [];
  const cssParts = [];

  items.forEach((item, i) => {
    const r = Math.floor(i / perRow);
    const c = i % perRow;
    const x = padX + c * (tileSize + gap);
    const y = gridTop + r * (tileSize + gap);
    const clearStart = (72 + i * 0.9).toFixed(2);
    const clearEnd = (77 + i * 0.9).toFixed(2);
    const buildStart = (80 + i * 1.4).toFixed(2);
    const buildEnd = (86 + i * 1.4).toFixed(2);
    cssParts.push(
      `@keyframes flp${i}{0%,${clearStart}%,${buildEnd}%,100%{transform:scaleX(1);opacity:1;}${clearEnd}%,${buildStart}%{transform:scaleX(0.06);opacity:0;}}` +
        `.st-${i}{transform-box:fill-box;transform-origin:center;animation:flp${i} 11s ease-in-out infinite;}`
    );

    const iconSize = 44;
    const iconX = x + (tileSize - iconSize) / 2;
    const iconY = y + 32;
    const labelY = y + tileSize - 24;

    tiles.push(`
      <g class="st-${i}">
        <rect x="${x}" y="${y}" width="${tileSize}" height="${tileSize}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <rect x="${x + tileSize - 18}" y="${y + 11}" width="7" height="7" rx="1.8" fill="${theme.levels[2]}" opacity="0.65"/>
        <svg x="${iconX}" y="${iconY}" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24">
          ${getIconSvgInner(item.icon || item.name, theme.accent)}
        </svg>
        <text x="${x + tileSize / 2}" y="${labelY}" text-anchor="middle" font-size="13" font-weight="700" fill="${theme.text}">${escapeXml(item.name)}</text>
      </g>`);
  });

  const rightLabel = `${items.length} tools`;
  const textUsed = `STACK${rightLabel}${items.map((x) => x.name).join('')}`;
  const body = `
    ${renderCardHeaderBar(padX, 26, innerW, 'STACK', rightLabel, theme)}
    <line x1="${padX}" y1="56" x2="${padX + innerW}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${tiles.join('')}`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Tech Stack: ${items.map((x) => x.name).join(', ')}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 3. STATS CARD (630 x 360 — half width, stacked log-scale block towers)
// ---------------------------------------------------------------------------
async function renderStatsCard(config, data, mode, fonts) {
  const theme = config.theme[mode];
  const W = 630;
  const H = 360;
  const padX = 32;
  const innerW = W - padX * 2;
  const stats = data.stats;

  const metrics = [
    { label: 'Commits', value: stats.commits ?? 0 },
    { label: 'PRs', value: stats.pullRequests ?? 0 },
    { label: 'Issues', value: stats.issues ?? 0 },
    { label: 'Stars', value: stats.stars ?? 0 },
    { label: 'Repos', value: stats.repos ?? 0 },
  ];

  const maxBlocks = 10;
  const logMax = Math.max(...metrics.map((m) => Math.log10(Math.max(0, m.value) + 1)), Math.log10(11));

  const blockW = 72;
  const blockH = 14;
  const blockGap = 4;
  const colSpan = innerW / metrics.length;
  const baseLineY = 274; // bottom of lowest block

  const cssParts = [];
  const towerMarkup = [];

  metrics.forEach((m, mi) => {
    const cx = padX + colSpan * mi + colSpan / 2;
    const bx = cx - blockW / 2;
    const ratio = m.value <= 0 ? 0 : Math.log10(m.value + 1) / logMax;
    const litCount = m.value <= 0 ? 0 : Math.max(1, Math.min(maxBlocks, Math.round(ratio * maxBlocks)));

    const blocks = [];
    for (let bi = 0; bi < maxBlocks; bi++) {
      const by = baseLineY - (bi + 1) * blockH - bi * blockGap;
      if (bi < litCount) {
        const lvl =
          bi === litCount - 1 && litCount >= 8
            ? 4
            : Math.min(4, 1 + Math.floor((bi / Math.max(1, maxBlocks - 1)) * 4));
        const fill = theme.levels[lvl];
        const cls = `sb-${mi}-${bi}`;
        const clearStart = (72 + mi * 1.2 + (litCount - 1 - bi) * 0.4).toFixed(2);
        const clearEnd = (76 + mi * 1.2 + (litCount - 1 - bi) * 0.4).toFixed(2);
        const dropStart = (80 + mi * 1.8 + bi * 0.9).toFixed(2);
        const dropEnd = (84.5 + mi * 1.8 + bi * 0.9).toFixed(2);
        cssParts.push(
          `@keyframes ${cls}k{0%,${clearStart}%,${dropEnd}%,100%{transform:translateY(0);opacity:1;}${clearEnd}%{transform:translateY(-8px);opacity:0;}${dropStart}%{transform:translateY(-22px);opacity:0;}}` +
            `.${cls}{animation:${cls}k 12s cubic-bezier(.22,.9,.32,1) infinite;}`
        );
        blocks.push(
          `<rect class="${cls}" x="${bx.toFixed(1)}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${fill}"/>`
        );
      } else {
        blocks.push(
          `<rect x="${bx.toFixed(1)}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${theme.levels[0]}" opacity="0.34"/>`
        );
      }
    }

    const numStr = fmt(m.value);
    const numY = baseLineY - litCount * (blockH + blockGap) - 10;
    const pillW = Math.max(38, numStr.length * 12.5 + 16);
    const nCls = `sn-${mi}`;
    const nClear = (72 + mi * 1.2).toFixed(2);
    const nDrop = (84 + mi * 1.8 + litCount * 0.7).toFixed(2);
    const nEnd = Math.min(99, Number(nDrop) + 4).toFixed(2);
    cssParts.push(
      `@keyframes ${nCls}k{0%,${nClear}%,${nEnd}%,100%{opacity:1;transform:translateY(0);}${Number(nClear) + 4}%,${nDrop}%{opacity:0;transform:translateY(-8px);}}` +
        `.${nCls}{animation:${nCls}k 12s ease-out infinite;}`
    );

    towerMarkup.push(`
      <g>
        ${blocks.join('')}
        <g class="${nCls}">
          <rect x="${(cx - pillW / 2).toFixed(1)}" y="${numY - 19}" width="${pillW.toFixed(1)}" height="24" rx="5" fill="${theme.card}"/>
          <text x="${cx.toFixed(1)}" y="${numY}" text-anchor="middle" font-size="18" font-weight="700" fill="${theme.text}">${numStr}</text>
        </g>
        <text x="${cx.toFixed(1)}" y="${baseLineY + 22}" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.muted}">${escapeXml(m.label)}</text>
      </g>`);
  });

  cssParts.push(
    `@keyframes stFade{0%,70%,95%,100%{opacity:1;}75%,81%{opacity:0;}}` +
      `.fade-content{animation:stFade 12s ease-in-out infinite;}`
  );
  const footerText = `${fmt(stats.followers ?? 0)} followers · log scale`;
  const textUsed = `STATS${data.isSample ? 'Sample data' : ''}${metrics.map((m) => m.label + fmt(m.value)).join('')}${footerText}`;
  const body = `
    ${renderCardHeaderBar(padX, 26, innerW, 'STATS', '', theme, Boolean(data.isSample))}
    <line x1="${padX}" y1="56" x2="${padX + innerW}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    <g class="fade-content">
      ${towerMarkup.join('')}
      <line x1="${padX}" y1="312" x2="${padX + innerW}" y2="312" stroke="${theme.border}" stroke-width="1"/>
      <text x="${padX}" y="335" font-size="11.5" fill="${theme.muted}">${escapeXml(footerText)}</text>
      <text x="${padX + innerW}" y="335" text-anchor="end" font-size="11.5" fill="${theme.muted}">@${escapeXml(config.username)}</text>
    </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `GitHub Stats for ${config.username}${data.isSample ? ' (sample data)' : ''}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 4. LANGUAGES CARD (630 x 360 — half width, 10x10 1% square grid + legend)
// ---------------------------------------------------------------------------
async function renderLanguagesCard(config, data, mode, fonts) {
  const theme = config.theme[mode];
  const langPalette = config.languageColors[mode];
  const W = 630;
  const H = 360;
  const padX = 32;
  const innerW = W - padX * 2;

  const sorted = [...(data.languages ?? [])].sort((a, b) => b.size - a.size);
  const top = sorted.slice(0, 5);
  const restSize = sorted.slice(5).reduce((sum, l) => sum + l.size, 0);
  const grouped = restSize > 0 ? [...top, { name: 'Other', size: restSize }] : top;
  const shares = largestRemainderPercents(grouped);

  const cellColors = [];
  for (const s of shares) {
    const color = langPalette[s.name] ?? langPalette.Other ?? theme.accent;
    for (let i = 0; i < s.percent; i++) {
      cellColors.push(color);
    }
  }
  while (cellColors.length < 100) cellColors.push(theme.levels[0]);

  const gCell = 21;
  const gGap = 4;
  const gX = padX;
  const gY = 74;
  const cssParts = [];

  const buckets = 20;
  for (let b = 0; b < buckets; b++) {
    const clearStart = (72 + b * 0.28).toFixed(2);
    const clearEnd = (76.5 + b * 0.28).toFixed(2);
    const fillStart = (81 + b * 0.65).toFixed(2);
    const fillEnd = (85 + b * 0.65).toFixed(2);
    cssParts.push(
      `@keyframes lgk${b}{0%,${clearStart}%,${fillEnd}%,100%{opacity:1;transform:scale(1);}${clearEnd}%,${fillStart}%{opacity:0;transform:scale(0.5);}}` +
        `.lg-${b}{transform-box:fill-box;transform-origin:center;animation:lgk${b} 13s ease-in-out infinite;}`
    );
  }

  const gridRects = [];
  for (let idx = 0; idx < 100; idx++) {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gX + c * (gCell + gGap);
    const y = gY + r * (gCell + gGap);
    const b = Math.floor((idx / 100) * buckets);
    gridRects.push(
      `<rect x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${theme.levels[0]}" opacity="0.6"/>` +
        `<rect class="lg-${b}" x="${x}" y="${y}" width="${gCell}" height="${gCell}" rx="4" fill="${cellColors[idx]}"/>`
    );
  }

  // Legend on the right
  const legX = gX + 10 * (gCell + gGap) + 34;
  const legW = W - padX - legX;
  const legRows = shares.map((s, i) => {
    const y = gY + 18 + i * 38;
    const color = langPalette[s.name] ?? langPalette.Other ?? theme.accent;
    const barMaxW = legW;
    const barW = Math.max(4, Math.round((s.percent / 100) * barMaxW));
    return `
      <g>
        <rect x="${legX}" y="${y - 11}" width="12" height="12" rx="3" fill="${color}"/>
        <text x="${legX + 22}" y="${y}" font-size="13.5" font-weight="700" fill="${theme.text}">${escapeXml(s.name)}</text>
        <text x="${legX + legW}" y="${y}" text-anchor="end" font-size="13.5" font-weight="700" fill="${theme.muted}">${s.percent}%</text>
        <rect x="${legX}" y="${y + 8}" width="${barMaxW}" height="4" rx="2" fill="${theme.levels[0]}"/>
        <rect x="${legX}" y="${y + 8}" width="${barW}" height="4" rx="2" fill="${color}"/>
      </g>`;
  });

  cssParts.push(
    `@keyframes lgMeta{0%,70%,96%,100%{opacity:1;}76%,82%{opacity:0;}}` +
      `.lg-meta{animation:lgMeta 13s ease-in-out infinite;}`
  );
  const textUsed = `LANGUAGES${data.isSample ? 'Sample data' : ''}${shares.map((s) => `${s.name}${s.percent}%`).join('')}Each square = 1%`;
  const body = `
    ${renderCardHeaderBar(padX, 26, innerW, 'LANGUAGES', '', theme, Boolean(data.isSample))}
    <line x1="${padX}" y1="56" x2="${padX + innerW}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    <g class="lg-meta">${gridRects.join('')}</g>
    <g class="lg-meta">${legRows.join('')}</g>
    <text class="lg-meta" x="${gX}" y="340" font-size="11.5" fill="${theme.muted}">Each square = 1% of repo bytes</text>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Languages: ${shares.map((s) => `${s.name} ${s.percent}%`).join(', ')}${data.isSample ? ' (sample data)' : ''}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 5. STREAK CARD (1280 x 350 — full year graph + animated longest streak)
// ---------------------------------------------------------------------------
async function renderStreakCard(config, data, mode, fonts) {
  const theme = config.theme[mode];
  const W = 1280;
  const H = 350;
  const padX = 36;
  const innerW = W - padX * 2;
  const weeks = data.calendar?.weeks ?? [];
  const streak = computeStreaks(weeks);

  const gX = padX + 34;
  const gY = 104;
  const cell = 12;
  const gap = 3.2;
  const step = cell + gap;

  const cssParts = [];
  const weekBuckets = 18;
  for (let b = 0; b < weekBuckets; b++) {
    const clearStart = (72 + b * 0.25).toFixed(2);
    const clearEnd = (76 + b * 0.25).toFixed(2);
    const buildStart = (78 + b * 0.55).toFixed(2);
    const buildEnd = (81.5 + b * 0.55).toFixed(2);
    cssParts.push(
      `@keyframes wk${b}{0%,${clearStart}%,${buildEnd}%,100%{opacity:1;transform:scale(1);}${clearEnd}%,${buildStart}%{opacity:0;transform:scale(0.45);}}` +
        `.wk-${b}{transform-box:fill-box;transform-origin:center;animation:wk${b} 14s ease-in-out infinite;}`
    );
  }

  // Highlight ring for longest streak lights up one day at a time (0-68% steady highlight, replays after grid builds)
  const streakDaysCount = Math.max(1, streak.longestOrdered.length);
  const streakIndexByDate = new Map(streak.longestOrdered.map((d, i) => [d, i]));
  const streakBuckets = Math.min(24, streakDaysCount);
  for (let b = 0; b < streakBuckets; b++) {
    const litStart = (89 + (b / streakBuckets) * 8.5).toFixed(2);
    const litEnd = (90.2 + (b / streakBuckets) * 8.5).toFixed(2);
    cssParts.push(
      `@keyframes srk${b}{0%,72%,${litEnd}%,100%{stroke-opacity:1;stroke-width:1.8;}75%,${litStart}%{stroke-opacity:0;stroke-width:0;}}` +
        `.sr-${b}{animation:srk${b} 14s ease-out infinite;}`
    );
  }

  const dayRects = [];
  const monthLabels = [];
  let lastMonth = '';

  weeks.forEach((week, wi) => {
    const firstDay = week[0];
    if (firstDay) {
      const m = fmtMonth(firstDay.date);
      if (m !== lastMonth && wi < weeks.length - 1) {
        lastMonth = m;
        monthLabels.push(
          `<text x="${(gX + wi * step).toFixed(1)}" y="${gY - 12}" font-size="10.5" fill="${theme.muted}">${m}</text>`
        );
      }
    }
    const wb = Math.min(weekBuckets - 1, Math.floor((wi / Math.max(1, weeks.length)) * weekBuckets));
    week.forEach((day, di) => {
      const x = (gX + wi * step).toFixed(1);
      const y = (gY + di * step).toFixed(1);
      const fill = theme.levels[Math.max(0, Math.min(4, day.level ?? 0))];
      const sIdx = streakIndexByDate.get(day.date);
      if (sIdx !== undefined) {
        const sb = Math.min(streakBuckets - 1, Math.floor((sIdx / streakDaysCount) * streakBuckets));
        dayRects.push(
          `<rect class="wk-${wb} sr-${sb}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}" stroke="${theme.streakStroke}" stroke-width="1.8"/>`
        );
      } else {
        dayRects.push(
          `<rect class="wk-${wb}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.5" fill="${fill}"/>`
        );
      }
    });
  });

  // Weekday labels
  const dayLabels = [
    { row: 1, text: 'Mon' },
    { row: 3, text: 'Wed' },
    { row: 5, text: 'Fri' },
  ]
    .map(
      (d) =>
        `<text x="${gX - 8}" y="${(gY + d.row * step + 10).toFixed(1)}" text-anchor="end" font-size="10" fill="${theme.muted}">${d.text}</text>`
    )
    .join('');

  // Legend row under graph
  const graphBottom = gY + 7 * step;
  const legendY = graphBottom + 36;
  const legendSwatches = theme.levels
    .map(
      (c, i) =>
        `<rect x="${gX + 42 + i * 16}" y="${legendY - 10}" width="11" height="11" rx="2" fill="${c}"/>`
    )
    .join('');

  const longestRange =
    streak.longest.length > 0
      ? `${fmtShortDate(streak.longest.start)} – ${fmtShortDate(streak.longest.end)}`
      : 'No streak yet';
  const currentRange =
    streak.current.length > 0
      ? `${fmtShortDate(streak.current.start)} – ${fmtShortDate(streak.current.end)}`
      : 'Inactive today';
  const yearRange =
    streak.firstDate && streak.lastDate
      ? `${fmtMonthYear(streak.firstDate)} – ${fmtMonthYear(streak.lastDate)}`
      : '';

  // Right stats panel
  const statX = 918;
  const statW = W - padX - statX;
  const statTiles = [
    {
      label: 'TOTAL CONTRIBUTIONS',
      value: fmt(data.calendar?.totalContributions ?? streak.total),
      sub: yearRange,
      highlight: false,
    },
    {
      label: 'CURRENT STREAK',
      value: `${fmt(streak.current.length)}d`,
      sub: currentRange,
      highlight: false,
    },
    {
      label: 'LONGEST STREAK',
      value: `${fmt(streak.longest.length)}d`,
      sub: longestRange,
      highlight: true,
    },
  ];

  const tileH = 74;
  const tileGap = 14;
  const tileStartY = 74;
  const tilesSvg = statTiles
    .map((t, i) => {
      const ty = tileStartY + i * (tileH + tileGap);
      const border = t.highlight ? theme.accent : theme.border;
      const valColor = t.highlight ? theme.accent : theme.text;
      return `
        <g>
          <rect x="${statX}" y="${ty}" width="${statW}" height="${tileH}" rx="12" fill="${theme.surface}" stroke="${border}" stroke-width="${t.highlight ? '1.5' : '1'}"/>
          <text x="${statX + 18}" y="${ty + 25}" font-size="10.5" font-weight="700" fill="${theme.muted}" letter-spacing="0.08em">${t.label}</text>
          <text x="${statX + 18}" y="${ty + 54}" font-size="24" font-weight="700" fill="${valColor}">${escapeXml(t.value)}</text>
          <text x="${statX + statW - 18}" y="${ty + 51}" text-anchor="end" font-size="11.5" fill="${theme.muted}">${escapeXml(t.sub)}</text>
        </g>`;
    })
    .join('');

  cssParts.push(
    `@keyframes skMeta{0%,70%,92%,100%{opacity:1;}75%,81%{opacity:0;}}` +
      `.sk-meta{animation:skMeta 14s ease-in-out infinite;}`
  );
  const textUsed = `STREAK${data.isSample ? 'Sample data' : ''}MonWedFriJanFebMarAprMayJunJulAugSepOctNovDecLessMoreLongest streak highlighted${statTiles.map((t) => t.label + t.value + t.sub).join('')}`;
  const body = `
    ${renderCardHeaderBar(padX, 26, innerW, 'STREAK', '', theme, Boolean(data.isSample))}
    <line x1="${padX}" y1="56" x2="${padX + innerW}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    <g class="sk-meta">
      <line x1="892" y1="74" x2="892" y2="322" stroke="${theme.border}" stroke-width="1"/>
      ${monthLabels.join('')}
      ${dayLabels}
      <g>${dayRects.join('')}</g>

      <g>
        <text x="${gX}" y="${legendY}" font-size="11" fill="${theme.muted}">Less</text>
        ${legendSwatches}
        <text x="${gX + 42 + 5 * 16 + 4}" y="${legendY}" font-size="11" fill="${theme.muted}">More</text>
        <rect x="${gX + 210}" y="${legendY - 10}" width="11" height="11" rx="2" fill="${theme.levels[3]}" stroke="${theme.streakStroke}" stroke-width="1.8"/>
        <text x="${gX + 228}" y="${legendY}" font-size="11" fill="${theme.muted}">Longest streak: ${escapeXml(longestRange)}</text>
      </g>

      ${tilesSvg}
    </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Contribution Streak: ${data.calendar?.totalContributions ?? streak.total} total, ${streak.longest.length}d longest${data.isSample ? ' (sample data)' : ''}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 6. PROJECTS HEADING CARD (1280 x 82)
// ---------------------------------------------------------------------------
async function renderProjectsHeaderCard(config, mode, fonts) {
  const theme = config.theme[mode];
  const W = 1280;
  const H = 82;
  const padX = 36;
  const count = (config.projects ?? []).length;
  const rightLabel = `${count} ${count === 1 ? 'repo' : 'repos'}`;
  const cssParts = [
    `@keyframes phPulse{0%,72%,92%,100%{opacity:1;transform:scale(1);}80%{opacity:0.25;transform:scale(0.6);}}`,
    `.ph-dot{transform-box:fill-box;transform-origin:center;animation:phPulse 10s ease-in-out infinite;}`,
  ];
  const textUsed = `PROJECTS${rightLabel}`;
  const body = `
    <g>
      <rect class="ph-dot" x="${padX}" y="36" width="9" height="9" rx="2.5" fill="${theme.accent}"/>
      <text x="${padX + 18}" y="45" font-size="13" font-weight="700" fill="${theme.text}" letter-spacing="0.08em">PROJECTS</text>
      ${renderPillBadge(W - padX, 29, rightLabel, theme, { dot: false, alignRight: true })}
    </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `Projects (${count})`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 7. PROJECT CARD (630 x 216 — half width, clickable link wrapper in README)
// ---------------------------------------------------------------------------
async function renderProjectCard(config, project, index, mode, fonts) {
  const theme = config.theme[mode];
  const langPalette = config.languageColors[mode];
  const W = 630;
  const H = 216;
  const padX = 30;
  const accent = theme.accent;
  const duration = (11 + (index % 3) * 0.7).toFixed(1);

  const cssParts = [];
  const stripRects = [];
  for (let i = 0; i < 6; i++) {
    const cs = (72 + i * 1.2).toFixed(2);
    const ce = (76 + i * 1.2).toFixed(2);
    const bs = (80 + i * 1.8).toFixed(2);
    const be = (85 + i * 1.8).toFixed(2);
    cssParts.push(
      `@keyframes pr${i}{0%,${cs}%,${be}%,100%{opacity:1;transform:scale(1);}${ce}%,${bs}%{opacity:0;transform:scale(0.45);}}` +
        `.pr-${i}{transform-box:fill-box;transform-origin:center;animation:pr${i} ${duration}s ease-in-out infinite;}`
    );
    const lvl = Math.min(4, 1 + Math.floor((i / 5) * 4));
    stripRects.push(
      `<rect class="pr-${i}" x="14" y="${H - 36 - i * 28}" width="8" height="20" rx="2.5" fill="${theme.levels[lvl]}"/>`
    );
  }

  const descLines = wrapText(project.description || 'Repository on GitHub.', 52, 2);
  const langName = project.language || 'Other';
  const langColor = langPalette[langName] ?? langPalette.Other ?? accent;

  // Tags (bottom-right aligned or flowing next to language)
  const tags = (project.tags ?? []).slice(0, 3);
  let tagX = W - padX;
  const tagNodes = [];
  for (let i = tags.length - 1; i >= 0; i--) {
    const label = tags[i];
    const tw = Math.max(46, Math.round(label.length * 7.2 + 18));
    tagX -= tw;
    tagNodes.push(
      `<rect x="${tagX}" y="159" width="${tw}" height="24" rx="6" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>` +
        `<text x="${tagX + tw / 2}" y="175" text-anchor="middle" font-size="10.5" font-weight="700" fill="${theme.accent}">${escapeXml(label)}</text>`
    );
    tagX -= 8;
  }

  cssParts.push(
    `@keyframes prMeta{0%,70%,92%,100%{opacity:1;}75%,81%{opacity:0;}}` +
      `.pr-meta{animation:prMeta ${duration}s ease-in-out infinite;}`
  );
  const textUsed = `${project.name}${descLines.join('')}${langName}${tags.join('')}↗`;
  const body = `
    <g>${stripRects.join('')}</g>
    <g class="pr-meta">
      <g transform="translate(${padX + 8}, 30) scale(0.9)">
        ${getIconSvgInner('repo', accent)}
      </g>
      <text x="${padX + 38}" y="47" font-size="19" font-weight="700" fill="${theme.text}">${escapeXml(truncateText(project.name, 30))}</text>

      <rect x="${W - padX - 28}" y="28" width="28" height="28" rx="7" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${W - padX - 14}" y="47" text-anchor="middle" font-size="14" font-weight="700" fill="${theme.accent}">↗</text>

      ${descLines
        .map(
          (line, li) =>
            `<text x="${padX + 8}" y="${92 + li * 24}" font-size="14" fill="${theme.muted}">${escapeXml(line)}</text>`
        )
        .join('')}

      <line x1="${padX + 8}" y1="146" x2="${W - padX}" y2="146" stroke="${theme.border}" stroke-width="1"/>

      <rect x="${padX + 8}" y="166" width="11" height="11" rx="3" fill="${langColor}"/>
      <text x="${padX + 27}" y="176" font-size="13" font-weight="700" fill="${theme.text}">${escapeXml(langName)}</text>

      <g>${tagNodes.join('')}</g>
    </g>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name}: ${project.description || ''}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// 8. LINK CARD (312 x 96 — rendered at 23% in README)
// ---------------------------------------------------------------------------
async function renderLinkCard(config, link, index, mode, fonts) {
  const theme = config.theme[mode];
  const W = 312;
  const H = 96;
  const iconColor = mode === 'dark' ? theme.levels[4] : theme.levels[3];
  const duration = (10 + (index % 3) * 0.6).toFixed(1);

  const cssParts = [];
  const dots = [];
  for (let i = 0; i < 4; i++) {
    const cs = (72 + i * 2).toFixed(2);
    const ce = (76 + i * 2).toFixed(2);
    const bs = (81 + i * 2.5).toFixed(2);
    const be = (86 + i * 2.5).toFixed(2);
    cssParts.push(
      `@keyframes lk${i}{0%,${cs}%,${be}%,100%{opacity:1;transform:scale(1);}${ce}%,${bs}%{opacity:0.2;transform:scale(0.5);}}` +
        `.lk-${i}{transform-box:fill-box;transform-origin:center;animation:lk${i} ${duration}s ease-in-out infinite;}`
    );
    dots.push(
      `<rect class="lk-${i}" x="${W - 22 - i * 11}" y="16" width="7" height="7" rx="1.8" fill="${theme.levels[4 - i]}"/>`
    );
  }

  const rawHandle = String(link.handle || '');
  const handleFontSize = rawHandle.length > 24 ? 10.2 : 11.5;
  const handle = truncateText(rawHandle, rawHandle.length > 24 ? 32 : 24);
  const textUsed = `${link.label}${handle}`;
  const body = `
    <g>${dots.join('')}</g>
    <rect x="18" y="22" width="52" height="52" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <svg x="31" y="35" width="26" height="26" viewBox="0 0 24 24">
      ${getIconSvgInner(link.icon || link.label, iconColor)}
    </svg>
    <text x="82" y="45" font-size="16.5" font-weight="700" fill="${theme.text}">${escapeXml(link.label)}</text>
    <text x="82" y="65" font-size="${handleFontSize}" fill="${theme.muted}">${escapeXml(handle)}</text>`;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label}: ${link.handle}`,
    textUsed,
    css: cssParts.join(''),
    body,
    theme,
    regularBuf: fonts.regular,
    boldBuf: fonts.bold,
  });
}

// ---------------------------------------------------------------------------
// README.md generator
// ---------------------------------------------------------------------------
function pictureTag(name, alt, width) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />`,
    `  <img alt="${escapeXml(alt)}" src="profile/cards/${name}-light.svg" width="${width}" />`,
    `</picture>`,
  ].join('\n');
}

function buildReadme(config, projectSlugs, linkSlugs) {
  const lines = [];
  lines.push(`<p align="center">`);
  lines.push(pictureTag('header', `${config.name} — ${config.role} (${config.location})`, '100%'));
  lines.push(`</p>`);
  lines.push('');

  lines.push(`<p align="center">`);
  lines.push(pictureTag('stack', `Tech stack: ${(config.stack ?? []).map((s) => s.name).join(', ')}`, '100%'));
  lines.push(`</p>`);
  lines.push('');

  lines.push(`<p align="center">`);
  lines.push(pictureTag('stats', `GitHub stats for @${config.username}`, '49%'));
  lines.push(pictureTag('languages', `Language breakdown for @${config.username}`, '49%'));
  lines.push(`</p>`);
  lines.push('');

  lines.push(`<p align="center">`);
  lines.push(pictureTag('streak', `Contribution graph and streak for @${config.username}`, '100%'));
  lines.push(`</p>`);
  lines.push('');

  lines.push(`<p align="center">`);
  lines.push(pictureTag('projects-header', `Projects by @${config.username}`, '100%'));
  lines.push(`</p>`);
  lines.push('');

  // Projects in pairs at 49%
  for (let i = 0; i < projectSlugs.length; i += 2) {
    const pair = projectSlugs.slice(i, i + 2);
    lines.push(`<p align="center">`);
    for (const p of pair) {
      lines.push(`<a href="${escapeXml(p.url)}">`);
      lines.push(pictureTag(`project-${p.slug}`, `${p.name} — ${p.description || 'GitHub repository'}`, '49%'));
      lines.push(`</a>`);
    }
    lines.push(`</p>`);
    lines.push('');
  }

  // Link buttons at 23%
  if (linkSlugs.length) {
    lines.push(`<p align="center">`);
    for (const l of linkSlugs) {
      lines.push(`<a href="${escapeXml(l.url)}">`);
      lines.push(pictureTag(`link-${l.slug}`, `${l.label}: ${l.handle}`, '23%'));
      lines.push(`</a>`);
    }
    lines.push(`</p>`);
    lines.push('');
  }

  return `${lines.join('\n').trim()}\n`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    data = { ...JSON.parse(raw), isSample: false };
    console.log('Using fetched GitHub data from profile/data/github.json.');
  } catch {
    data = buildSampleData();
    console.log('No profile/data/github.json found; using sample data with "Sample data" labels.');
  }

  const [regular, bold] = await Promise.all([
    fs.readFile(FONT_REGULAR_PATH),
    fs.readFile(FONT_BOLD_PATH),
  ]);
  const fonts = { regular, bold };

  const avatarGrid = await buildAvatarGrid(config.avatar);

  // Merge live repo metadata when present (never overwriting non-empty config copy with null)
  const repoMap = new Map((data.repos ?? []).map((r) => [r.name.toLowerCase(), r]));
  const projects = (config.projects ?? []).map((p) => {
    const live = repoMap.get(String(p.name).toLowerCase());
    return {
      ...p,
      description: live?.description || p.description || '',
      language: live?.language || p.language || 'Other',
      tags: p.tags?.length ? p.tags : live?.topics?.slice(0, 3) ?? [],
      url: live?.url || p.url || `https://github.com/${config.username}/${p.name}`,
      slug: slugify(p.name),
    };
  });

  const links = (config.links ?? []).map((l) => ({
    ...l,
    slug: slugify(l.label),
  }));

  await fs.rm(CARDS_DIR, { recursive: true, force: true });
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  const writeCard = async (name, svg) => {
    const outPath = path.join(CARDS_DIR, `${name}.svg`);
    await fs.writeFile(outPath, svg, 'utf8');
    written.push({ name: `${name}.svg`, bytes: Buffer.byteLength(svg) });
  };

  for (const mode of MODES) {
    await writeCard(`header-${mode}`, await renderHeaderCard(config, avatarGrid, mode, fonts));
    await writeCard(`stack-${mode}`, await renderStackCard(config, mode, fonts));
    await writeCard(`stats-${mode}`, await renderStatsCard(config, data, mode, fonts));
    await writeCard(`languages-${mode}`, await renderLanguagesCard(config, data, mode, fonts));
    await writeCard(`streak-${mode}`, await renderStreakCard(config, data, mode, fonts));
    await writeCard(`projects-header-${mode}`, await renderProjectsHeaderCard(config, mode, fonts));

    for (let i = 0; i < projects.length; i++) {
      await writeCard(
        `project-${projects[i].slug}-${mode}`,
        await renderProjectCard(config, projects[i], i, mode, fonts)
      );
    }

    for (let i = 0; i < links.length; i++) {
      await writeCard(
        `link-${links[i].slug}-${mode}`,
        await renderLinkCard(config, links[i], i, mode, fonts)
      );
    }
  }

  const readme = buildReadme(config, projects, links);
  await fs.writeFile(README_PATH, readme, 'utf8');

  const totalKb = (written.reduce((s, f) => s + f.bytes, 0) / 1024).toFixed(1);
  console.log(`Rendered ${written.length} SVG cards (${totalKb} KB total) and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
