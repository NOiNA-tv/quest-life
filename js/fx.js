// Everything that moves or sounds: chip sounds, flying coins, the tab bar and the wipe between tabs.
/* global QL */
export const $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion: reduce)').matches, cap = (v, a, b) => Math.min(b, Math.max(a, v));
const T0 = performance.now(); export const now = () => (performance.now() - T0) / 1000;
export const COL = ['#ff7ad9', '#3cc4dc', '#ffc93a', '#a98bff', '#7be0a0'], SRC = ['Journey', 'Rituals', 'Bounties', 'תלקיט', 'אבני דרך'], JOY = .7;
const N = QL.TH.blue;

let INK = QL.SCHEMES.arcade.ink.map(QL.RGB), BAR = QL.SCHEMES.arcade.bar.map(QL.RGB);

/* ---------- sound ---------- */
let ac, bus, vol; export const sound = { v: .5 };
const audio = () => {
  if (!sound.v) return false;
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return false; ac = new C(); vol = ac.createGain(); bus = ac.createGain(); const cp = ac.createDynamicsCompressor(), d = ac.createDelay(), f = ac.createGain(); d.delayTime.value = .16; f.gain.value = .28; bus.connect(vol); bus.connect(d); d.connect(f); f.connect(d); f.connect(vol); vol.connect(cp).connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume(); vol.gain.value = sound.v * 1.5; return true;
};
const tone = (f, d = 0, len = .22, v = .16, type = 'square', to = 0) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + d; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.setValueAtTime(f * to, t + .06); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02); };
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33, 36];
const SND = {
  done() { for (let i = 0; i < 5; i++) tone(660 + i * 110, i * .08, .24, .15, 'square', 1.335); [1468, 1100, 1468, 1762, 2200].forEach((f, i) => tone(f, .44 + i * .1, i === 4 ? .9 : .26, .13)); tone(550, .84, .9, .09, 'triangle'); },
  land() { const f = 1900 + Math.random() * 900; tone(f, 0, .09, .07, 'triangle'); tone(f * 1.51, .015, .07, .04, 'sine'); },
  collect(i = 0) { tone(520 * 2 ** (PENTA[i % 16] / 12), 0, .13, .1, 'square', 1.5); },
  clink() { const k = .9 + Math.random() * .3; [2093, 3181, 4835].forEach((f, i) => tone(f * k, i * .006, .16 - i * .03, .09 - i * .02, i ? 'sine' : 'triangle')); },
  pour() { for (let i = 0; i < 22; i++) setTimeout(() => audio() && SND.clink(), i * 62 + Math.random() * 40); },
  stage() { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, i * .09, i > 6 ? 1.2 : .2, .14); tone(f / 2, i * .09, .2, .08, 'triangle'); }); },
  undo() { [440, 349, 262].forEach((f, i) => tone(f, i * .1, .2, .12)); },
  hop() { tone(220, 0, .12, .12, 'square', 1.5); for (let i = 0; i < 7; i++) setTimeout(() => audio() && SND.clink(), 30 + i * 28 + Math.random() * 15); },
  tab() { tone(330, 0, .05, .06); tone(495, .05, .07, .06); },
  magic() { [1319, 1568, 1976, 2349, 2637, 3136, 3951].forEach((f, i) => tone(f, i * .055, .55, .05, i % 2 ? 'sine' : 'triangle')); tone(660, 0, .9, .045, 'sine', 1.5); for (let i = 0; i < 10; i++) tone(3000 + Math.random() * 2500, .25 + i * .06 + Math.random() * .04, .08, .02, 'sine'); },
  sand() { for (let i = 0; i < 16; i++) tone(2600 + Math.random() * 2600, i * .045 + Math.random() * .03, .035, .022, 'triangle'); },
  ratch(i = 0) { tone(1500 + i * 90, 0, .025, .05, 'square'); tone(3000 + i * 120, .005, .015, .02, 'triangle'); }, /* the lever's teeth */
  clunk() { tone(140, 0, .2, .2, 'square', .5); tone(70, .02, .3, .16, 'triangle'); for (let i = 0; i < 4; i++) tone(2400 + Math.random() * 1600, .04 + i * .03, .03, .03, 'square'); },
  reel(v = 1) { tone(700 + Math.random() * 80 + v * 500, 0, .03, .045, 'square'); },
  thunk() { tone(220, 0, .1, .16, 'square', .7); tone(110, 0, .22, .14, 'triangle'); },
  buzz() { tone(98, 0, .28, .1, 'sawtooth'); tone(104, 0, .28, .08, 'square'); },
  jackpot() { const A = [523, 659, 784, 1047, 784, 1047, 1319, 1568, 1319, 1568, 2093]; A.forEach((f, i) => { tone(f, i * .07, i === A.length - 1 ? 1.4 : .16, .12); tone(f / 2, i * .07, .14, .07, 'triangle'); }); [1047, 1319, 1568].forEach(f => tone(f, .8, 1.3, .06, 'square')); for (let i = 0; i < 24; i++) tone(2800 + Math.random() * 3200, .3 + i * .07 + Math.random() * .05, .07, .025, 'sine'); for (let i = 0; i < 18; i++) setTimeout(() => audio() && SND.clink(), 500 + i * 70 + Math.random() * 40); },
};
export const play = (k, ...a) => navigator.userActivation?.hasBeenActive !== false && audio() && SND[k](...a);

