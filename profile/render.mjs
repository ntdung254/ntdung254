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
const FONT_DIR = path.join(ROOT_DIR, 'node_modules', '@fontsource', 'jetbrains-mono', 'files');

const FULL_W = 1280;
const HALF_W = 630;
const LINK_W = 294;
const CARD_RX = 16;

// 5x7 bitmap font for dynamic header pixel name rendering
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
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
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

// Simple line icon fallbacks when simple-icons doesn't ship a brand mark (e.g. LinkedIn)
const LINE_ICONS = {
  linkedin:
    '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="CURRENT" stroke-width="1.9"/><line x1="8" y1="10.5" x2="8" y2="16.5" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round"/><circle cx="8" cy="7.5" r="1.1" fill="CURRENT"/><path d="M12 16.5v-6m0 2.5a2.5 2.5 0 0 1 5 0v3.5" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  email:
    '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  mail:
    '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="m3.5 6.5 8.5 6.5 8.5-6.5" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  globe:
    '<circle cx="12" cy="12" r="9" fill="none" stroke="CURRENT" stroke-width="1.9"/><ellipse cx="12" cy="12" rx="4" ry="9" fill="none" stroke="CURRENT" stroke-width="1.7"/><line x1="3.5" y1="12" x2="20.5" y2="12" stroke="CURRENT" stroke-width="1.7"/>',
  terminal:
    '<rect x="3" y="4" width="18" height="16" rx="2.5" fill="none" stroke="CURRENT" stroke-width="1.9"/><path d="m7.5 9.5 3.5 3-3.5 3M12.5 15.5h4" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  code:
    '<path d="m8.5 8-4.5 4 4.5 4M15.5 8l4.5 4-4.5 4M13.5 5.5l-3 13" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  shield:
    '<path d="M12 3 5 6v5.5c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linejoin="round"/><path d="m9.2 12.2 2 2 3.8-4" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
  repo:
    '<path d="M6 4.5A2.5 2.5 0 0 1 8.5 2H19v16H8.5A2.5 2.5 0 0 0 6 20.5V4.5Z" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linejoin="round"/><path d="M6 18.5A2.5 2.5 0 0 1 8.5 16H19" fill="none" stroke="CURRENT" stroke-width="1.9"/>',
  pin:
    '<path d="M12 21s-6.5-5.6-6.5-10.8a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="10.2" r="2.2" fill="none" stroke="CURRENT" stroke-width="1.9"/>',
  link:
    '<path d="M10.5 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.5 1.5M13.5 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.5-1.5" fill="none" stroke="CURRENT" stroke-width="1.9" stroke-linecap="round"/>',
};

const ICON_ALIASES = {
  golang: 'go',
  go: 'go',
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  postgres: 'postgresql',
  postgresql: 'postgresql',
  burp: 'burpsuite',
  burpsuite: 'burpsuite',
  'burp suite': 'burpsuite',
  'c++': 'cplusplus',
  cpp: 'cplusplus',
  'c#': 'sharp',
  csharp: 'sharp',
  node: 'nodedotjs',
  nodejs: 'nodedotjs',
  'node.js': 'nodedotjs',
  nextjs: 'nextdotjs',
  'next.js': 'nextdotjs',
  tailwind: 'tailwindcss',
  k8s: 'kubernetes',
  email: 'gmail',
  mail: 'gmail',
};

