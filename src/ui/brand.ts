/**
 * Authentic Skarnlabs visual identity assets (sourced from skarnlabs.dk):
 *   - Official shattered geometric "SL" SVG mark & favicon
 *   - Schibsted Grotesk (500/700/900) + JetBrains Mono (500/700)
 *   - Signal Yellow (#EAFF00) + Deep Ink (#0a0a0a) + Lens Orange (#FF7A00)
 *   - Chamfered polygon plate geometry (--ch: 11px)
 *   - Subtle scroll-morphing geometric grey shards (inspired by skarnlabs.dk .shard layers)
 */

import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface StaticFontAsset {
  contentType: string;
  body: Buffer;
}

function loadFontBuffer(filename: string): Buffer | undefined {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    resolve(here, '..', '..', 'assets', 'fonts', filename),
    resolve(here, '..', '..', '..', 'assets', 'fonts', filename),
    resolve(process.cwd(), 'assets', 'fonts', filename),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return readFileSync(p);
  }
  return undefined;
}

const FONT_FILES: readonly [string, string][] = [
  ['/fonts/schibsted-grotesk-latin.woff2', 'schibsted-grotesk-latin.woff2'],
  ['/fonts/schibsted-grotesk-latin-ext.woff2', 'schibsted-grotesk-latin-ext.woff2'],
  ['/fonts/jetbrains-mono-latin.woff2', 'jetbrains-mono-latin.woff2'],
  ['/fonts/jetbrains-mono-latin-ext.woff2', 'jetbrains-mono-latin-ext.woff2'],
];

export const DK_FONT_ROUTES: Record<string, StaticFontAsset> = (() => {
  const routes: Record<string, StaticFontAsset> = {};
  for (const [route, file] of FONT_FILES) {
    const body = loadFontBuffer(file);
    if (body) routes[route] = { contentType: 'font/woff2', body };
  }
  return routes;
})();

export const SKARNLABS_LOGO_PATH =
  'M106.5 0 128 0 128 68 198 68 198 88 182 104 106.5 104ZM4.9 19.8 4 3.9 26.9 2.7 7.7 19.7ZM-2 22.3 0.3 22.5 -2.1 24ZM7.8 19.2 30.9 2.7 33.1 2.8 36.8 20.7ZM6.9 26.5 9.3 25 19.7 26.2 19.3 29.3 6.6 29.5ZM19.4 36.6 8 37.1 5.8 35.8 5.6 32 19.1 29.6ZM36.6 61.6 9.7 42.8 39.1 43.9 37.4 61.6ZM1.6 40.6 1.4 39.4 3.5 40.4ZM3.4 47.3 5.9 46.9 34.1 58.9 28.1 59.9 5.9 62ZM5.9 64.1 5.7 62.8 22.6 61.3ZM18.1 82.9 29.4 84.2 25.2 91.7ZM2.9 100.6 1.2 84.6 10.4 83.7 21.5 92.5 8.1 100.1ZM13.1 104.7 23.5 98.4 24.4 103.2ZM43.9 19.6 38.9 0.9 65.3 0.7 46.8 19.6ZM48.3 21.9 66.6 1.7 68.4 1.6 68.1 21ZM51.5 42.5 63.7 43 58.8 59.9ZM41.8 61.4 44.3 43.4 50.4 43.9 57.3 62.1 49.1 62ZM52.3 63.3 58 62.9 58.1 63.3ZM56.5 78.7 57.3 65.7 61.2 66 64.2 79.2ZM57.5 82.2 65.5 82 70.1 96.4ZM35.6 82.4 53.2 83.2 66.2 100.4 30.1 93.9ZM37.9 103.4 31.7 96.7 65.3 100.1 64.9 102.6ZM29.3 104.3 29.6 99.4 33.2 104.8ZM103.9 0.1 106.4 0.1 107.2 3.4ZM103.2 0.1 106.4 3.3 86.3 0.1ZM77.7 0.5 77.6 5.5 74.2 0.5ZM84.3 16.4 84.3 0.4 85.1 0.4 106.7 3.9 97.2 34.4ZM69.7 20.6 70.9 1.3 72.3 1.3 77.2 8.2 77.2 20.6ZM84.4 17.6 96.6 34.6 84.4 30.7ZM65.7 42.1 76.4 41.7 76.7 49.4 61.9 61.1ZM84.4 31.6 96.6 35.5 84.4 44.4ZM76.4 52.2 76.2 63.3 64.1 63.1 61.9 62.5ZM76.7 64 76.6 66.7 67.2 63.7ZM84.3 67.4 84.3 45.5 97.2 36.1 101.2 67.4ZM84.9 68.2 100.7 68.2 101.5 74.3 84.9 69.6ZM61.9 63.3 61.7 62.9 63.3 63.3ZM66.3 80 61.6 65.4 63.7 65.3 76.6 68.6 76.9 79.7ZM67.1 82.8 77.6 83.1 77.3 94.9 71.5 99.5ZM84.4 70.1 101.7 75 84.4 89.3ZM77.3 96.3 77.3 99.1 73.5 99.3ZM84.5 90.1 102.1 75.5 105.6 97.8 84.5 99.4ZM72.3 103 72.7 101 76.7 100.8 76.6 103ZM84.9 103.8 84.9 99.9 105 98.5 99.4 103.8ZM100.3 103.9 106 98.4 106.8 103.9ZM106.5 0 128 0 128 0.1 107.3 3.6ZM107.3 3.6 128 0.1 128 31.6 127.7 37ZM107.3 3.6 127.7 37 97.4 35.3ZM128 59.3 97.4 35.3 127.7 37 128 37.8ZM139.1 68 140.2 68 140.8 69.3ZM101.6 68 97.4 35.3 128 59.3 128 68ZM101.6 68 139.1 68 140.8 69.3 102.5 74.8ZM102.5 74.8 140.8 69.3 106.1 98.2ZM140.8 69.3 142.8 98.6 106.1 98.2ZM107 104 106.1 98.2 142.8 98.6 137.1 104ZM137.1 104 142.8 98.6 142.3 104ZM128 31.6 128 37 127.7 37ZM128 37.3 127.7 37 128 37ZM161.3 68 170 68 170 76ZM128 37.8 127.7 37 128 37.3ZM140.2 68 161.3 68 170 76 140.8 69.3ZM140.8 69.3 170 76 170 101.5ZM140.8 69.3 170 101.5 142.8 98.6ZM142.3 104 142.8 98.6 170 101.5 167.9 104ZM167.9 104 170 101.5 170 104ZM84.6 34.7 76.1 34.4 81.2 26.4ZM73.2 80.2 76.6 75.6 79.2 79.8ZM83.2 3.2 82.6 8.2 79.3 4.8ZM82.8 35.7 83.5 42.9 80.1 38.9ZM83.1 60.8 82.4 69.7 79.3 66.5ZM83.2 90.7 82 99.2 78.1 93.8Z';