/* ---------- coins that fly from a quest to the pile ---------- */
const struck = {}; export const coinSheet = (k, R = 27) => struck[k + R] ||= QL.sheet(R, { gold: .65, tex: .4, kind: k });
let coin = coinSheet('peng', 11), big = coinSheet('peng'); const cv = $('#fx'), g = cv.getContext('2d');
let parts = [], pops = [], lastClink = 0;
export const spinCoin = (c, turn, size) => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); QL.blit(x, size > 40 ? big : coin, turn, c.width / 2, c.height / 2, size); };
export const flying = () => parts.reduce((a, p) => a + p.share, 0);
export const ground = id => { parts = parts.filter(p => p.id !== id); };
export function burst(id, n, el, delay = 0) {
  play('done'); const a = el.getBoundingClientRect(), w = innerWidth, ox = cap(a.left + a.width / 2, 20, w - 20), oy = cap(a.top + a.height / 2, 60, innerHeight - 30), k = Math.round(cap(n / 4, 8, 30));
  if (still) return; pops.push({ x: ox, y: oy - 20, t: -delay, s: '+' + n });
  for (let i = 0; i < k; i++) { const share = Math.floor(n * (i + 1) / k) - Math.floor(n * i / k), gx = 18 + Math.random() * (w - 36);
    parts.push({ id, share, i, x: ox, y: oy, vx: (gx - ox) / (1.15 * JOY), vy: -330 - Math.random() * 260, gy: cap(oy - 150 + Math.random() * 260, 200, innerHeight - 24), t: -delay - i * .022 * JOY, s: Math.random(), w: .8 + Math.random() * .9, go: (1.75 + i * Math.min(.085, 1.5 / k)) * JOY }); }
}
let wiped = false; export const opt = { wow: true }; let hold = 0;
export const impact = () => { if (still || !opt.wow) return; hold = now() + .09; const a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake'); }; // a hard quest lands with a beat of stillness and a small shake
let glints = []; export function sparkle(el) { // a shower of pixel glints from an element, with a chime
  play('magic'); if (still || !el) return; const a = el.getBoundingClientRect(), x = a.left + a.width / 2, y = a.top + a.height * .42, C = ['#fffbe0', '#ffd84d', '#ff7ad9', '#8fe6f3', '#c9bdf8'];
  for (let i = 0; i < 22; i++) { const r = Math.random() * Math.PI * 2, v = 60 + Math.random() * 150; glints.push({ x, y, vx: Math.cos(r) * v, vy: Math.sin(r) * v - 40, t: -Math.random() * .25, life: .7 + Math.random() * .5, c: C[i % C.length], s: 1 + (i % 3) }); } orbAt = now();
}
export function drawFx(dt, onLand) {
  if (now() < hold) dt = 0; const T = now(), open = (T - W.seen) / OPEN, wiping = W.hid || open < 1; if (!parts.length && !pops.length && !glints.length && !wiping) { if (wiped) { g.clearRect(0, 0, cv.width, cv.height); wiped = false; } return; } wiped = true;
  const w = innerWidth, h = innerHeight; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.direction = 'ltr'; g.clearRect(0, 0, w, h); if (wiping) drawWipe(T, open);
  const b = $('#pile').getBoundingClientRect(), tx = b.left + b.width / 2, ty = b.top + b.height * .62, TR = ['#ff7ad9', '#3cc4dc'];
  parts = parts.filter(p => {
    p.t += dt; if (p.t < 0) return true; let turn = p.t * 1.9 * p.w + p.s;
    if (p.t < p.go) { // thrown, bounces, keeps spinning where it landed
      if (!p.rest) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 980 * dt; if (p.x < 12 || p.x > w - 12) { p.vx *= -1; p.x = cap(p.x, 12, w - 12); } if (p.vy > 0 && p.y > p.gy) { p.y = p.gy; p.vy *= -.46; p.vx *= .55; if (!p.hit) { p.hit = 1; if (T - lastClink > .035) { lastClink = T; play('land'); } } if (Math.abs(p.vy) < 60) p.rest = 1; } }
      if (p.hit) { g.fillStyle = 'rgba(6,20,50,.4)'; for (let x = -9; x < 10; x += 4) g.fillRect(Math.round(p.x + x), Math.round(p.gy + 13), 2, 2); } p.sx = p.x; p.sy = p.y;
    } else { // a small wind-up, then the pull, with a pixel trail
      const q = (p.t - p.go) / (.8 * JOY); if (q >= 1) { play('collect', p.i); if (T - lastClink > .05) { lastClink = T; play('clink'); } return false; }
      const k = q < .22 ? -Math.sin(q / .22 * 1.57) * .07 : -.07 + 1.07 * ((q - .22) / .78) ** 2.4, cx = (p.sx + tx) / 2 + (p.i % 2 ? 70 : -70), m = (a, c, z) => (1 - k) ** 2 * a + 2 * (1 - k) * k * c + k * k * z, X = m(p.sx, cx, tx), Y = m(p.sy, Math.min(p.sy, ty) - 10, ty);
      if (q > .3) for (let i = 1; i < 5; i++) { g.fillStyle = TR[i & 1]; const z = i < 3 ? 4 : 2; g.fillRect(Math.round((X - (X - p.x) * i * 1.2) / 2) * 2, Math.round((Y - (Y - p.y) * i * 1.2) / 2) * 2, z, z); } p.x = X; p.y = Y; turn *= 1.5;
    } if (opt.wow && !p.rest && p.t < p.go && Math.hypot(p.vx, p.vy) > 380) { g.globalAlpha = .28; QL.blit(g, coin, turn - .3, p.x - p.vx * .034, p.y - p.vy * .034, 23); g.globalAlpha = .5; QL.blit(g, coin, turn - .15, p.x - p.vx * .017, p.y - p.vy * .017, 23); g.globalAlpha = 1; } // a fast coin leaves smear frames
    QL.blit(g, coin, turn, p.x, p.y, 23); return true; });
  onLand();
  glints = glints.filter(p => { p.t += dt; if (p.t < 0) return true; if (p.t > p.life) return false; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .93; p.vy = p.vy * .93 - 30 * dt; const f = Math.floor(p.t * 14) % 4, s = [p.s, p.s + 1, p.s, 0][f] * 2, X = Math.round(p.x / 2) * 2, Y = Math.round(p.y / 2) * 2; if (!s) return true; g.fillStyle = p.c; g.fillRect(X - s, Y, 2 * s + 2, 2); g.fillRect(X, Y - s, 2, 2 * s + 2); if (s > 2) { g.fillStyle = '#ffffff'; g.fillRect(X, Y, 2, 2); } return true; }); // four-pointed glints that breathe as they drift
  pops = pops.filter(p => { p.t += dt; if (p.t < 0) return true; if (p.t > 1.5 * JOY) return false; const s = Math.floor(p.t * 14) / 14, y = p.y - 70 * Math.min(1, s * 2.2) - (s > .5 ? (s - .5) * 14 : 0); if (p.t > 1.2 * JOY && Math.floor(p.t * 16) % 2) return true; g.font = "64px 'Jersey 10'"; g.textAlign = 'center'; g.lineWidth = 10; g.lineJoin = 'miter'; g.strokeStyle = '#1c0f3d'; const x = cap(p.x, 60, w - 60); g.strokeText(p.s, x, y); g.fillStyle = Math.floor(s * 12) % 3 ? '#ffd84d' : '#ffffff'; g.fillText(p.s, x, y); return true; });
}