function resolveIcon(name, color) {
  const raw = String(name ?? '').trim().toLowerCase();
  const aliased = ICON_ALIASES[raw] ?? raw;
  const compact = aliased.replace(/[^a-z0-9]/g, '');

  // Prefer line icon if explicitly 'email' or 'mail' and simple-icons shouldn't override, or gmail -> siGmail
  if (compact && compact !== 'email' && compact !== 'mail') {
    const key = `si${compact[0].toUpperCase()}${compact.slice(1)}`;
    const si = simpleIcons[key];
    if (si?.path) {
      // Slightly thicken outline-style marks like PostgreSQL so visual weight matches solid marks
      if (compact === 'postgresql') {
        return `<path d="${si.path}" fill="${color}" stroke="${color}" stroke-width="0.45" stroke-linejoin="round"/>`;
      }
      return `<path d="${si.path}" fill="${color}"/>`;
    }
  }

  const lineKey = LINE_ICONS[raw] ? raw : LINE_ICONS[compact] ? compact : 'code';
  return LINE_ICONS[lineKey].replaceAll('CURRENT', color);
}

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function escapeHtmlAttr(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function slugify(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

function f(n) {
  return Number(n.toFixed(2));
}

function formatNumber(n) {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (candidate.length <= maxChars) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word.length > maxChars ? `${word.slice(0, maxChars - 1)}…` : word;
      if (lines.length === maxLines) {
        const last = lines[maxLines - 1];
        lines[maxLines - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
        return lines;
      }
    }
  }
  if (line) {
    if (lines.length < maxLines) {
      lines.push(line);
    } else {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
    }
  }
  return lines;
}

function seededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatShortDateYear(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function formatMonthYear(iso) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
}

function formatDateSpan(start, end, length) {
  if (!length || !start || !end) return 'No active streak';
  const s = new Date(`${start}T00:00:00Z`);
  const e = new Date(`${end}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return `${start} – ${end}`;
  if (start === end) return formatShortDateYear(start);
  if (s.getUTCFullYear() === e.getUTCFullYear()) {
    return `${formatShortDate(start)} – ${formatShortDate(end)}, ${e.getUTCFullYear()}`;
  }
  return `${formatShortDateYear(start)} – ${formatShortDateYear(end)}`;
}

// Font loader & per-card subsetter
let font400Buf = null;
let font700Buf = null;
const subsetCache = new Map();

async function ensureFonts() {
  if (!font400Buf) {
    font400Buf = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-400-normal.woff2'));
  }
  if (!font700Buf) {
    font700Buf = await fs.readFile(path.join(FONT_DIR, 'jetbrains-mono-latin-700-normal.woff2'));
  }
}

async function buildFontFaceCss(regularChars, boldChars) {
  await ensureFonts();
  const blocks = [];
  const specs = [
    { weight: 400, buf: font400Buf, chars: regularChars },
    { weight: 700, buf: font700Buf, chars: boldChars },
  ];
  for (const { weight, buf, chars } of specs) {
    const unique = [...new Set([...chars, ' '])].sort().join('');
    if (!unique.trim()) continue;
    const key = `${weight}:${unique}`;
    let b64 = subsetCache.get(key);
    if (!b64) {
      const sub = await subsetFont(buf, unique, { targetFormat: 'woff2' });
      b64 = Buffer.from(sub).toString('base64');
      subsetCache.set(key, b64);
    }
    blocks.push(
      `@font-face{font-family:'JBMono';font-style:normal;font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2');}`,
    );
  }
  return blocks.join('');
}

function createCharTracker() {
  const reg = [];
  const bold = [];
  return {
    reg(text) {
      const s = String(text ?? '');
      reg.push(s);
      return s;
    },
    bold(text) {
      const s = String(text ?? '');
      bold.push(s);
      return s;
    },
    get regularChars() {
      return reg.join('');
    },
    get boldChars() {
      return bold.join('');
    },
  };
}

function langColor(name, themeName, config, fallbackColor = null) {
  const map = config.languageColors?.[themeName] ?? {};
  return map[name] ?? fallbackColor ?? map.Other ?? (themeName === 'dark' ? '#94A3B8' : '#64748B');
}

// Allocate exact 100 squares across top languages using largest-remainder method
function allocate100Squares(languages) {
  const sorted = [...languages].filter((l) => l.size > 0).sort((a, b) => b.size - a.size);
  if (!sorted.length) return [];
  const maxItems = 6;
  const top = sorted.slice(0, maxItems);
  const rest = sorted.slice(maxItems);
  const restSize = rest.reduce((s, l) => s + l.size, 0);
  const items = restSize > 0
    ? [...top, { name: 'Other', size: restSize, color: null }]
    : top;

  const total = items.reduce((s, l) => s + l.size, 0);
  const raw = items.map((item, idx) => {
    const exact = (item.size / total) * 100;
    const base = Math.floor(exact);
    return { ...item, idx, exact, squares: base, rem: exact - base };
  });

  let remaining = 100 - raw.reduce((s, x) => s + x.squares, 0);
  const byRem = [...raw].sort((a, b) => b.rem - a.rem || b.size - a.size);
  for (let i = 0; i < byRem.length && remaining > 0; i += 1) {
    byRem[i].squares += 1;
    remaining -= 1;
  }

  return raw
    .filter((x) => x.squares > 0)
    .map((x) => ({
      name: x.name,
      color: x.color,
      squares: x.squares,
      percent: Number(((x.size / total) * 100).toFixed(1)),
    }));
}

// Deterministic sample data used ONLY when profile/data/github.json is absent
function buildSampleData() {
  const rng = seededRng(20261221);
  const endDate = new Date('2026-12-20T00:00:00Z');
  const startDate = new Date(endDate);
  startDate.setUTCDate(endDate.getUTCDate() - (53 * 7 - 1));
  // Align startDate back to Sunday so weeks align like GitHub
  startDate.setUTCDate(startDate.getUTCDate() - startDate.getUTCDay());

  const flatDays = [];
  const totalDays = Math.floor((endDate - startDate) / 86400000) + 1;
  const longestStartIdx = totalDays - 115;
  const longestEndIdx = longestStartIdx + 13; // 14-day sample longest streak
  const currentStartIdx = totalDays - 4; // 4-day sample current streak

  let total = 0;
  for (let i = 0; i < totalDays; i += 1) {
    const d = new Date(startDate);
    d.setUTCDate(startDate.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    const weekday = d.getUTCDay();
    let count = 0;
    if (i >= longestStartIdx && i <= longestEndIdx) {
      count = 3 + Math.floor(rng() * 7);
    } else if (i >= currentStartIdx) {
      count = 2 + Math.floor(rng() * 5);
    } else {
      const r = rng();
      if (r > 0.62) count = 1 + Math.floor(rng() * 2);
      if (r > 0.80) count = 3 + Math.floor(rng() * 4);
      if (r > 0.93) count = 7 + Math.floor(rng() * 5);
    }
    const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 4 ? 2 : count <= 7 ? 3 : 4;
    total += count;
    flatDays.push({ date: iso, weekday, count, level });
  }

  const weeks = [];
  for (let i = 0; i < flatDays.length; i += 7) {
    weeks.push({ days: flatDays.slice(i, i + 7) });
  }

  // Recompute true longest/current streaks on the generated sample days
  let bestLen = 0, bestStart = null, bestEnd = null, runLen = 0, runStart = null;
  for (const day of flatDays) {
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
      runStart = null;
    }
  }
  let idx = flatDays.length - 1;
  let curLen = 0, curStart = null, curEnd = null;
  while (idx >= 0 && flatDays[idx].count > 0) {
    if (curLen === 0) curEnd = flatDays[idx].date;
    curStart = flatDays[idx].date;
    curLen += 1;
    idx -= 1;
  }

  return {
    isSample: true,
    fetchedAt: null,
    stats: {
      commits: 184,
      pullRequests: 9,
      issues: 6,
      stars: 14,
      repos: 4,
      followers: 3,
      forks: 2,
    },
    contributions: {
      total,
      rangeStart: flatDays[0].date,
      rangeEnd: flatDays[flatDays.length - 1].date,
      longestStreak: { length: bestLen, start: bestStart, end: bestEnd },
      currentStreak: { length: curLen, start: curStart, end: curEnd },
      weeks,
    },
    languages: [
      { name: 'Python', size: 42000, color: null, percent: 42 },
      { name: 'C++', size: 24000, color: null, percent: 24 },
      { name: 'JavaScript', size: 17000, color: null, percent: 17 },
      { name: 'Go', size: 9000, color: null, percent: 9 },
      { name: 'Rust', size: 5000, color: null, percent: 5 },
      { name: 'Shell', size: 3000, color: null, percent: 3 },
    ],
  };
}

async function loadGithubData() {
  try {
    const raw = await fs.readFile(DATA_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return { ...parsed, isSample: false };
  } catch {
    return buildSampleData();
  }
}

// Quantize avatar photo to 40x40 rounded-square grid in 7 accent shades + empty bg (0)
async function buildAvatarGrid(avatarConfig) {
  const size = avatarConfig?.grid ?? 40;
  const imgPath = path.resolve(ROOT_DIR, avatarConfig?.path ?? 'profile/avatar.jpg');
  const meta = await sharp(imgPath).metadata();

  let pipeline = sharp(imgPath);
  if (avatarConfig?.crop) {
    const { left, top, width, height } = avatarConfig.crop;
    const safeLeft = Math.max(0, Math.min(left, (meta.width ?? width) - 1));
    const safeTop = Math.max(0, Math.min(top, (meta.height ?? height) - 1));
    const safeW = Math.max(1, Math.min(width, (meta.width ?? width) - safeLeft));
    const safeH = Math.max(1, Math.min(height, (meta.height ?? height) - safeTop));
    pipeline = pipeline.extract({ left: safeLeft, top: safeTop, width: safeW, height: safeH });
  } else {
    const side = Math.min(meta.width ?? 400, meta.height ?? 400);
    const left = Math.floor(((meta.width ?? side) - side) / 2);
    const top = Math.floor(((meta.height ?? side) - side) / 4);
    pipeline = pipeline.extract({ left: Math.max(0, left), top: Math.max(0, top), width: side, height: side });
  }

  const { data } = await pipeline
    .sharpen({ sigma: 0.9, m1: 0.9, m2: 1.6 })
    .resize(size, size, { fit: 'cover', kernel: 'lanczos3' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const px = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 3;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const l = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const w = (r - b) / 255;
      px.push({ x, y, r, g, b, l, w, isBg: false });
    }
  }

  // Median corner RGB for general "auto" background separation
  const cornerCoords = [
    [0, 0], [1, 0], [0, 1],
    [size - 1, 0], [size - 2, 0], [size - 1, 1],
    [0, size - 1], [1, size - 1], [0, size - 2],
    [size - 1, size - 1], [size - 2, size - 1], [size - 1, size - 2],
  ];
  const cornerRgb = cornerCoords.map(([cx, cy]) => px[cy * size + cx]);
  const med = (arr) => [...arr].sort((a, b) => a - b)[Math.floor(arr.length / 2)];
  const bgR = med(cornerRgb.map((c) => c.r));
  const bgG = med(cornerRgb.map((c) => c.g));
  const bgB = med(cornerRgb.map((c) => c.b));
  const bgMode = avatarConfig?.bgMode ?? 'auto';

  const isBgCandidate = (p) => {
    if (bgMode === 'dark-cool') {
      return (p.w < 0.09 && p.l < 0.34) || (p.l < 0.16 && p.w < 0.18);
    }
    if (bgMode === 'light') {
      return p.l > 0.88 && Math.abs(p.w) < 0.08;
    }
    if (bgMode === 'dark') {
      return p.l < 0.18;
    }
    const dist = Math.hypot(p.r - bgR, p.g - bgG, p.b - bgB) / 441.67;
    return dist < 0.16;
  };

  // Flood-fill background strictly from border pixels so dark eyes/pupils stay intact
  const queue = [];
  const visited = new Uint8Array(size * size);
  const tryPush = (x, y) => {
    if (x < 0 || x >= size || y < 0 || y >= size) return;
    const idx = y * size + x;
    if (visited[idx] || !isBgCandidate(px[idx])) return;
    visited[idx] = 1;
    px[idx].isBg = true;
    queue.push(idx);
  };
  for (let x = 0; x < size; x += 1) {
    tryPush(x, 0);
    tryPush(x, size - 1);
  }
  for (let y = 0; y < size; y += 1) {
    tryPush(0, y);
    tryPush(size - 1, y);
  }
  while (queue.length) {
    const idx = queue.shift();
    const x = idx % size;
    const y = (idx / size) | 0;
    tryPush(x - 1, y);
    tryPush(x + 1, y);
    tryPush(x, y - 1);
    tryPush(x, y + 1);
  }

  // Keep only the largest connected foreground component to strip stray specks/LEDs
  const compId = new Int32Array(size * size).fill(-1);
  let bestComp = -1;
  let bestCount = 0;
  let nextComp = 0;
  for (let i = 0; i < size * size; i += 1) {
    if (px[i].isBg || compId[i] !== -1) continue;
    const stack = [i];
    compId[i] = nextComp;
    let count = 0;
    while (stack.length) {
      const cur = stack.pop();
      count += 1;
      const cx = cur % size;
      const cy = (cur / size) | 0;
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
        const ni = ny * size + nx;
        if (!px[ni].isBg && compId[ni] === -1) {
          compId[ni] = nextComp;
          stack.push(ni);
        }
      }
    }
    if (count > bestCount) {
      bestCount = count;
      bestComp = nextComp;
    }
    nextComp += 1;
  }
  if (bestComp !== -1) {
    for (let i = 0; i < size * size; i += 1) {
      if (!px[i].isBg && compId[i] !== bestComp) {
        px[i].isBg = true;
      }
    }
  }

  const fgVals = px.filter((p) => !p.isBg).map((p) => p.l).sort((a, b) => a - b);
  const lo = fgVals[Math.floor(fgVals.length * 0.05)] ?? 0;
  const hi = fgVals[Math.floor(fgVals.length * 0.96)] ?? 1;

  // Returns shade 0 (background) or 1..7 (1 = darkest feature, 7 = brightest highlight)
  const cells = px.map((p) => {
    if (p.isBg) return { x: p.x, y: p.y, shade: 0 };
    const t = Math.max(0, Math.min(1, (p.l - lo) / (hi - lo || 1)));
    const q = Math.min(6, Math.floor(Math.pow(t, 0.98) * 7));
    return { x: p.x, y: p.y, shade: q + 1 };
  });

  return { size, cells };
}

function renderSampleBadge(x, y, theme, chars) {
  const label = chars.reg('Sample data');
  const w = 96;
  const h = 22;
  return (
    `<g transform="translate(${x}, ${y})">` +
    `<rect x="0" y="0" width="${w}" height="${h}" rx="6" fill="${theme.badgeBg}" stroke="${theme.badgeBorder}" stroke-width="1"/>` +
    `<rect x="8" y="8" width="6" height="6" rx="1.5" fill="${theme.accent}"/>` +
    `<text x="19" y="15" font-size="10.5" fill="${theme.muted}">${escapeXml(label)}</text>` +
    `</g>`
  );
}

function wrapSvg({ width, height, title, fontCss, styleCss, defs = '', body, bg, border }) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">` +
    `<title>${escapeXml(title)}</title>` +
    `<style>` +
    `${fontCss}` +
    `text{font-family:'JBMono','JetBrains Mono',ui-monospace,SFMono-Regular,Menlo,monospace;}` +
    `${styleCss}` +
    `@media (prefers-reduced-motion: reduce){*{animation:none !important;}}` +
    `</style>` +
    (defs ? `<defs>${defs}</defs>` : '') +
    `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${CARD_RX}" fill="${bg}" stroke="${border}" stroke-width="1.5"/>` +
    body +
    `</svg>\n`
  );
}

