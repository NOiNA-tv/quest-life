// Over the top, on purpose, after the loops of pixel animators like Paul Robertson: a totem of coin idols that climbs out of the statistics city
// forever, milestones as small looping characters, and a punchier hit. Each can be calmed or turned off in the settings.
/* global QL */
import { still } from './fx.js';
import { local } from './ledger.js';

export const wild = { get tot() { return local.get('tot') || 'calm'; }, get crit() { return local.get('crit') !== 0; }, get wow() { return local.get('wow') !== 0; } };
const N = QL.TH.blue, px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const RAMP = { gold: ['#fffbe0', '#ffc93a', '#f28b38', '#7a3b1c'], cyan: ['#e6fdff', '#3cc4dc', '#1c6f8a', '#06343e'], pink: ['#fff0fa', '#ff7ad9', '#a1418f', '#4a0f3a'], green: ['#effff4', '#7be0a0', '#2f8f6a', '#0f3a2a'], bronze: ['#ffe3c4', '#e0874a', '#b0582a', '#4a1d0e'], violet: ['#f1ecff', '#a98bff', '#5b3fc4', '#1c0f3d'], silver: ['#ffffff', '#c4d3e8', '#7d8fb0', '#2a3450'] };

/* ---------- a coin: lit from the top left, a rim, dithered like the rest ---------- */
function disc(g, cx, cy, r, P, rim = true) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x + .5, y + .5); if (d > r) continue; const n = N[(cy + y + 64) & 31][(cx + x + 64) & 31], s = (x + y) / (r * 2);
    px(g, d > r - 1.2 ? P[3] : rim && d > r - 2.6 && d < r - 1.4 ? P[2] : s < -.32 && n < .7 ? P[0] : s > .2 && n < s * 1.6 ? P[2] : P[1], cx + x, cy + y); }
}
function face(g, cx, cy, t, o = {}) { // eyes that blink on their own clock, a small mouth, pink cheeks
  const blink = !still && (t + (o.ph || 0)) % 3.1 < .12, ink = o.ink || '#1c0f3d';
  for (const s of [-1, 1]) { const x = cx + s * 4 - (s > 0 ? 1 : 0); if (blink) px(g, ink, x, cy, 2, 1); else { px(g, ink, x, cy - 2, 2, 3); px(g, '#ffffff', x, cy - 2); } px(g, '#ff7ad9', cx + s * 7 - (s > 0 ? 1 : 0), cy + 2, 2, 1); }
  if (o.o) { px(g, ink, cx - 2, cy + 3, 4, 4); px(g, '#a1418f', cx - 1, cy + 5, 2, 1); } else { px(g, ink, cx - 2, cy + 4, 4, 1); px(g, ink, cx - 3, cy + 3); px(g, ink, cx + 2, cy + 3); }
}
const feet = (g, cx, y, f, c) => { const a = f % 2; px(g, c, cx - 6, y - a, 4, 2); px(g, c, cx + 2, y - (1 - a), 4, 2); };
const arm = (g, x0, y0, a, len, c) => { for (let i = 0; i < len; i++) px(g, c, Math.round(x0 + Math.cos(a) * i), Math.round(y0 + Math.sin(a) * i), 2, 2); return [Math.round(x0 + Math.cos(a) * len), Math.round(y0 + Math.sin(a) * len)]; };