export const boing = p => { if (!p.amount) return; p.jump(now()); play('hop'); }; // any heap jumps when it is tapped

/* ---------- between tabs: blue-noise pixels come in from the new tab's side ---------- */
const COVER = .17, OPEN = .22, MOVE = .2, wc = document.createElement('canvas');
export const W = { hid: 0, seen: -9, at: -9, dir: 1 }; let swap;
export function wipe(dir, change) { W.dir = dir; W.at = now(); play('tab'); if (still) return change(); W.hid = 1; clearTimeout(swap); swap = setTimeout(() => { change(); W.hid = 0; W.seen = now(); }, COVER * 1000); }
function drawWipe(T, open) {
  const r = $('#pane').getBoundingClientRect(), top = Math.max(0, r.top), w = Math.ceil(r.width / 2), h = Math.ceil((Math.min(innerHeight, r.bottom) - top) / 2), e = .42, k = (W.hid ? cap((T - W.at) / COVER, 0, 1) : open) * (1 + e); if (h <= 0) return; if (wc.width !== w || wc.height !== h) { wc.width = w; wc.height = h; }
  const c = wc.getContext('2d'), im = c.createImageData(w, h), d = im.data;
  for (let x = 0; x < w; x++) { const u = W.dir > 0 ? x / w : 1 - x / w, v = W.hid ? (k - u) / e : 1 - (k - u) / e; if (v <= 0) continue; for (let y = 0; y < h; y++) { const n = N[y & 31][x & 31]; if (v <= n) continue; const s = v + (N[(y + 13) & 31][(x + 7) & 31] - .5) * .34, z = INK[s < .5 ? 0 : s < .78 ? 1 : s < 1.08 ? 2 : 3], i = (y * w + x) * 4; d[i] = z[0]; d[i + 1] = z[1]; d[i + 2] = z[2]; d[i + 3] = 255; } }
  c.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(wc, r.left, top, w * 2, h * 2);
}
const TABP = COL.slice(0, 3).map(c => { const q = QL.RGB(c), to = (k, z) => q.map((v, i) => Math.round(v + (z[i] - v) * k)); return [q, to(.34, [24, 10, 70]), to(.62, [255, 255, 255]), q, q.map(v => Math.round(v * .6)), to(.5, [255, 255, 255]), to(.3, [12, 6, 36])]; }); // the chosen tab wears its quest's colour: Journey pink, Rituals cyan, Bounties yellow, as in the statistics
const MAIN = { ind: null, from: 0, get at() { return W.at; } }; export const tabFrom = () => { MAIN.from = MAIN.ind; };
export function drawBar(c, tab, t, s0 = MAIN) { // the marker, on the scene's own grid
  const w = Math.round(c.clientWidth / 2), h = Math.round(c.clientHeight / 2); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const x = c.getContext('2d'), cw = w / 3, to = 2 - tab, tr = s0 === MAIN && TABP[tab]; if (s0.ind == null) s0.ind = s0.from = to; const from = s0.from, q = still ? 1 : cap((t - s0.at) / MOVE, 0, 1), z = q - 1, ind = s0.ind = q < 1 ? from + (to - from) * (1 + 2.3 * z ** 3 + 1.3 * z ** 2) : to;
  const sq = Math.round(Math.sin(q * Math.PI) * 3), x0 = Math.round(ind * cw) + 2 - sq * 3, x1 = Math.round((ind + 1) * cw) - 2 + sq * 3, y0 = 2 + sq, y1 = h - 2 - sq, tail = from * cw + cw / 2, a = Math.min(tail, x0), b = Math.max(tail, x1), gl = still ? -20 : (t % 5) * 90 - 20, im = x.createImageData(w, h), d = im.data, P = s0.pal || tr || [...BAR.slice(0, 5), [196, 247, 255], [10, 104, 128]];
  for (let y = y0; y < y1; y++) for (let i = Math.max(0, Math.floor(a)); i < Math.min(w, b); i++) { const n = N[y & 31][i & 31]; let k = -1;
    if (i >= x0 && i < x1) { if (Math.min(i - x0, x1 - 1 - i) + Math.min(y - y0, y1 - 1 - y) < 3) continue; const v = (y - y0) / (y1 - y0), s = Math.abs(i - x0 + y * .6 - gl); k = s < 5 && n > s / 5 ? 2 : (v - .45) * .95 > n ? 1 : 0; }
    else if (q < 1) { const far = i < x0 ? (i - a) / Math.max(1, x0 - a) : (b - i) / Math.max(1, b - x1); if (far * (1 - q * .6) > n) k = far > .55 + (n - .5) * .4 ? 3 : 4; }
    if (k >= 0 && k < 2 && i >= x0 && i < x1 && (y >= y1 - 2 || y === y0)) k = y === y0 ? 5 : 6; // a light top edge and a darker ledge: the chosen tab stands up
    if (k >= 0) { const j = (y * w + i) * 4; d[j] = P[k][0]; d[j + 1] = P[k][1]; d[j + 2] = P[k][2]; d[j + 3] = 255; } } x.putImageData(im, 0, 0);
}