export const SKARNLABS_LOGO_SVG = `<svg class="mark__logo" viewBox="-3.1 -1.0 202.1 106.8" aria-hidden="true" fill="currentColor"><path d="${SKARNLABS_LOGO_PATH}"/></svg>`;

export const SKARNLABS_FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-13.1 -58.6 222.1 222.1"><rect x="-13.1" y="-58.6" width="222.1" height="222.1" fill="#EAFF00"/><path fill="#0a0a0a" d="${SKARNLABS_LOGO_PATH}"/></svg>`;

export const SKARNLABS_FAVICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(SKARNLABS_FAVICON_SVG)}`;

export const SKARNLABS_HEAD_ASSETS = `
  <meta name="darkreader-lock" />
  <meta name="color-scheme" content="only light" />
  <link rel="icon" href="/favicon.ico" sizes="32x32" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="icon" type="image/png" sizes="192x192" href="/favicon-192.png" />
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
  <style>
    @font-face {
      font-family: 'Schibsted Grotesk';
      font-style: normal;
      font-weight: 400 900;
      font-display: swap;
      src: url('/fonts/schibsted-grotesk-latin-ext.woff2') format('woff2');
      unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
    }
    @font-face {
      font-family: 'Schibsted Grotesk';
      font-style: normal;
      font-weight: 400 900;
      font-display: swap;
      src: url('/fonts/schibsted-grotesk-latin.woff2') format('woff2');
      unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400 800;
      font-display: swap;
      src: url('/fonts/jetbrains-mono-latin-ext.woff2') format('woff2');
      unicode-range: U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF;
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400 800;
      font-display: swap;
      src: url('/fonts/jetbrains-mono-latin.woff2') format('woff2');
      unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
    }
  </style>