function buildPopCss(prefix, count, startPct, spreadPct, stepDurPct, holdEndPct, clearEndPct, loopSec, originScale = 0.25) {
  let css = '';
  for (let i = 0; i < count; i += 1) {
    const s = startPct + (count > 1 ? (i / (count - 1)) * spreadPct : 0);
    const mid = s + stepDurPct * 0.72;
    const e = s + stepDurPct;
    const cStart = holdEndPct + (count > 1 ? (i / (count - 1)) * ((clearEndPct - holdEndPct) * 0.4) : 0);
    const cEnd = Math.min(97, cStart + (clearEndPct - holdEndPct) * 0.65);
    const k = `${prefix}k${i}`;
    css +=
      `@keyframes ${k}{` +
      `0%,${f(s)}%{opacity:0;transform:scale(${originScale});}` +
      `${f(mid)}%{opacity:1;transform:scale(1.06);}` +
      `${f(e)}%,${f(cStart)}%{opacity:1;transform:scale(1);}` +
      `${f(cEnd)}%,100%{opacity:0;transform:scale(${originScale});}}` +
      `.${prefix}${i}{transform-box:fill-box;transform-origin:center;animation:${k} ${loopSec}s ease-in-out infinite;}`;
  }
  return css;
}

// ---------------------------------------------------------------------------
// 1. HEADER CARD (1280 x 420)
// ---------------------------------------------------------------------------
async function renderHeaderCard(config, themeName, avatarGrid) {
  const t = config.theme[themeName];
  const isLight = themeName === 'light';
  const chars = createCharTracker();
  const loopSec = 12;

  // Left: 40x40 rounded-square face portrait in 7 flipped shades + empty bg
  const avSize = avatarGrid.size; // 40
  const avCell = 8;
  const avSq = 7;
  const avBoxW = avSize * avCell - 1; // 319
  const avFrameX = 48;
  const avFrameY = 38;
  const avPad = 12;
  const avX = avFrameX + avPad;
  const avY = avFrameY + avPad;
  const avBuckets = 16;

  let avRects = '';
  for (const c of avatarGrid.cells) {
    // Flip shades between light and dark so portrait always reads as a face:
    // shade 0 = background; dark mode uses 1..7 (darkest -> brightest), light mode flips to 7..1
    const shadeIdx = c.shade === 0 ? 0 : isLight ? (8 - c.shade) : c.shade;
    const fill = t.avatarShades[shadeIdx];
    const diag = Math.floor(((c.x + c.y) / (2 * (avSize - 1))) * (avBuckets - 1));
    const cls = c.shade === 0 ? 'avBg' : `av${diag}`;
    avRects += `<rect class="${cls}" x="${avX + c.x * avCell}" y="${avY + c.y * avCell}" width="${avSq}" height="${avSq}" rx="1.8" fill="${fill}"/>`;
  }

  // Right: 5x7 pixel font name on a contribution-style square grid
  const rawName = String(config.name ?? 'NTD').toUpperCase();
  const glyphs = [...rawName].map((ch) => FONT_5X7[ch] ?? FONT_5X7[' ']);
  const letterGap = 2;
  const textCols = glyphs.length * 5 + Math.max(0, glyphs.length - 1) * letterGap;
  const gridCols = Math.max(25, textCols + 6);
  const gridRows = 9;
  const colOffset = Math.floor((gridCols - textCols) / 2);
  const rowOffset = 1;

  const isLetter = new Set();
  glyphs.forEach((glyph, gi) => {
    const gx = colOffset + gi * (5 + letterGap);
    glyph.forEach((rowStr, ry) => {
      for (let rx = 0; rx < 5; rx += 1) {
        if (rowStr[rx] === '1') {
          isLetter.add(`${gx + rx},${rowOffset + ry}`);
        }
      }
    });
  });

  // Fit pixel grid comfortably into right area (x=426..1232, width 806)
  const rightAreaX = 426;
  const rightAreaW = 806;
  const step = Math.min(25, Math.floor((rightAreaW - 24) / gridCols));
  const sqSize = Math.max(12, step - 5);
  const gridPixelW = gridCols * step - (step - sqSize);
  const gridPixelH = gridRows * step - (step - sqSize);
  const gridX = rightAreaX + Math.floor((rightAreaW - gridPixelW) / 2);
  const gridY = 66 + Math.floor((226 - gridPixelH) / 2);

  const rng = seededRng(42077);
  const letterColor = isLight ? t.levels[3] : t.levels[4];
  const letterSecondary = isLight ? t.levels[4] : t.levels[3];

  let gridRects = '';
  let clipRects = '';
  let nameCss = '';

  // Keyframe classes bucketed by (column, initial random level) for super compact CSS
  const usedKeys = new Set();
  for (let gx = 0; gx < gridCols; gx += 1) {
    for (let gy = 0; gy < gridRows; gy += 1) {
      const lit = isLetter.has(`${gx},${gy}`);
      const r = rng();
      const initLvl = lit
        ? (r < 0.35 ? 1 : r < 0.72 ? 2 : 3)
        : (r < 0.32 ? 0 : r < 0.62 ? 1 : r < 0.84 ? 2 : r < 0.95 ? 3 : 4);
      const px = gridX + gx * step;
      const py = gridY + gy * step;
      const colFrac = gridCols > 1 ? gx / (gridCols - 1) : 0;
      const key = `${lit ? 'L' : 'B'}_${gx}_${initLvl}`;
      const finalColor = lit
        ? (gy % 2 === 0 || gx % 3 === 0 ? letterColor : letterSecondary)
        : t.levels[0];

      if (!usedKeys.has(key)) {
        usedKeys.add(key);
        const startC = 9 + colFrac * 14;
        const lockC = startC + 4.5;
        const clearS = 86 + colFrac * 4;
        const clearE = clearS + 5;
        const initColor = t.levels[initLvl];
        if (lit) {
          nameCss +=
            `@keyframes nk${key}{` +
            `0%,7%{opacity:1;fill:${initColor};}` +
            `${f(startC)}%{fill:${t.levels[Math.min(4, initLvl + 1)]};}` +
            `${f(lockC)}%,${f(clearS)}%{opacity:1;fill:${finalColor};}` +
            `${f(clearE)}%{opacity:0.25;fill:${t.levels[0]};}` +
            `96%,100%{opacity:1;fill:${initColor};}}` +
            `.n${key}{animation:nk${key} ${loopSec}s ease-in-out infinite;}`;
        } else {
          nameCss +=
            `@keyframes nk${key}{` +
            `0%,7%{opacity:0.95;fill:${initColor};}` +
            `${f(lockC)}%,${f(clearS)}%{opacity:1;fill:${t.levels[0]};}` +
            `${f(clearE)}%{opacity:0.35;fill:${t.levels[0]};}` +
            `96%,100%{opacity:0.95;fill:${initColor};}}` +
            `.n${key}{animation:nk${key} ${loopSec}s ease-in-out infinite;}`;
        }
      }

      gridRects += `<rect class="n${key}" x="${px}" y="${py}" width="${sqSize}" height="${sqSize}" rx="4" fill="${finalColor}"/>`;
      if (lit) {
        clipRects += `<rect x="${px}" y="${py}" width="${sqSize}" height="${sqSize}" rx="4"/>`;
      }
    }
  }

  // Sweep light across name squares only via clipPath (parent group handles skew so keyframe transform doesn't override it)
  const sweepW = Math.round(gridPixelW * 0.28);
  const sweepLocalStartX = -sweepW - 90;
  const sweepDist = gridPixelW + sweepW + 220;

  const styleCss =
    // Avatar diagonal ripple pop-in
    buildPopCss('av', avBuckets, 2, 16, 4.5, 86, 95, loopSec, 0.35) +
    `@keyframes avBgFade{0%,2%{opacity:0.15;}16%,86%{opacity:1;}95%,100%{opacity:0.15;}}` +
    `.avBg{animation:avBgFade ${loopSec}s ease-in-out infinite;}` +
    nameCss +
    // Soft light sweep across lit pixel-font name squares
    `@keyframes nameSweep{0%,28%{opacity:0;transform:translateX(0px);}30%{opacity:1;}46%{opacity:1;transform:translateX(${sweepDist}px);}48%,100%{opacity:0;transform:translateX(${sweepDist}px);}}` +
    `.sweepBand{opacity:0;animation:nameSweep ${loopSec}s cubic-bezier(0.4,0,0.2,1) infinite;}` +
    // Role + location gentle settle
    `@keyframes hdrText{0%,12%{opacity:0;transform:translateY(6px);}22%,86%{opacity:1;transform:translateY(0);}94%,100%{opacity:0;transform:translateY(6px);}}` +
    `.hdrText{animation:hdrText ${loopSec}s ease-out infinite;}` +
    `@keyframes chromeFade{0%,6%{opacity:0;}16%,86%{opacity:1;}95%,100%{opacity:0;}}` +
    `.chromeFade{animation:chromeFade ${loopSec}s ease-in-out infinite;}`;

  const roleText = chars.bold(config.role ?? '');
  const locText = chars.reg(config.location ?? '');
  const userTag = chars.reg(`@${config.username ?? ''}`);
  const headerLabel = chars.reg(`profile / ${config.username ?? ''}`);

  const defs =
    `<clipPath id="name-clip">${clipRects}</clipPath>` +
    `<linearGradient id="sweep-grad" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0%" stop-color="${t.sweep}" stop-opacity="0"/>` +
    `<stop offset="50%" stop-color="${t.sweep}" stop-opacity="${t.sweepOpacity}"/>` +
    `<stop offset="100%" stop-color="${t.sweep}" stop-opacity="0"/>` +
    `</linearGradient>`;

  const avFrameW = avBoxW + avPad * 2;
  const avFrameH = avBoxW + avPad * 2;
  const badgeW = Math.max(120, userTag.length * 8.2 + 28);
  const badgeX = gridX + gridPixelW - badgeW;

  const body =
    // Subtle decorative corner square matrix (top right chrome)
    `<g class="chromeFade">` +
    `<rect x="426" y="40" width="8" height="8" rx="2" fill="${t.accent}"/>` +
    `<rect x="438" y="40" width="8" height="8" rx="2" fill="${t.levels[2]}"/>` +
    `<rect x="450" y="40" width="8" height="8" rx="2" fill="${t.levels[1]}"/>` +
    `<text x="468" y="48" font-size="11.5" fill="${t.muted}" letter-spacing="0.5">${escapeXml(headerLabel)}</text>` +
    `</g>` +
    // Avatar framed panel
    `<rect x="${avFrameX}" y="${avFrameY}" width="${avFrameW}" height="${avFrameH}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>` +
    `<g>${avRects}</g>` +
    // Right pixel name grid
    `<g>${gridRects}</g>` +
    `<g clip-path="url(#name-clip)">` +
    `<g transform="translate(${gridX}, ${gridY}) skewX(-18)">` +
    `<rect class="sweepBand" x="${sweepLocalStartX}" y="-20" width="${sweepW}" height="${gridPixelH + 40}" fill="url(#sweep-grad)"/>` +
    `</g>` +
    `</g>` +
    // Divider line
    `<line class="chromeFade" x1="${gridX}" y1="308" x2="${gridX + gridPixelW}" y2="308" stroke="${t.border}" stroke-width="1"/>` +
    // Role + Location + username badge
    `<g class="hdrText">` +
    `<text x="${gridX}" y="341" font-size="22" font-weight="700" fill="${t.text}">${escapeXml(roleText)}</text>` +
    `<g transform="translate(${gridX}, 356) scale(0.75)">${LINE_ICONS.pin.replaceAll('CURRENT', t.accent)}</g>` +
    `<text x="${gridX + 24}" y="370" font-size="14.5" fill="${t.muted}">${escapeXml(locText)}</text>` +
    `<rect x="${badgeX}" y="330" width="${badgeW}" height="32" rx="8" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
    `<text x="${badgeX + badgeW / 2}" y="351" font-size="13" text-anchor="middle" fill="${t.accent}">${escapeXml(userTag)}</text>` +
    `</g>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height: 420,
    title: `${config.name} — ${config.role} (${config.location})`,
    fontCss,
    styleCss,
    defs,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 2. ABOUT CARD — git log --graph (1280 x dynamic)
// ---------------------------------------------------------------------------
async function renderAboutCard(config, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const commits = config.about ?? [];
  const rowH = 52;
  const topPad = 76;
  const height = Math.max(200, topPad + commits.length * rowH + 26);
  const loopSec = 12;

  const cmdPrompt = chars.reg('$ ');
  const cmdText = chars.bold(`git log --graph --oneline --decorate -${commits.length}`);
  const headerBadge = chars.reg('main');

  const railX = 68;
  const railStartY = topPad + 16;
  const railEndY = topPad + Math.max(0, commits.length - 1) * rowH + 16;
  const railLen = Math.max(1, railEndY - railStartY);

  let styleCss =
    `@keyframes railDraw{` +
    `0%,5%{stroke-dashoffset:${railLen};}` +
    `23%,86%{stroke-dashoffset:0;}` +
    `94%,100%{stroke-dashoffset:${railLen};}}` +
    `.rail{stroke-dasharray:${railLen};stroke-dashoffset:0;animation:railDraw ${loopSec}s ease-in-out infinite;}` +
    `@keyframes headPulse{0%,100%{opacity:1;}50%{opacity:0.45;}}` +
    `.headPulse{animation:headPulse 2.4s ease-in-out infinite;}`;

  let rowsSvg = '';
  commits.forEach((c, i) => {
    const y = topPad + i * rowH;
    const cy = y + 16;
    const isHead = i === 0;
    const refLabel = c.ref ?? (isHead ? 'HEAD -> main' : null);
    const hash = chars.bold(shortHash(`${c.message}|${c.date}`));
    const msg = chars.reg(c.message ?? '');
    const dateStr = chars.reg(c.date ?? '');
    const refText = refLabel ? chars.bold(`(${refLabel})`) : '';

    const startPct = 4 + (commits.length > 1 ? (i / (commits.length - 1)) * 16 : 0);
    const endPct = startPct + 5;
    const clrS = 86 + i * 1.2;
    const clrE = Math.min(96, clrS + 4.5);

    styleCss +=
      `@keyframes row${i}{` +
      `0%,${f(startPct)}%{opacity:0;transform:translateX(-10px);}` +
      `${f(endPct)}%,${f(clrS)}%{opacity:1;transform:translateX(0);}` +
      `${f(clrE)}%,100%{opacity:0;transform:translateX(-10px);}}` +
      `.row${i}{animation:row${i} ${loopSec}s ease-out infinite;}`;

    const nodeFill = isHead ? t.accent : t.levels[2];
    const hashColor = isHead ? t.accent : t.levels[isLightCheck(themeName) ? 4 : 3];
    const refX = 186;
    const refW = refLabel ? Math.max(106, refText.length * 7.5 + 22) : 0;
    const msgX = refLabel ? refX + refW + 14 : 186;

    rowsSvg +=
      `<g class="row${i}">` +
      // subtle hoverless row track on HEAD commit
      (isHead
        ? `<rect x="44" y="${y - 4}" width="${FULL_W - 88}" height="${rowH - 12}" rx="8" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>`
        : '') +
      // graph node (rounded square)
      (isHead
        ? `<rect class="headPulse" x="${railX - 10}" y="${cy - 10}" width="20" height="20" rx="5" fill="${t.levels[1]}"/>`
        : '') +
      `<rect x="${railX - 6}" y="${cy - 6}" width="12" height="12" rx="3" fill="${nodeFill}"/>` +
      // short sha hash
      `<text x="98" y="${cy + 5}" font-size="14" font-weight="700" fill="${hashColor}">${escapeXml(hash)}</text>` +
      // optional (HEAD -> main) badge
      (refLabel
        ? `<rect x="${refX}" y="${cy - 11}" width="${refW}" height="23" rx="6" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
          `<text x="${refX + refW / 2}" y="${cy + 5}" font-size="12" font-weight="700" text-anchor="middle" fill="${t.accent}">${escapeXml(refText)}</text>`
        : '') +
      // commit message
      `<text x="${msgX}" y="${cy + 5}" font-size="15" fill="${isHead ? t.text : t.text}">${escapeXml(msg)}</text>` +
      // right-aligned date pill
      `<text x="${FULL_W - 60}" y="${cy + 5}" font-size="13.5" text-anchor="end" fill="${t.muted}">${escapeXml(dateStr)}</text>` +
      `</g>`;
  });

  const body =
    // Card chrome bar
    `<rect x="44" y="28" width="9" height="9" rx="2" fill="${t.accent}"/>` +
    `<text x="64" y="37" font-size="14" fill="${t.accent}">${escapeXml(cmdPrompt)}</text>` +
    `<text x="80" y="37" font-size="14" font-weight="700" fill="${t.text}">${escapeXml(cmdText)}</text>` +
    `<rect x="${FULL_W - 108}" y="22" width="64" height="22" rx="6" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
    `<text x="${FULL_W - 76}" y="37" font-size="11.5" text-anchor="middle" fill="${t.muted}">${escapeXml(headerBadge)}</text>` +
    `<line x1="44" y1="54" x2="${FULL_W - 44}" y2="54" stroke="${t.border}" stroke-width="1"/>` +
    // Vertical branch line drawing down
    (commits.length > 1
      ? `<line class="rail" x1="${railX}" y1="${railStartY}" x2="${railX}" y2="${railEndY}" stroke="${t.levels[2]}" stroke-width="3" stroke-linecap="round"/>`
      : '') +
    rowsSvg;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height,
    title: `About ${config.name} — git log`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

function isLightCheck(themeName) {
  return themeName === 'light';
}

// ---------------------------------------------------------------------------
// 3. STACK CARD — 8 square tiles per row, flipping in one by one
// ---------------------------------------------------------------------------
async function renderStackCard(config, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const items = config.stack ?? [];
  const cols = 8;
  const rows = Math.max(1, Math.ceil(items.length / cols));
  const padX = 44;
  const gap = 16;
  const tile = Math.floor((FULL_W - padX * 2 - gap * (cols - 1)) / cols); // 135
  const rowWidth = cols * tile + (cols - 1) * gap;
  const startX = Math.floor((FULL_W - rowWidth) / 2);
  const startY = 74;
  const height = startY + rows * tile + Math.max(0, rows - 1) * gap + 30;
  const loopSec = 12;

  const heading = chars.bold('STACK');
  const subtitle = chars.reg('Languages & tools I use');
  const countLabel = chars.reg(`${items.length} ${items.length === 1 ? 'tool' : 'tools'}`);

  let styleCss = '';
  let tilesSvg = '';

  items.forEach((item, i) => {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * (tile + gap);
    const y = startY + r * (tile + gap);
    const name = chars.bold(item.name ?? '');

    const startPct = 2 + (items.length > 1 ? (i / (items.length - 1)) * 18 : 0);
    const midPct = startPct + 2.8;
    const endPct = startPct + 5.2;
    const clrS = 86 + (items.length > 1 ? (i / (items.length - 1)) * 4 : 0);
    const clrE = Math.min(96.5, clrS + 4.5);

    styleCss +=
      `@keyframes flip${i}{` +
      `0%,${f(startPct)}%{opacity:0;transform:scaleX(0);}` +
      `${f(midPct)}%{opacity:1;transform:scaleX(1.04);}` +
      `${f(endPct)}%,${f(clrS)}%{opacity:1;transform:scaleX(1);}` +
      `${f(clrE)}%,100%{opacity:0;transform:scaleX(0);}}` +
      `.tile${i}{transform-box:fill-box;transform-origin:center;animation:flip${i} ${loopSec}s ease-in-out infinite;}`;

    const iconKey = String(item.icon ?? item.name ?? '').trim().toLowerCase();
    const isWideMark = iconKey === 'go' || iconKey === 'golang';
    const iconBox = isWideMark ? 60 : 46;
    const iconMarkup = resolveIcon(item.icon ?? item.name, t.accent);
    const fontSize = name.length > 10 ? 11.5 : 13;

    tilesSvg +=
      `<g class="tile${i}">` +
      `<rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>` +
      // subtle top accent notch matching the square theme
      `<rect x="${x + tile - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${t.levels[1]}"/>` +
      `<g transform="translate(${x + (tile - iconBox) / 2}, ${y + (isWideMark ? 21 : 28)}) scale(${iconBox / 24})">${iconMarkup}</g>` +
      `<text x="${x + tile / 2}" y="${y + tile - 22}" font-size="${fontSize}" font-weight="700" text-anchor="middle" fill="${t.text}">${escapeXml(name)}</text>` +
      `</g>`;
  });

  const body =
    `<rect x="44" y="29" width="9" height="9" rx="2" fill="${t.accent}"/>` +
    `<text x="63" y="38" font-size="14" font-weight="700" fill="${t.text}" letter-spacing="1">${escapeXml(heading)}</text>` +
    `<text x="124" y="38" font-size="13" fill="${t.muted}">${escapeXml(subtitle)}</text>` +
    `<rect x="${FULL_W - 122}" y="22" width="78" height="22" rx="6" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
    `<text x="${FULL_W - 83}" y="37" font-size="11.5" text-anchor="middle" fill="${t.muted}">${escapeXml(countLabel)}</text>` +
    `<line x1="44" y1="54" x2="${FULL_W - 44}" y2="54" stroke="${t.border}" stroke-width="1"/>` +
    tilesSvg;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height,
    title: `Tech Stack — ${items.map((x) => x.name).join(', ')}`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 4. STATS CARD — half width (630 x 336), log-scale towers of stacked blocks
// ---------------------------------------------------------------------------
async function renderStatsCard(config, themeName, ghData) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 336;
  const loopSec = 12;

  const stats = ghData.stats;
  const metrics = [
    { key: 'commits', label: 'COMMITS', value: stats.commits ?? 0 },
    { key: 'prs', label: 'PRS', value: stats.pullRequests ?? 0 },
    { key: 'issues', label: 'ISSUES', value: stats.issues ?? 0 },
    { key: 'stars', label: 'STARS', value: stats.stars ?? 0 },
    { key: 'repos', label: 'REPOS', value: stats.repos ?? 0 },
  ];

  const maxBlocks = 10;
  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const blockCount = (v) => {
    if (v <= 0) return 0;
    const ratio = Math.log10(v + 1) / Math.log10(maxVal + 1);
    return Math.min(maxBlocks, Math.max(1, Math.round(ratio * maxBlocks)));
  };

  const heading = chars.bold('STATS');
  const footerNote = chars.reg(
    `${formatNumber(stats.followers ?? 0)} followers · public profile · log scale`,
  );

  const areaX = 48;
  const areaW = HALF_W - 96; // 534
  const colW = areaW / metrics.length;
  const blockW = 50;
  const blockH = 14;
  const blockGap = 4;
  const baseY = 258;

  let styleCss = '';
  let towersSvg = '';

  metrics.forEach((m, mi) => {
    const cx = areaX + colW * mi + colW / 2;
    const bx = cx - blockW / 2;
    const filled = blockCount(m.value);
    const valStr = chars.bold(formatNumber(m.value));
    const lblStr = chars.reg(m.label);

    // Ghost empty track blocks
    for (let b = 0; b < maxBlocks; b += 1) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      towersSvg += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${t.levels[0]}"/>`;
    }

    // Active filled blocks dropping in bottom-to-top
    const colStart = 3 + mi * 2.5;
    for (let b = 0; b < filled; b += 1) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      const shadeIdx = b === filled - 1 ? 4 : b >= filled * 0.6 ? 3 : b >= filled * 0.3 ? 2 : 1;
      const fill = themeName === 'light' && shadeIdx === 1 ? t.levels[1] : t.levels[Math.min(4, shadeIdx)];
      const s = colStart + b * 1.15;
      const e = s + 3.8;
      const clrS = 86 + mi * 1.2 + (maxBlocks - b) * 0.2;
      const clrE = Math.min(96.5, clrS + 4.5);

      styleCss +=
        `@keyframes blk${mi}_${b}{` +
        `0%,${f(s)}%{opacity:0;transform:translateY(-24px);}` +
        `${f(e)}%,${f(clrS)}%{opacity:1;transform:translateY(0);}` +
        `${f(clrE)}%,100%{opacity:0;transform:translateY(-24px);}}` +
        `.blk${mi}_${b}{animation:blk${mi}_${b} ${loopSec}s cubic-bezier(0.22,1,0.36,1) infinite;}`;

      towersSvg += `<rect class="blk${mi}_${b}" x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3" fill="${fill}"/>`;
    }

    // Number pops in on top of the tower after top block lands
    const numY = baseY - filled * (blockH + blockGap) - 9;
    const ns = colStart + filled * 1.15 + 1.5;
    const ne = ns + 3.5;
    styleCss +=
      `@keyframes num${mi}{` +
      `0%,${f(ns)}%{opacity:0;transform:translateY(6px);}` +
      `${f(ne)}%,86%{opacity:1;transform:translateY(0);}` +
      `93%,100%{opacity:0;transform:translateY(6px);}}` +
      `.num${mi}{animation:num${mi} ${loopSec}s ease-out infinite;}`;

    towersSvg +=
      `<text class="num${mi}" x="${cx}" y="${numY}" font-size="16" font-weight="700" text-anchor="middle" fill="${t.text}">${escapeXml(valStr)}</text>` +
      `<text x="${cx}" y="${baseY + 20}" font-size="11.5" text-anchor="middle" fill="${t.muted}" letter-spacing="0.4">${escapeXml(lblStr)}</text>`;
  });

  const body =
    `<rect x="32" y="27" width="9" height="9" rx="2" fill="${t.accent}"/>` +
    `<text x="51" y="36" font-size="14" font-weight="700" fill="${t.text}" letter-spacing="1">${escapeXml(heading)}</text>` +
    (ghData.isSample ? renderSampleBadge(HALF_W - 128, 20, t, chars) : '') +
    `<line x1="32" y1="52" x2="${HALF_W - 32}" y2="52" stroke="${t.border}" stroke-width="1"/>` +
    towersSvg +
    `<line x1="32" y1="292" x2="${HALF_W - 32}" y2="292" stroke="${t.border}" stroke-width="1"/>` +
    `<text x="32" y="314" font-size="11.5" fill="${t.muted}">${escapeXml(footerNote)}</text>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: HALF_W,
    height,
    title: `GitHub Stats — ${metrics.map((m) => `${m.label}: ${m.value}`).join(', ')}`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 5. LANGUAGES CARD — half width (630 x 336), 10x10 grid where 1 square = 1%
// ---------------------------------------------------------------------------
async function renderLanguagesCard(config, themeName, ghData) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 336;
  const loopSec = 12;

  const alloc = allocate100Squares(ghData.languages ?? []);
  const heading = chars.bold('LANGUAGES');
  const note = chars.reg('10 × 10 grid · each square = 1%');

  const gridX = 36;
  const gridY = 72;
  const step = 21;
  const sq = 17;
  const buckets = 25;

  let styleCss = buildPopCss('lg', buckets, 2, 22, 3.2, 86, 95, loopSec, 0.25);

  const cells = [];
  for (const item of alloc) {
    const color = langColor(item.name, themeName, config, item.color);
    for (let k = 0; k < item.squares; k += 1) {
      cells.push(color);
    }
  }
  while (cells.length < 100) cells.push(t.levels[0]);

  let gridSvg = '';
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * step;
    const y = gridY + r * step;
    const b = Math.floor((i / 99) * (buckets - 1));
    gridSvg += `<rect class="lg${b}" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${cells[i]}"/>`;
  }

  // Right legend
  const legendX = 282;
  const legendY = 82;
  const rowStep = alloc.length <= 5 ? 36 : 31;
  let legendSvg = '';

  alloc.forEach((item, i) => {
    const y = legendY + i * rowStep;
    const color = langColor(item.name, themeName, config, item.color);
    const nameStr = chars.bold(item.name);
    const pctStr = chars.reg(`${item.squares}%`);
    const s = 6 + i * 3;
    const e = s + 4.5;
    styleCss +=
      `@keyframes lgr${i}{` +
      `0%,${f(s)}%{opacity:0;transform:translateX(8px);}` +
      `${f(e)}%,86%{opacity:1;transform:translateX(0);}` +
      `93%,100%{opacity:0;transform:translateX(8px);}}` +
      `.lgr${i}{animation:lgr${i} ${loopSec}s ease-out infinite;}`;

    legendSvg +=
      `<g class="lgr${i}">` +
      `<rect x="${legendX}" y="${y}" width="14" height="14" rx="3" fill="${color}"/>` +
      `<text x="${legendX + 24}" y="${y + 12}" font-size="14" font-weight="700" fill="${t.text}">${escapeXml(nameStr)}</text>` +
      `<text x="${HALF_W - 36}" y="${y + 12}" font-size="13.5" text-anchor="end" fill="${t.muted}">${escapeXml(pctStr)}</text>` +
      `</g>`;
  });

  if (!alloc.length) {
    const emptyStr = chars.reg('No language data yet.');
    legendSvg = `<text x="${legendX}" y="${legendY + 24}" font-size="13" fill="${t.muted}">${escapeXml(emptyStr)}</text>`;
  }

  const body =
    `<rect x="32" y="27" width="9" height="9" rx="2" fill="${t.accent}"/>` +
    `<text x="51" y="36" font-size="14" font-weight="700" fill="${t.text}" letter-spacing="1">${escapeXml(heading)}</text>` +
    (ghData.isSample ? renderSampleBadge(HALF_W - 128, 20, t, chars) : '') +
    `<line x1="32" y1="52" x2="${HALF_W - 32}" y2="52" stroke="${t.border}" stroke-width="1"/>` +
    `<g>${gridSvg}</g>` +
    `<line x1="262" y1="72" x2="262" y2="278" stroke="${t.border}" stroke-width="1"/>` +
    `<g>${legendSvg}</g>` +
    `<line x1="32" y1="292" x2="${HALF_W - 32}" y2="292" stroke="${t.border}" stroke-width="1"/>` +
    `<text x="32" y="314" font-size="11.5" fill="${t.muted}">${escapeXml(note)}</text>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: HALF_W,
    height,
    title: `Languages — ${alloc.map((l) => `${l.name} ${l.squares}%`).join(', ')}`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 6. STREAK CARD — full year graph + longest streak highlight (1280 x 278)
// ---------------------------------------------------------------------------
async function renderStreakCard(config, themeName, ghData) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 288;
  const loopSec = 13;

  const cal = ghData.contributions;
  const weeks = (cal.weeks ?? []).slice(-53);
  const longest = cal.longestStreak ?? { length: 0, start: null, end: null };
  const current = cal.currentStreak ?? { length: 0, start: null, end: null };

  const heading = chars.bold('CONTRIBUTION STREAK');
  const rangeStr = chars.reg(
    cal.rangeStart && cal.rangeEnd
      ? `${formatMonthYear(cal.rangeStart)} – ${formatMonthYear(cal.rangeEnd)}`
      : 'Last 12 months',
  );

  // Full year graph geometry
  const graphX = 72;
  const graphY = 98;
  const cellStep = 16;
  const cellSize = 13;
  const colBuckets = 18;

  // Month labels — skip a cramped partial leading month (< 3 columns wide) so labels never crowd
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthMarks = [];
  let lastMonth = -1;
  weeks.forEach((week, wi) => {
    const first = week.days?.[0];
    if (!first?.date) return;
    const d = new Date(`${first.date}T00:00:00Z`);
    const m = d.getUTCMonth();
    if (m !== lastMonth && wi < weeks.length - 1) {
      lastMonth = m;
      monthMarks.push({ wi, label: months[m] });
    }
  });
  let monthLabelsSvg = '';
  monthMarks.forEach((mark, idx) => {
    const nextWi = monthMarks[idx + 1]?.wi ?? weeks.length;
    if (nextWi - mark.wi < 3) return;
    const lbl = chars.reg(mark.label);
    monthLabelsSvg += `<text x="${graphX + mark.wi * cellStep}" y="${graphY - 12}" font-size="11" fill="${t.muted}">${escapeXml(lbl)}</text>`;
  });

  // Day-of-week markers
  const dayLabelsSvg = [
    { row: 1, label: chars.reg('Mon') },
    { row: 3, label: chars.reg('Wed') },
    { row: 5, label: chars.reg('Fri') },
  ]
    .map(
      (d) =>
        `<text x="${graphX - 10}" y="${graphY + d.row * cellStep + 10}" font-size="10.5" text-anchor="end" fill="${t.muted}">${escapeXml(d.label)}</text>`,
    )
    .join('');

  // Collect longest streak day order for sequential day-by-day highlight
  const streakDates = [];
  if (longest.length > 0 && longest.start && longest.end) {
    for (const week of weeks) {
      for (const day of week.days ?? []) {
        if (day.date >= longest.start && day.date <= longest.end) {
          streakDates.push(day.date);
        }
      }
    }
  }
  const streakIndex = new Map(streakDates.map((d, i) => [d, i]));
  const streakPeakFill = themeName === 'light' ? t.levels[4] : t.levels[4];

  let styleCss = '';
  // Base grid column fade-in
  for (let b = 0; b < colBuckets; b += 1) {
    const s = 1 + (b / (colBuckets - 1)) * 11;
    const e = s + 3.5;
    styleCss +=
      `@keyframes wk${b}{0%,${f(s)}%{opacity:0;transform:scale(0.5);}${f(e)}%,86%{opacity:1;transform:scale(1);}94%,100%{opacity:0;transform:scale(0.5);}}` +
      `.wk${b}{transform-box:fill-box;transform-origin:center;animation:wk${b} ${loopSec}s ease-out infinite;}`;
  }

  let cellsSvg = '';
  let streakOverlaySvg = '';
  weeks.forEach((week, wi) => {
    const colBucket = Math.floor((wi / Math.max(1, weeks.length - 1)) * (colBuckets - 1));
    for (const day of week.days ?? []) {
      const row = day.weekday ?? 0;
      const x = graphX + wi * cellStep;
      const y = graphY + row * cellStep;
      const fill = t.levels[Math.min(4, Math.max(0, day.level ?? 0))];
      cellsSvg += `<rect class="wk${colBucket}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${fill}"/>`;

      if (streakIndex.has(day.date)) {
        const si = streakIndex.get(day.date);
        const totalS = Math.max(1, streakDates.length);
        const startS = 16 + (totalS > 1 ? (si / (totalS - 1)) * 16 : 0);
        const peakS = startS + 2;
        const setS = startS + 4;
        const key = `st${si}`;
        styleCss +=
          `@keyframes ${key}{` +
          `0%,${f(startS)}%{opacity:0;transform:scale(0.6);}` +
          `${f(peakS)}%{opacity:1;transform:scale(1.25);}` +
          `${f(setS)}%,86%{opacity:1;transform:scale(1);}` +
          `94%,100%{opacity:0;transform:scale(0.6);}}` +
          `.${key}{transform-box:fill-box;transform-origin:center;animation:${key} ${loopSec}s ease-out infinite;}`;
        streakOverlaySvg += `<rect class="${key}" x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2.5" fill="${streakPeakFill}" stroke="${t.streakStroke}" stroke-width="1.35"/>`;
      }
    }
  });

  // Legend below graph
  const legendY = 236;
  const lessLbl = chars.reg('Less');
  const moreLbl = chars.reg('More');
  const longestLegend = chars.reg('Longest streak');
  let graphLegend =
    `<rect x="${graphX}" y="${legendY - 9}" width="11" height="11" rx="2.2" fill="${streakPeakFill}" stroke="${t.streakStroke}" stroke-width="1.3"/>` +
    `<text x="${graphX + 18}" y="${legendY + 1}" font-size="11.5" fill="${t.muted}">${escapeXml(longestLegend)}</text>` +
    `<text x="${graphX + 725}" y="${legendY + 1}" font-size="11" text-anchor="end" fill="${t.muted}">${escapeXml(lessLbl)}</text>`;
  for (let lv = 0; lv < 5; lv += 1) {
    graphLegend += `<rect x="${graphX + 734 + lv * 15}" y="${legendY - 9}" width="11" height="11" rx="2.2" fill="${t.levels[lv]}"/>`;
  }
  graphLegend += `<text x="${graphX + 814}" y="${legendY + 1}" font-size="11" fill="${t.muted}">${escapeXml(moreLbl)}</text>`;

  // Right stats column
  const divX = 950;
  const statX = 978;
  const statItems = [
    {
      label: chars.reg('TOTAL CONTRIBUTIONS'),
      value: chars.bold(formatNumber(cal.total ?? 0)),
      sub: chars.reg(rangeStr),
      accent: false,
      y: 84,
    },
    {
      label: chars.reg('CURRENT STREAK'),
      value: chars.bold(`${current.length} ${current.length === 1 ? 'day' : 'days'}`),
      sub: chars.reg(formatDateSpan(current.start, current.end, current.length)),
      accent: false,
      y: 148,
    },
    {
      label: chars.reg('LONGEST STREAK'),
      value: chars.bold(`${longest.length} ${longest.length === 1 ? 'day' : 'days'}`),
      sub: chars.reg(formatDateSpan(longest.start, longest.end, longest.length)),
      accent: true,
      y: 212,
    },
  ];

  let rightSvg = '';
  statItems.forEach((st, i) => {
    const s = 12 + i * 5;
    const e = s + 5;
    styleCss +=
      `@keyframes sr${i}{0%,${f(s)}%{opacity:0;transform:translateX(8px);}${f(e)}%,86%{opacity:1;transform:translateX(0);}94%,100%{opacity:0;transform:translateX(8px);}}` +
      `.sr${i}{animation:sr${i} ${loopSec}s ease-out infinite;}`;
    rightSvg +=
      `<g class="sr${i}">` +
      (st.accent
        ? `<rect x="${statX - 10}" y="${st.y - 16}" width="${FULL_W - statX - 24}" height="64" rx="8" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>`
        : '') +
      `<text x="${statX + (st.accent ? 2 : 0)}" y="${st.y}" font-size="10.5" fill="${st.accent ? t.accent : t.muted}" letter-spacing="0.6">${escapeXml(st.label)}</text>` +
      `<text x="${statX + (st.accent ? 2 : 0)}" y="${st.y + 23}" font-size="22" font-weight="700" fill="${st.accent ? t.accent : t.text}">${escapeXml(st.value)}</text>` +
      `<text x="${statX + (st.accent ? 2 : 0)}" y="${st.y + 40}" font-size="11.5" fill="${t.muted}">${escapeXml(st.sub)}</text>` +
      `</g>`;
  });

  const body =
    `<rect x="44" y="29" width="9" height="9" rx="2" fill="${t.accent}"/>` +
    `<text x="63" y="38" font-size="14" font-weight="700" fill="${t.text}" letter-spacing="1">${escapeXml(heading)}</text>` +
    `<text x="260" y="38" font-size="13" fill="${t.muted}">${escapeXml(rangeStr)}</text>` +
    (ghData.isSample ? renderSampleBadge(FULL_W - 140, 22, t, chars) : '') +
    `<line x1="44" y1="54" x2="${FULL_W - 44}" y2="54" stroke="${t.border}" stroke-width="1"/>` +
    monthLabelsSvg +
    dayLabelsSvg +
    `<g>${cellsSvg}</g>` +
    `<g>${streakOverlaySvg}</g>` +
    graphLegend +
    `<line x1="${divX}" y1="70" x2="${divX}" y2="254" stroke="${t.border}" stroke-width="1"/>` +
    rightSvg;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height,
    title: `Contribution Streak — Total: ${cal.total}, Current: ${current.length} days, Longest: ${longest.length} days`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 7a. PROJECTS HEADING CARD (1280 x 76)