/* ---------- small pixel icons, one path per colour ---------- */
export const pxsvg = (rows, pal, cls = '') => { const by = {}; rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) (by[c] ||= []).push(`M${x} ${y}h1v1h-1z`); })); return `<svg class="${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${Object.entries(by).map(([c, d]) => `<path fill="${pal[c]}" d="${d.join('')}"/>`).join('')}</svg>`; };
const CP = { o: '#2a0f3d', l: '#e0874a', d: '#b0582a', g: '#ffd84d', c: '#5fe0f0', w: '#e8fdff', b: '#7d3a1a', i: '#4a1d2e', y: '#ffe680', s: '#fffbe0' };
export const CHEST = pxsvg(['..oooooooooo..', '.ollllllllllo.', 'odgddddddddgdo', 'oggggggggggggo', 'odgdddccdddgdo', 'ooooooccoooooo', 'odgddcwwcddgdo', 'odgdddccdddgdo', 'oggggggggggggo', 'odgddddddddgdo', 'obbbbbbbbbbbbo', '.oooooooooooo.'], CP, 'chest');
export const CHEST_OPEN = pxsvg(['..oooooooooo..', '.oiiiiiiiiiio.', '.oiiiiiiiiiio.', 'oggggggggggggo', 'oyyysyyyyyyyyo', 'oyyyyyyysyyyyo', 'oggggggggggggo', 'odgddcwwcddgdo', 'odgdddccdddgdo', 'odgddddddddgdo', 'obbbbbbbbbbbbo', '.oooooooooooo.'], CP, 'chest');
export const TROPHY = pxsvg(['..oooooooo..', 'oooggggsgooo', 'o.oggggsgo.o', '.ooggggggoo.', '...oggggo...', '....oggo....', '....oggo....', '...oddddo...', '..oooooooo..'], { ...CP, d: '#f28b38' }, 'troph');