/* ---------- milestones as characters ---------- */
const off = document.createElement('canvas'); off.width = off.height = 48;
const SPEC = {
  ten: (g, t, f, P) => { const cx = 24, cy = 26 + (f % 4 < 2 ? 0 : -1); for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, j = i % 5, a = (s < 0 ? Math.PI : 0) + s * (-.95 + j * .48) + Math.sin(t * 6 + j * 1.3 + (s > 0 ? 1.6 : 0)) * .22 * s, [hx, hy] = arm(g, cx + s * 9, cy - 1, a, 10, P[3]); px(g, '#ff7ad9', hx - 1, hy - 1, 3, 3); } disc(g, cx, cy, 11, P); face(g, cx, cy, t); feet(g, cx, cy + 13, f, P[3]); }, // a ten-armed idol, every arm on its own beat
  ghost: (g, t, f, P) => { const cx = 24, cy = 28, q = still ? .4 : (t * .55) % 1, r = 18 * (1 - q), a = q * 9, gx = Math.round(cx + Math.cos(a) * r), gy = Math.round(cy + 2 + Math.sin(a) * r * .6), s = Math.max(1, Math.round(4 * (1 - q * .8)));
    disc(g, cx, cy, 11, P); face(g, cx, cy, t, { o: true }); feet(g, cx, cy + 13, f, P[3]); for (let y = -s; y <= s + 1; y++) for (let x = -s; x <= s; x++) if (Math.hypot(x, Math.min(0, y)) <= s) px(g, (y > s - 1 && (x + f) % 2) ? '#0000' : '#c9bdf8', gx + x, gy + y); if (s > 2) { px(g, '#1c0f3d', gx - 2, gy - 1); px(g, '#1c0f3d', gx + 1, gy - 1); } }, // a ghost that spirals into an open mouth, and again
  legend: (g, t, f, P) => { const cx = 24, cy = 28, C = ['#ff7ad9', '#ffc93a', '#3cc4dc', '#7be0a0', '#a98bff', '#f28b38']; for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) { const a = Math.atan2(y - cy, x - cx) + (still ? 0 : t * .9), k = Math.floor(((a / (Math.PI * 2)) * 12 + 120) % 12); if (k % 2 && N[y & 31][x & 31] < .55) px(g, C[(k + Math.floor(t * 4)) % 6], x, y); } disc(g, cx, cy, 11, P); face(g, cx, cy, t); feet(g, cx, cy + 13, f, P[3]); [[-8, 4], [-4, 7], [0, 9], [4, 7], [8, 4]].forEach(([x, h], i) => px(g, i % 2 ? '#f28b38' : '#ffc93a', cx + x - 1, cy - 11 - h + (f % 4 === i % 4 ? -1 : 0), 3, h + 2)); px(g, '#ffc93a', cx - 10, cy - 12, 21, 3); px(g, '#ff7ad9', cx - 1, cy - 12, 2, 2); }, // crowned, on spinning rainbow rays
  week: (g, t, f, P) => { const cx = 24, cy = 29; for (let i = 0; i < 26; i++) { const x = cx - 9 + (i * 7) % 19, h = 4 + ((i * 13 + f * 5) % 9), c = ['#fff7a8', '#ffc93a', '#f28b38', '#ff5a3c'][(i + f) % 4]; px(g, c, x, cy - 10 - h, 2, h); } disc(g, cx, cy, 11, P); px(g, '#ff7ad9', cx - 11, cy - 6, 23, 3); for (let i = 0; i < 5; i++) px(g, '#ff7ad9', cx + 11 + i, cy - 6 + Math.round(Math.sin(t * 9 + i) * 1.5) + i, 2, 2); face(g, cx, cy + 1, t); feet(g, cx, cy + 13, f, P[3]); }, // a headband, and hair on fire
  arch: (g, t, f, P) => { const cx = 22, cy = 28; disc(g, cx, cy, 11, P); face(g, cx, cy + 1, t); px(g, '#d8c48a', cx - 13, cy - 7, 27, 2); for (let y = 0; y < 6; y++) px(g, y < 2 ? '#efe2b0' : '#c2ad6e', cx - 8 + (y > 3 ? 1 : 0), cy - 13 + y, 17 - (y > 3 ? 2 : 0), 1); px(g, '#7a3b1c', cx - 8, cy - 9, 17, 1); feet(g, cx, cy + 13, f, P[3]);
    const a = -1.2 + (still ? 0 : Math.abs(Math.sin(t * 3)) * 1.1); g.save(); g.translate(36, 34); g.rotate(a); px(g, '#b0582a', -1, -14, 2, 15); px(g, '#c4d3e8', -7, -16, 14, 2); px(g, '#7d8fb0', -7, -14, 2, 1); px(g, '#7d8fb0', 5, -14, 2, 1); g.restore(); px(g, '#f1ecff', 30, 44, 9, 2); px(g, '#f1ecff', 29, 43, 2, 4); px(g, '#f1ecff', 38, 43, 2, 4); }, // helmet on, digging, a bone by its feet
  house: (g, t, f, P) => { [[12, 30, 7], [24, 26, 9], [36, 30, 7]].forEach(([x, y, r], i) => { const j = still ? 0 : (Math.floor(t * 6) + i * 2) % 6 < 2 ? -3 : 0, yy = y + j; arm(g, x - r, yy - 1, Math.PI * 1.25 + (j ? -.3 : 0), 5, P[3]); arm(g, x + r - 1, yy - 1, Math.PI * 1.75 + (j ? .3 : 0), 5, P[3]); disc(g, x, yy, r, P, r > 7); face(g, x, yy, t + i, { o: !!j, ph: i }); feet(g, x, yy + r + 2, f + i, P[3]); }); }, // three coins cheering, each on its own hop
};
export function critter(cv, o, t) {
  if (cv.width !== 48 || cv.height !== 48) { cv.width = cv.height = 48; } const g = cv.getContext('2d'), P = RAMP[o.ramp] || RAMP.gold, f = still ? 0 : Math.floor(t * 8); g.clearRect(0, 0, 48, 48);
  if (SPEC[o.k]) return SPEC[o.k](g, t, f, P);
  const b = f % 4 < 2 ? 0 : 1; base(off, o, t); disc(g, 24, 37 - b, 8, RAMP.gold); face(g, 24, 37 - b, t, { ph: o.c }); arm(g, 15, 37 - b, -2.1, 7, '#7a3b1c'); arm(g, 32, 37 - b, -1.04, 7, '#7a3b1c'); feet(g, 24, 46 - b, f, '#7a3b1c'); g.drawImage(off, 12, 1 + b, 24, 24); // a coin holding its medal over its head
}
const base = QL.badge; QL.badge = (cv, o, t) => (wild.crit && o.ramp !== 'locked' ? critter(cv, o, t) : base(cv, o, t));