// ---------------------------------------------------------------------------
async function renderProjectsHeaderCard(config, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const projects = config.projects ?? [];
  const loopSec = 11;

  const heading = chars.bold('PROJECTS');
  const subtitle = chars.reg('Click any card to open the repository on GitHub');
  const count = chars.reg(`${projects.length} ${projects.length === 1 ? 'repo' : 'repos'}`);

  let styleCss = '';
  let squaresSvg = '';
  for (let i = 0; i < 4; i += 1) {
    const s = i * 3;
    const e = s + 4;
    styleCss +=
      `@keyframes ph${i}{0%,${f(s)}%{opacity:0;transform:scale(0.3);}${f(e)}%,86%{opacity:1;transform:scale(1);}94%,100%{opacity:0;transform:scale(0.3);}}` +
      `.ph${i}{transform-box:fill-box;transform-origin:center;animation:ph${i} ${loopSec}s ease-out infinite;}`;
    squaresSvg += `<rect class="ph${i}" x="${44 + i * 13}" y="33" width="9" height="9" rx="2" fill="${t.levels[4 - i]}"/>`;
  }

  const body =
    squaresSvg +
    `<text x="108" y="43" font-size="15" font-weight="700" fill="${t.text}" letter-spacing="1.2">${escapeXml(heading)}</text>` +
    `<text x="218" y="43" font-size="13.5" fill="${t.muted}">${escapeXml(subtitle)}</text>` +
    `<rect x="${FULL_W - 122}" y="27" width="78" height="22" rx="6" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
    `<text x="${FULL_W - 83}" y="42" font-size="11.5" text-anchor="middle" fill="${t.muted}">${escapeXml(count)}</text>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height: 76,
    title: `Projects (${projects.length} repositories)`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 7b. PROJECT CARD — half width (630 x 214)
// ---------------------------------------------------------------------------
async function renderProjectCard(config, project, index, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 214;
  const loopSec = 12;

  const name = chars.bold(project.name ?? '');
  const descLines = wrapText(project.description ?? '', 52, 2).map((l) => chars.reg(l));
  const language = chars.reg(project.language ?? '');
  const lColor = langColor(project.language ?? 'Other', themeName, config);
  const arrow = chars.bold('↗');

  // Slight wave offset so cards ripple gently across pairs
  const phase = (index % 4) * 2.5;
  let styleCss =
    `@keyframes pcBody{0%,${f(phase)}%{opacity:0;transform:translateY(5px);}${f(phase + 7)}%,86%{opacity:1;transform:translateY(0);}94%,100%{opacity:0;transform:translateY(5px);}}` +
    `.pcBody{animation:pcBody ${loopSec}s ease-out infinite;}`;

  let barSvg = '';
  for (let i = 0; i < 6; i += 1) {
    const s = phase + i * 1.4;
    const e = s + 3.2;
    styleCss +=
      `@keyframes pb${i}{0%,${f(s)}%{opacity:0;transform:scale(0.2);}${f(e)}%,86%{opacity:1;transform:scale(1);}94%,100%{opacity:0;transform:scale(0.2);}}` +
      `.pb${i}{transform-box:fill-box;transform-origin:center;animation:pb${i} ${loopSec}s ease-out infinite;}`;
    barSvg += `<rect class="pb${i}" x="${30 + i * 12}" y="22" width="8" height="8" rx="2" fill="${i === 0 ? t.accent : t.levels[Math.max(1, 4 - i)]}"/>`;
  }

  // Tags right-aligned along bottom
  const tags = (project.tags ?? []).slice(0, 3);
  let tagX = HALF_W - 30;
  let tagsSvg = '';
  for (let i = tags.length - 1; i >= 0; i -= 1) {
    const tagStr = chars.reg(tags[i]);
    const w = Math.max(44, tagStr.length * 7.2 + 20);
    tagX -= w;
    tagsSvg +=
      `<rect x="${f(tagX)}" y="158" width="${f(w)}" height="25" rx="6" fill="${t.badgeBg}" stroke="${t.badgeBorder}" stroke-width="1"/>` +
      `<text x="${f(tagX + w / 2)}" y="175" font-size="11.5" text-anchor="middle" fill="${t.accent}">${escapeXml(tagStr)}</text>`;
    tagX -= 8;
  }

  const nameFontSize = name.length > 22 ? 17.5 : 20;

  const body =
    barSvg +
    `<g class="pcBody">` +
    `<g transform="translate(30, 50) scale(0.85)">${LINE_ICONS.repo.replaceAll('CURRENT', t.accent)}</g>` +
    `<text x="58" y="67" font-size="${nameFontSize}" font-weight="700" fill="${t.text}">${escapeXml(name)}</text>` +
    `<text x="${HALF_W - 30}" y="67" font-size="18" font-weight="700" text-anchor="end" fill="${t.muted}">${escapeXml(arrow)}</text>` +
    descLines
      .map(
        (line, li) =>
          `<text x="30" y="${104 + li * 24}" font-size="14.5" fill="${t.muted}">${escapeXml(line)}</text>`,
      )
      .join('') +
    `<line x1="30" y1="146" x2="${HALF_W - 30}" y2="146" stroke="${t.border}" stroke-width="1"/>` +
    (language
      ? `<rect x="30" y="164" width="12" height="12" rx="3" fill="${lColor}"/>` +
        `<text x="49" y="175" font-size="13" fill="${t.muted}">${escapeXml(language)}</text>`
      : '') +
    tagsSvg +
    `</g>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: HALF_W,
    height,
    title: `${project.name} — ${project.description}`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 8. LINK BUTTON CARD (294 x 84)
// ---------------------------------------------------------------------------
async function renderLinkCard(config, link, index, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 84;
  const loopSec = 11.5;

  const label = chars.bold(link.label ?? '');
  const handle = chars.reg(link.handle ?? '');
  const phase = index * 3;

  const styleCss =
    `@keyframes lkPop{0%,${f(phase)}%{opacity:0;transform:scale(0.85);}${f(phase + 6)}%,86%{opacity:1;transform:scale(1);}94%,100%{opacity:0;transform:scale(0.85);}}` +
    `.lkPop{transform-box:fill-box;transform-origin:center;animation:lkPop ${loopSec}s ease-out infinite;}` +
    `@keyframes lkText{0%,${f(phase + 2)}%{opacity:0;transform:translateX(-4px);}${f(phase + 8)}%,86%{opacity:1;transform:translateX(0);}94%,100%{opacity:0;transform:translateX(-4px);}}` +
    `.lkText{animation:lkText ${loopSec}s ease-out infinite;}`;

  const iconSvg = resolveIcon(link.icon ?? link.label, t.accent);
  const handleFontSize = handle.length > 22 ? 9.8 : handle.length > 16 ? 11.2 : 12.5;

  const body =
    `<g class="lkPop">` +
    `<rect x="14" y="19" width="46" height="46" rx="11" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>` +
    `<g transform="translate(24.5, 29.5) scale(${25 / 24})">${iconSvg}</g>` +
    `</g>` +
    `<g class="lkText">` +
    `<text x="72" y="38" font-size="16" font-weight="700" fill="${t.text}">${escapeXml(label)}</text>` +
    `<text x="72" y="57" font-size="${handleFontSize}" fill="${t.muted}">${escapeXml(handle)}</text>` +
    `</g>` +
    `<rect class="lkPop" x="${LINK_W - 22}" y="14" width="8" height="8" rx="2" fill="${t.levels[2]}"/>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: LINK_W,
    height,
    title: `${link.label}: ${link.handle}`,
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// 9. FOOTER CARD — git push origin main progress bar (1280 x 94)
// ---------------------------------------------------------------------------
async function renderFooterCard(config, themeName) {
  const t = config.theme[themeName];
  const chars = createCharTracker();
  const height = 94;
  const loopSec = 11;

  const prompt = chars.reg('$ ');
  const cmd = chars.bold('git push origin main');
  const doneText = chars.bold('Everything up-to-date');

  const barCount = 24;
  const barX = 330;
  const barStep = 24;
  const barSq = 18;
  const barY = 38;

  let styleCss = '';
  let barSvg = '';

  for (let i = 0; i < barCount; i += 1) {
    const s = 3 + (i / (barCount - 1)) * 18;
    const e = s + 2.5;
    const clrS = 86 + (i / (barCount - 1)) * 4;
    const clrE = Math.min(96, clrS + 4);
    const fill = i === barCount - 1 ? t.levels[4] : i >= barCount * 0.65 ? t.levels[3] : t.levels[2];
    styleCss +=
      `@keyframes fb${i}{0%,${f(s)}%{opacity:0;transform:scale(0.3);}${f(e)}%,${f(clrS)}%{opacity:1;transform:scale(1);}${f(clrE)}%,100%{opacity:0;transform:scale(0.3);}}` +
      `.fb${i}{transform-box:fill-box;transform-origin:center;animation:fb${i} ${loopSec}s ease-out infinite;}`;
    barSvg +=
      `<rect x="${barX + i * barStep}" y="${barY}" width="${barSq}" height="${barSq}" rx="4" fill="${t.levels[0]}"/>` +
      `<rect class="fb${i}" x="${barX + i * barStep}" y="${barY}" width="${barSq}" height="${barSq}" rx="4" fill="${fill}"/>`;
  }

  styleCss +=
    `@keyframes ftDone{0%,22%{opacity:0;transform:translateX(-6px);}27%,86%{opacity:1;transform:translateX(0);}93%,100%{opacity:0;transform:translateX(-6px);}}` +
    `.ftDone{animation:ftDone ${loopSec}s ease-out infinite;}`;

  const body =
    `<rect x="44" y="42" width="10" height="10" rx="2.5" fill="${t.accent}"/>` +
    `<text x="64" y="52" font-size="16" fill="${t.accent}">${escapeXml(prompt)}</text>` +
    `<text x="82" y="52" font-size="16" font-weight="700" fill="${t.text}">${escapeXml(cmd)}</text>` +
    `<g>${barSvg}</g>` +
    `<g class="ftDone">` +
    `<rect x="936" y="38" width="18" height="18" rx="4" fill="${t.accent}"/>` +
    `<path d="M940.5 47.2l3 3 6-6.2" fill="none" stroke="${t.accentText}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<text x="966" y="52" font-size="15.5" font-weight="700" fill="${t.accent}">${escapeXml(doneText)}</text>` +
    `</g>`;

  const fontCss = await buildFontFaceCss(chars.regularChars, chars.boldChars);
  return wrapSvg({
    width: FULL_W,
    height,
    title: 'git push origin main — Everything up-to-date',
    fontCss,
    styleCss,
    body,
    bg: t.card,
    border: t.border,
  });
}

// ---------------------------------------------------------------------------
// README.md generator using <picture> prefers-color-scheme switching
// ---------------------------------------------------------------------------
function pictureHtml(baseName, alt, width) {
  return (
    `<picture>` +
    `<source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg">` +
    `<source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg">` +
    `<img alt="${escapeHtmlAttr(alt)}" src="profile/cards/${baseName}-light.svg" width="${width}">` +
    `</picture>`
  );
}

function buildReadme(config, projectEntries, linkEntries) {
  const lines = [];
  lines.push(`<p align="center">${pictureHtml('header', `${config.name} — ${config.role} (${config.location})`, '100%')}</p>`);
  lines.push('');
  lines.push(`<p align="center">${pictureHtml('about', `About ${config.name} as git log`, '100%')}</p>`);
  lines.push('');
  lines.push(`<p align="center">${pictureHtml('stack', `Tech stack: ${(config.stack ?? []).map((s) => s.name).join(', ')}`, '100%')}</p>`);
  lines.push('');
  lines.push(
    `<p align="center">` +
      `${pictureHtml('stats', `${config.username} GitHub statistics`, '49%')} ` +
      `${pictureHtml('languages', `${config.username} language breakdown`, '49%')}` +
      `</p>`,
  );
  lines.push('');
  lines.push(`<p align="center">${pictureHtml('streak', `${config.username} contribution graph and streak`, '100%')}</p>`);
  lines.push('');
  lines.push(`<p align="center">${pictureHtml('projects-header', 'Featured projects', '100%')}</p>`);
  lines.push('');

  for (let i = 0; i < projectEntries.length; i += 2) {
    const pair = projectEntries.slice(i, i + 2);
    const rendered = pair
      .map(
        (p) =>
          `<a href="${escapeXml(p.url)}">${pictureHtml(p.baseName, `${p.name}: ${p.description}`, '49%')}</a>`,
      )
      .join(' ');
    lines.push(`<p align="center">${rendered}</p>`);
    lines.push('');
  }

  if (linkEntries.length) {
    const rendered = linkEntries
      .map(
        (l) =>
          `<a href="${escapeXml(l.url)}">${pictureHtml(l.baseName, `${l.label} — ${l.handle}`, '23%')}</a>`,
      )
      .join(' ');
    lines.push(`<p align="center">${rendered}</p>`);
    lines.push('');
  }

  lines.push(`<p align="center">${pictureHtml('footer', 'git push origin main — Everything up-to-date', '100%')}</p>`);
  lines.push('');
  return lines.join('\n');
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
  const ghData = await loadGithubData();
  const avatarGrid = await buildAvatarGrid(config.avatar);

  // Clean old generated SVGs so renamed projects/links don't leave stale files
  await fs.rm(CARDS_DIR, { recursive: true, force: true });
  await fs.mkdir(CARDS_DIR, { recursive: true });

  const jobs = [
    { baseName: 'header', fn: (th) => renderHeaderCard(config, th, avatarGrid) },
    { baseName: 'about', fn: (th) => renderAboutCard(config, th) },
    { baseName: 'stack', fn: (th) => renderStackCard(config, th) },
    { baseName: 'stats', fn: (th) => renderStatsCard(config, th, ghData) },
    { baseName: 'languages', fn: (th) => renderLanguagesCard(config, th, ghData) },
    { baseName: 'streak', fn: (th) => renderStreakCard(config, th, ghData) },
    { baseName: 'projects-header', fn: (th) => renderProjectsHeaderCard(config, th) },
    { baseName: 'footer', fn: (th) => renderFooterCard(config, th) },
  ];

  const projectEntries = (config.projects ?? []).map((project, idx) => {
    const baseName = `project-${slugify(project.name)}`;
    jobs.push({ baseName, fn: (th) => renderProjectCard(config, project, idx, th) });
    return { ...project, baseName };
  });

  const linkEntries = (config.links ?? []).map((link, idx) => {
    const baseName = `link-${slugify(link.label)}`;
    jobs.push({ baseName, fn: (th) => renderLinkCard(config, link, idx, th) });
    return { ...link, baseName };
  });

  let written = 0;
  let totalBytes = 0;
  for (const job of jobs) {
    for (const themeName of ['light', 'dark']) {
      const svg = await job.fn(themeName);
      const outPath = path.join(CARDS_DIR, `${job.baseName}-${themeName}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      written += 1;
      totalBytes += Buffer.byteLength(svg, 'utf8');
    }
  }

  const readme = buildReadme(config, projectEntries, linkEntries);
  await fs.writeFile(README_PATH, readme, 'utf8');

  console.log(
    `Rendered ${written} SVG cards (${(totalBytes / 1024).toFixed(1)} KB total) into profile/cards/ and updated README.md [${ghData.isSample ? 'sample data' : 'live GitHub data'}].`,
  );
}

main().catch((err) => {
  console.error(`Failed to render cards: ${err.stack || err.message}`);
  process.exit(1);
});