/* ---------- the crystal ball over the days to come ---------- */
let orbAt = -9; const ORB = ['#2a1a66', '#5b3fc4', '#ff7ad9', '#8fe6f3'].map(QL.RGB), GOLD = ['#ffd84d', '#f28b38', '#7a3b1c'].map(QL.RGB);
export function orb(c, t) {
  const w = 34, h = 36, x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data; if (c.width !== w) { c.width = w; c.height = h; } if (still) t = 2; const sh = cap(1 - (t - orbAt) / 1.1, 0, 1); t = Math.floor((t + sh * sh * 2.4) * 12) / 12;
  const put = (i, j, p) => { const k = (j * w + i) * 4; d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const dx = i - 16.5, dy = j - 14.5, r = Math.hypot(dx, dy), n = N[j & 31][i & 31];
    if (r < 13.6) { const v = (Math.sin(dx * .3 + t * .9 + Math.sin(dy * .28 + t * .6) * 1.7) + Math.sin(dy * .34 - t * .7 + Math.sin(dx * .22 - t * .5) * 1.5)) / 4 + .5, k = v * 3.3 - (r / 13.6) ** 4 * 1.6 + (n - .5) * .9 + sh * 1.2; put(i, j, r > 12.6 ? ORB[1] : (Math.hypot(dx + 5, dy + 6) < 2.4 && n < .8) ? [255, 255, 255] : ORB[cap(Math.round(k), 0, 3)]); }
    else if (j > 26 && j < 35 && Math.abs(dx) < 6 + (j - 26) * .7) put(i, j, j === 27 || n < .5 - Math.abs(dx) / 30 ? GOLD[0] : j > 32 ? GOLD[2] : GOLD[1]); }
  [[3, 5, 0], [30, 3, 1.3], [31, 22, 2.4], [2, 20, 3.1]].forEach(([i, j, p]) => { const f = Math.floor(((t * .6 + p) % 3) * 6); if (f < 3) { put(i, j, [255, 251, 224]); if (f === 1) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(i + a, j + b, [255, 216, 77])); } }); x.putImageData(im, 0, 0);
}