`;

export const SKARNLABS_SHARDS_CSS = `
    .shard {
      position: fixed;
      inset: 0;
      z-index: 0;
      pointer-events: none;
      will-change: clip-path;
      transition: opacity .3s ease;
    }
    .shard[data-i="0"] { background: #141413; }
    .shard[data-i="1"] { background: repeating-linear-gradient(115deg, rgba(20, 20, 19, 0.24) 0 2px, transparent 2px 11px); }
    .shard[data-i="2"] { background: #141413; }
    .shard[data-i="3"] { background: repeating-linear-gradient(115deg, rgba(20, 20, 19, 0.2) 0 2px, transparent 2px 11px); }
    .shard[data-i="4"] { background: rgba(20, 20, 18, 0.036); }
    @media (max-width: 1140px) {
      .shard[data-i="0"], .shard[data-i="2"] { opacity: 0.14; }
      .shard[data-i="1"], .shard[data-i="3"] { opacity: 0.35; }
    }
`;

export const SKARNLABS_SHARDS_HTML = `
  <div class="shard" data-i="4" aria-hidden="true"></div>
  <div class="shard" data-i="1" aria-hidden="true"></div>
  <div class="shard" data-i="3" aria-hidden="true"></div>
  <div class="shard" data-i="0" aria-hidden="true"></div>
  <div class="shard" data-i="2" aria-hidden="true"></div>
`;

export const SKARNLABS_SHARDS_SCRIPT = `
    (function initScrollShards() {
      const els = [0, 1, 2, 3, 4].map((i) => document.querySelector('.shard[data-i="' + i + '"]')).filter(Boolean);
      if (els.length !== 5) return;
      // 3 scroll scenes x 5 edge-anchored shards (black corners + 115deg Skarnlabs hatch stripes + soft grey backing)
      const SCENES = [
        [
          [[91, 0], [100, 0], [100, 26], [96, 30], [88, 9]],
          [[84, 0], [100, 0], [100, 42], [90, 48], [80, 16]],
          [[0, 74], [9, 68], [13, 91], [6, 100], [0, 100]],
          [[0, 54], [15, 48], [19, 82], [11, 100], [0, 100]],
          [[82, 66], [100, 58], [100, 100], [78, 100], [74, 84]]
        ],
        [
          [[93, 6], [100, 0], [100, 46], [94, 52], [90, 24]],
          [[86, 12], [100, 4], [100, 60], [89, 66], [83, 32]],
          [[0, 56], [8, 50], [12, 78], [5, 92], [0, 88]],
          [[0, 38], [14, 32], [18, 70], [10, 88], [0, 84]],
          [[80, 58], [100, 50], [100, 100], [76, 100], [72, 78]]
        ],
        [
          [[92, 18], [100, 12], [100, 62], [95, 68], [91, 38]],
          [[85, 24], [100, 16], [100, 76], [90, 82], [84, 46]],
          [[0, 66], [10, 60], [14, 88], [8, 100], [0, 100]],
          [[0, 46], [16, 40], [20, 78], [12, 100], [0, 100]],
          [[78, 54], [100, 46], [100, 100], [74, 100], [70, 74]]
        ]
      ];

      const toPoly = (pts) => 'polygon(' + pts.map(([x, y]) => x.toFixed(2) + '% ' + y.toFixed(2) + '%').join(', ') + ')';
      const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

      const render = (p, mx, my) => {
        const clamped = Math.max(0, Math.min(1, p));
        const maxIdx = SCENES.length - 1;
        const scaled = clamped * maxIdx;
        const idx = Math.min(maxIdx - 1, Math.floor(scaled));
        const localT = ease(scaled - idx);
        const from = SCENES[idx];
        const to = SCENES[idx + 1];
        for (let i = 0; i < els.length; i++) {
          const a = from[i];
          const b = to[i];
          const depth = i < 2 ? 0.85 : i < 4 ? 0.65 : 1.1;
          const pts = a.map(([ax, ay], k) => {
            const bx = ax + (b[k][0] - ax) * localT;
            const by = ay + (b[k][1] - ay) * localT;
            const onEdgeX = bx <= 0.1 || bx >= 99.9;
            const onEdgeY = by <= 0.1 || by >= 99.9;
            return [
              onEdgeX ? bx : bx + mx * depth,
              onEdgeY ? by : by + my * depth
            ];
          });
          els[i].style.clipPath = toPoly(pts);
        }
      };

      const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const getTarget = () => {
        const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        return Math.max(0, Math.min(1, window.scrollY / maxScroll));
      };

      let current = getTarget();
      let target = current;
      let curX = 0, curY = 0, tgtX = 0, tgtY = 0;
      let raf = 0;
      render(current, 0, 0);
      if (reduced) return;

      const tick = () => {
        current += (target - current) * 0.09;
        curX += (tgtX - curX) * 0.06;
        curY += (tgtY - curY) * 0.06;
        const settled =
          Math.abs(target - current) < 0.0003 &&
          Math.abs(tgtX - curX) < 0.005 &&
          Math.abs(tgtY - curY) < 0.005;
        if (settled) {
          current = target;
          curX = tgtX;
          curY = tgtY;
          render(current, curX, curY);
          raf = 0;
          return;
        }
        render(current, curX, curY);
        raf = requestAnimationFrame(tick);
      };

      const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
      const onScroll = () => { target = getTarget(); wake(); };
      const onMove = (e) => {
        tgtX = ((e.clientX / Math.max(1, window.innerWidth)) - 0.5) * 1.8;
        tgtY = ((e.clientY / Math.max(1, window.innerHeight)) - 0.5) * 1.8;
        wake();
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      window.addEventListener('pointermove', onMove, { passive: true });
    })();
`;