/* ---------- the totem: idols stacked forever, one more kind for every thousand coins ---------- */
const TOT = [['#ff7ad9', '#a1418f'], ['#3cc4dc', '#1c6f8a'], ['#ffc93a', '#b0582a'], ['#a98bff', '#5b3fc4'], ['#7be0a0', '#2f8f6a'], ['#f28b38', '#7a3b1c']], HH = 22, TW = 22;
function head(g, k, y, c, fr, t) { // one idol, 22 by 22, its parts moving in threes and fours so the loop never shows its seam
  const [L, D] = c, x0 = 0, e3 = fr % 3, e4 = fr % 4; for (let v = 0; v < HH - 3; v++) for (let u = 2; u < TW - 2; u++) { const n = N[(y + v + 64) & 31][u & 31], edge = u === 2 || u === TW - 3 || v === 0; px(g, edge ? '#1c0f3d' : (u + v) / (TW + HH) > .55 && n < .55 ? D : L, x0 + u, y + v); }
  px(g, '#1c0f3d', 1, y + HH - 3, TW - 2, 3); [4, 10, 16].forEach(u => px(g, '#ffc93a', u, y + HH - 2, 2, 1)); // the band between two heads, with studs
  const eye = (u, v) => { if (k === 4) { px(g, '#1c0f3d', u, v, 3, 3); px(g, '#ffffff', u + (e4 % 3), v + 1); return; } px(g, '#ffc93a', u, v, 3, 3); px(g, '#fffbe0', u, v); if (e3 === 0) px(g, '#1c0f3d', u, v + 1, 3, 1); else px(g, '#1c0f3d', u + 1, v + 1); };
  if (k === 0) { eye(5, y + 5); eye(14, y + 5); px(g, '#1c0f3d', 7, y + 12, 8, 3); px(g, e4 < 2 ? '#3cc4dc' : '#ff7ad9', 9, y + 13, 4, 1); px(g, L, 0, y + 6, 2, 6); px(g, L, TW - 2, y + 6, 2, 6); } // coin eyes, a gem in the mouth, ears
  if (k === 1) { eye(5, y + 4); eye(14, y + 4); px(g, '#1c0f3d', 4, y + 11, 14, 5); for (let u = 5; u < 17; u += 2) px(g, '#ffffff', u, y + 11, 1, 2); if (e4 > 1) px(g, '#ff5a8a', 9, y + 15, 4, 3); } // a grin full of teeth, the tongue out on the fourth beat
  if (k === 2) { eye(4, y + 6); eye(15, y + 6); if (e3) { px(g, '#ff7ad9', 9, y + 2, 4, 3); px(g, '#1c0f3d', 10, y + 3, 2, 1); } px(g, '#1c0f3d', 7, y + 13, 8, 2); px(g, D, 0, y - 2, 3, 4); px(g, D, TW - 3, y - 2, 3, 4); } // a third eye that opens, and horns
  if (k === 3) { eye(5, y + 5); eye(14, y + 5); px(g, '#1c0f3d', 8, y + 12, 6, 2); const w = e4 < 2 ? 0 : 2; px(g, '#fffbe0', -1, y + 4 + w, 3, 6 - w); px(g, '#fffbe0', TW - 2, y + 4 + w, 3, 6 - w); } // wings that beat
  if (k === 4) { eye(5, y + 5); eye(14, y + 5); px(g, '#1c0f3d', 6, y + 12, 10, 2); px(g, '#ff7ad9', 7, y + 14, 8, 1); px(g, '#ffd84d', 4, y - 2, 14, 1); } // dizzy eyes, a halo
}
export function totem(c, total, t, mode) {
  const H = Math.round(c.clientHeight / 2); if (!H) return; if (c.width !== TW || c.height !== H) { c.width = TW; c.height = H; } const g = c.getContext('2d'); g.clearRect(0, 0, TW, H); if (mode === 'off') return;
  const n = Math.min(16, 1 + Math.floor(total / 1000)), loop = n * HH, sp = mode === 'wild' ? 14 : 5, s = still ? 0 : (t * sp) % loop, fr = still ? 1 : Math.floor(t * (mode === 'wild' ? 8 : 4)), hue = mode === 'wild' && !still ? Math.floor(t * 2) : 0;
  for (let i = -1; i <= Math.ceil(H / HH) + 1; i++) { const y = Math.round(H - (i + 1) * HH + s % HH), j = ((i + Math.floor(s / HH)) % n + n) % n; head(g, j % 5, y, TOT[(j + hue) % TOT.length], fr + j, t); }
  const im = g.getImageData(0, 0, TW, H), d = im.data, F = H * .3; for (let y = H - Math.ceil(F); y < H; y++) for (let x = 0; x < TW; x++) if (N[y & 31][x & 31] < (y - (H - F)) / F) d[(y * TW + x) * 4 + 3] = 0; g.putImageData(im, 0, 0); // it climbs out of the city: its foot dissolves into the dark
}