/* ---------- the heat behind an urgent quest, coming in from the reward's side ---------- */
// the frame follows the stepped corners of --pxc (in half-size pixels: 5, 3, 2, 1, 1 cut from the first rows)
const CUT = [5, 3, 2, 1, 1], inside = (i, j, w, h) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const c = CUT[Math.min(j, h - 1 - j)] || 0; return i >= c && i < w - c; };
let RIM = null; const rim = (i, j, w, h) => { if (RIM?.w !== w || RIM.h !== h) { const m = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) m[y * w + x] = inside(x, y, w, h) && [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([a, b]) => !inside(x + a, y + b, w, h)) ? 1 : 0; RIM = { w, h, m }; } return RIM.m[j * w + i]; };
const HEAT = ['#2a0f3d', '#5b3fc4', '#ff7ad9', '#f28b38', '#ffc93a'].map(QL.RGB);
export function heat(c, t, cool) {
  const w = Math.round(c.clientWidth / 2), h = Math.round(c.clientHeight / 2); if (!w) return; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } if (still) t = 1;
  const x = c.getContext('2d'), im = x.createImageData(w, h), d = im.data, gl = still ? -99 : (t % 3.5) * 130 - 30;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = N[j & 31][i & 31], v = 1.12 - i / w * 1.75 + Math.sin(j * .21 + t * 3.2) * .1 + Math.sin(i * .11 - t * 4 + j * .16) * .13 + (j / h - .5) * .2 + (n - .5) * .34; let p = HEAT[v > .88 ? 4 : v > .62 ? 3 : v > .36 ? 2 : v > .14 ? 1 : 0]; if (cool && v > .14) p = v > .6 ? [60, 196, 220] : [91, 141, 239]; if (Math.abs(i + j * .7 - gl) < 4 && n > .45) p = [255, 251, 224]; if (rim(i, j, w, h)) p = cool ? [60, 196, 220] : HEAT[4]; const k = (j * w + i) * 4; d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255; }
  x.putImageData(im, 0, 0);
}

/* ---------- pixel shapes for CSS ---------- */
const url = (w, h, f) => { const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; const x = c.getContext('2d'); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const s = f(i, j, N[j & 31][i & 31]); if (s) { x.fillStyle = s; x.fillRect(i * 2, j * 2, 2, 2); } } return `url(${c.toDataURL()})`; };
export const dots = (col, v) => url(32, 32, (x, y, n) => n < v && col);
const pill = h => { const r = h / 2, L = []; for (let y = 0; y < h; y += 2) { const i = Math.round((r - Math.sqrt(Math.max(0, r * r - (r - y - 1) ** 2))) / 2) * 2; L.push([i, y], [i, y + 2]); } return `polygon(${[...L.map(([x, y]) => `${x}px ${y}px`), ...L.reverse().map(([x, y]) => `calc(100% - ${x}px) ${y}px`)].join(',')})`; }; // a pill cut in 2px steps
const css = document.documentElement.style; css.setProperty('--edge', url(32, 48, (x, y, n) => n < y / 48 && '#000')); css.setProperty('--fill', url(32, 80, (x, y, n) => n < Math.min(.62, (y + 1) / 14) && '#000'));  css.setProperty('--fade', url(32, 20, (x, y, n) => n < 1 - (y + 1) / 20 && '#000')); css.setProperty('--shade', url(32, 40, (x, y, n) => n < (y + 1) / 40 * .5 && '#12083452')); { const S = [[255, 79, 163], [255, 90, 90], [255, 122, 58]], hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); css.setProperty('--sunset', url(32, 60, (x, y, n) => { const t = y / 59 * 2, i = Math.min(1, Math.floor(t)); return hex(S[i + (n < t - i ? 1 : 0)]); })); } /* a waiting ritual: pink at the top, red, orange at the bottom, dithered into each other */
css.setProperty('--shades', url(32, 20, (x, y, n) => n < (y + 1) / 20 * .3 && '#1208343a')); /* a softer, shorter shade for rituals that are filled or marked */ css.setProperty('--lite', url(32, 12, (x, y, n) => n < .34 * (1 - y / 12) && '#ffffff30')); /* the cards' own dither, as on the chosen tab: light at the top, deeper toward the ledge */
  const surf = x => Math.round(2 + Math.sin(x / 32 * 2 * Math.PI)); // a calm sea: a one-pixel swell, one per tile (wave length 32)
  css.setProperty('--wave', url(32, 6, (x, y) => y >= surf(x) && '#000')); css.setProperty('--crest', url(32, 6, (x, y) => y === surf(x) && '#f4feff66')); const GL = (a, b) => url(32, 2, (x, y) => (y ? b : a).includes(x) ? '#ffffffd9' : 0); css.setProperty('--glint', GL([2, 3, 11, 20, 26], [7, 15, 16, 29])); css.setProperty('--glint2', GL([3, 12, 20, 21, 27], [7, 16, 24])); // the sun on the water, in two frames that twinkle
  const BUB = [[5, 4, 0], [22, 11, 1], [13, 20, 0], [27, 27, 0]]; css.setProperty('--bubble', url(32, 32, (x, y) => { for (const [bx, by, big] of BUB) { const dx = x - bx, dy = y - by; if (big ? Math.abs(dx) + Math.abs(dy) === 1 : !dx && !dy) return '#ffffff8c'; } return 0; })); // small bubbles rising through the water
  css.setProperty('--streak', url(32, 32, (x, y, n) => { for (const b of [9, 23]) if (y === Math.round(b + Math.sin((x + b * 2) / 32 * 2 * Math.PI) * 1.6) && n < .72) return '#ffffff3d'; return n < .05 ? '#ffffff30' : n > .96 && '#00000024'; })); css.setProperty('--dz-ink', url(32, 32, (x, y, n) => n < .72 && '#0a1446')); [.2, .38, .56, .74].forEach((v, i) => css.setProperty('--bd' + (i + 1), url(32, 32, (x, y, n) => n < v && '#0a0620'))); /* a page's backdrop dissolves in, in four steps */ css.setProperty('--dz-wh', url(32, 32, (x, y, n) => n < .72 && '#ffffff')); { const S = ['....w....', '....w....', '...wyw...', '..wyyyw..', 'wwyyyyyww', '..wyyyw..', '...wyw...', '....w....', '....w....']; css.setProperty('--spark', url(9, 9, (x, y) => ({ w: '#ffffff', y: '#ffe680' })[S[y][x]])); } // the glint at the end of a shine
  css.setProperty('--disc', pill(22)); css.setProperty('--disc24', pill(24)); { const S = ['......w', '.....ww', 'w...ww.', 'ww.ww..', '.www...', '..w....']; css.setProperty('--tick', url(7, 6, (x, y) => S[y][x] === 'w' && '#26d6f2')); css.setProperty('--tickp', url(7, 6, (x, y) => S[y][x] === 'w' && '#ffc2ee')); } { const P = ['#3cc4dc', '#7be0a0', '#ffc93a', '#f28b38', '#ff7ad9', '#a98bff']; css.setProperty('--rbw', url(64, 2, (x, y) => { const u = x / 64 * P.length, i = Math.floor(u), n = N[(y * 11 + 5) & 31][x & 31]; return P[(u - i > n ? i + 1 : i) % P.length]; })); } // the digest bar: the app's colours in a ring, dithered from one to the next
  { // old stone: moss, vines, cracks and grime for a quest left waiting
    const M = ['#24572f', '#3f8a42', '#7cc45a', '#b8ec7a'], tau = Math.PI * 2;
    const tuft = (W, pk, ph) => (x, y, n) => { const h = Math.round(pk * Math.sin(Math.PI * (x + .5) / W) ** .7 + Math.sin(x * 1.7 + ph) * .9), d = y - (10 - h); if (h <= 0 || d < 0) return 0; if (d === 0) return n < .3 ? 0 : n > .7 ? M[3] : M[2]; return d < 2 ? M[2 - (n > .6)] : n < .25 ? M[1] : M[0]; }; /* a tuft of moss, a mound that thins out at both ends; turned for the other three edges */
    [[12, 4], [20, 6], [32, 8]].forEach(([W, pk], i) => { const B = tuft(W, pk, i), T = tuft(W, pk, i + 2), Lf = tuft(W, pk, i + 4), Rt = tuft(W, pk, i + 6); css.setProperty('--tb' + (i + 1), url(W, 10, B)); css.setProperty('--tt' + (i + 1), url(W, 10, (x, y, n) => T(x, 9 - y, n))); css.setProperty('--tl' + (i + 1), url(10, W, (x, y, n) => Lf(y, 9 - x, n))); css.setProperty('--tr' + (i + 1), url(10, W, (x, y, n) => Rt(y, x, n))); });
    const up = (x, y) => { if (y < 2) return 0; const c = 3 + Math.round(Math.sin(y / 40 * tau * 1.2) * 1.4); if (y === 2 && x === c + 1) return '#7cc45a'; if (y === 3 && (x === c || x === c + 1)) return '#2f7a3a'; if (x === c && y > 3) return '#2f7a3a'; for (const [ly, s] of [[8, 1], [15, -1], [22, 1], [29, -1], [35, 1]]) { const lx = c + s * 2; if ((y === ly || y === ly + 1) && (x === lx || x === lx + s)) return y === ly ? '#7cc45a' : '#3f8a42'; } return 0; }; // a sprout that climbs, curled at its tip
    css.setProperty('--vup', url(8, 40, up)); css.setProperty('--vdn', url(8, 40, (x, y) => up(x, 39 - y)));
    css.setProperty('--vine', url(8, 32, (x, y) => { const c = 3 + Math.round(Math.sin(y / 32 * tau) * 1.5); if (x === c) return '#2f7a3a'; for (const [ly, s] of [[4, 1], [12, -1], [20, 1], [28, -1]]) { const lx = c + s * 2; if ((y === ly || y === ly + 1) && (x === lx || x === lx + s)) return y === ly ? '#7cc45a' : '#3f8a42'; } return 0; }));
    css.setProperty('--vinet', url(32, 8, (x, y) => { const c = 1 + Math.round(Math.sin(x / 32 * tau)); if (y === c) return '#2f7a3a'; for (const [dx, len] of [[5, 4], [17, 6], [26, 3]]) { if (x === dx && y > c && y <= c + len) return '#2f7a3a'; if (y === c + len + 1 && (x === dx - 1 || x === dx + 1)) return '#7cc45a'; } return 0; }));
    [.07, .14, .24].forEach((v, L) => css.setProperty('--grime' + (L + 1), url(32, 32, (x, y, n) => n < v && (n < v / 3 ? '#0b2a1a66' : '#2a4a2a40'))));
    const crk = new Set(); { let x = 26, y = 0; for (let i = 0; i < 22; i++) { crk.add(x + ',' + y); y++; x += [0, -1, 1, 0, -1][i % 5]; if (i === 8) { let bx = x, by = y; for (let j = 0; j < 9; j++) { crk.add(bx + ',' + by); bx -= 1; by += j % 3 ? 0 : 1; } } } }
    css.setProperty('--crack', url(40, 30, (x, y) => crk.has(x + ',' + y) ? '#06231acc' : crk.has((x - 1) + ',' + y) ? '#ffffff2e' : 0));
    const SP = (l) => url(32, 32, (x, y) => l.some(([a, b]) => a === x && b === y) ? '#e4ffb8d9' : 0); css.setProperty('--sporea', SP([[5, 20], [18, 9], [27, 25]])); css.setProperty('--sporeb', SP([[6, 18], [17, 11], [26, 23], [12, 28]])); // spores that drift up a pixel, in two frames
  }
  css.setProperty('--edge2', url(32, 48, (x, y, n) => n < 1 - y / 48 && '#000')); css.setProperty('--pill', pill(68)); css.setProperty('--glow', url(112, 75, (x, y, n) => { const a = 1 - Math.hypot((x - 55.5) / 50, (y - 56) / (y < 56 ? 46 : 19)); return n < Math.min(.7, a * 1.9) && '#000'; })); /* a dithered pool behind the day's pile */ css.setProperty('--pill-in', pill(60));
let vars = []; export function dress(kind, S) { // the coin and the colours in use
  coin = coinSheet(kind, 11); big = coinSheet(kind); QL.kind = kind; INK = S.ink.map(QL.RGB); BAR = S.bar.map(QL.RGB); vars.forEach(k => css.removeProperty(k)); vars = Object.keys(S.css); vars.forEach(k => css.setProperty(k, S.css[k]));
  css.setProperty('--tri', url(32, 32, (x, y) => { const n = N[(y + 11) & 31][(x + 5) & 31]; return S.tri[n < .36 ? 0 : n < .68 ? 1 : 2]; })); css.setProperty('--mist', url(32, 32, (x, y, n) => (n < .18 ? S.mist[0] : n > .9 ? S.mist[1] : 0))); $('meta[name=theme-color]')?.setAttribute('content', S.bar[0]);
}
dress('peng', QL.SCHEMES.arcade);
