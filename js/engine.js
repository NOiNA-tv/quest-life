// Quest Life – drawing engine: skyline scene, dithering, coin, coin pile, splash. No dependencies.
const QL = {};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/* ---------- palettes: each time of day is a ramp, dark to light, plus one accent ---------- */
QL.PALETTES = {
  wide: { name: 'מותג מורחב', morning: ['#0b4a5a', '#1f9e9a', '#7fd6e0', '#ffd9c2', '#fff4e2', '#f28b38'], noon: ['#0b6d7e', '#3cc4dc', '#8fdfec', '#cdf2f7', '#ffffff', '#e3b324'], evening: ['#2b2a5e', '#8f6ee8', '#ec5f8b', '#ffab7a', '#ffe3b0', '#fff6d8'], night: ['#041418', '#0b2f4a', '#1d5a78', '#3cc4dc', '#d7f2f7', '#ffd84d'] },
  cyan: { name: 'ציאן בלבד', morning: ['#06343e', '#0b6d7e', '#3cc4dc', '#a9e7f1', '#effbfd', '#ffffff'], noon: ['#0b6d7e', '#2aa9c2', '#6fd9ec', '#b9edf5', '#f6fdfe', '#ffffff'], evening: ['#06343e', '#0b5364', '#1f8ea4', '#3cc4dc', '#a9e7f1', '#f3fcfd'], night: ['#020d10', '#06343e', '#0b6d7e', '#3cc4dc', '#d7f2f7', '#ffffff'] },
  arcade: { name: 'ארקייד', morning: ['#3b1a5a', '#5b8def', '#3cc4dc', '#ffd1e8', '#fff7c9', '#ec5f8b'], noon: ['#1d3fa8', '#5b8def', '#3cc4dc', '#a6f3e4', '#fbfff0', '#f28b38'], evening: ['#1c0f3d', '#6a2fb5', '#d16bd4', '#ff7a6b', '#ffd84d', '#fff6d8'], night: ['#0a0620', '#2a1a66', '#5b3fc4', '#3cc4dc', '#c9fbff', '#ff7ad9'] },
  pastel: { name: 'פסטל רגוע', morning: ['#4f7f8c', '#8cc9cf', '#bfe6ea', '#fbe3d6', '#fff8f0', '#f6a871'], noon: ['#4b93a3', '#86d3e0', '#b9e8f0', '#def5f8', '#ffffff', '#f2cf63'], evening: ['#4a4878', '#8d7fc4', '#dc93b4', '#f9c1a6', '#ffecd0', '#fffaf0'], night: ['#0d2830', '#1b4356', '#346c82', '#74bccb', '#dcf3f6', '#ffe48a'] },
  handheld: { name: 'קונסולה', morning: ['#0f380f', '#306230', '#8bac0f', '#c4d65a', '#eef5c0', '#306230'], noon: ['#205020', '#4f8a2a', '#9bbc0f', '#cfe06a', '#f6fad8', '#306230'], evening: ['#0a2a0a', '#1f4a1f', '#4a7a24', '#9bbc0f', '#e0ec90', '#f6fad8'], night: ['#061806', '#0f380f', '#306230', '#8bac0f', '#e6f2a8', '#f6fad8'] },
  redscope: { name: 'תלת־אדום', morning: ['#140000', '#4a0505', '#a3100f', '#ff3b2f', '#ffc2b8', '#ffe8e2'], noon: ['#200202', '#5e0808', '#c4160f', '#ff5a4a', '#ffd6cf', '#fff2ee'], evening: ['#0e0000', '#3a0404', '#8a0d0b', '#ff3b2f', '#ff9a8a', '#ffe0d8'], night: ['#080000', '#2a0303', '#6e100d', '#d8241a', '#ff9a8a', '#ffe0d8'] },
  bubble: { name: 'מסטיק', morning: ['#5a1f4a', '#c74b9b', '#ff9bd2', '#bff5e3', '#fff4fa', '#3ad6a8'], noon: ['#7a2a64', '#e070b8', '#ffb8de', '#c9fbe9', '#ffffff', '#2fc79a'], evening: ['#3b1440', '#9a3a8a', '#ff7ac0', '#8ff0d0', '#fff0f8', '#ffe066'], night: ['#1a0a24', '#4a1a5a', '#a33f9a', '#5fe6c0', '#ffe0f2', '#ff9bd2'] },
  amber: { name: 'מסוף ענבר', morning: ['#1a0c00', '#5a3200', '#b06a00', '#ffb000', '#ffe4a8', '#fff6e0'], noon: ['#241200', '#6e3e00', '#c47f00', '#ffc23a', '#fff0c8', '#ffffff'], evening: ['#140a00', '#4a2a00', '#a86400', '#ffb000', '#ffe0a0', '#fff6e0'], night: ['#0a0500', '#2a1800', '#7a4800', '#e89a00', '#ffd27a', '#fff2d0'] },
  grape: { name: 'ענבים וליים', morning: ['#2a0f4a', '#5b2a9a', '#9a6ae0', '#d6f57a', '#f6ffe0', '#ff8a3d'], noon: ['#3a1a6a', '#6f3fc4', '#b08cf0', '#dcff8a', '#ffffff', '#ff8a3d'], evening: ['#1c0a38', '#4a1f88', '#8a4fd0', '#b8f04a', '#f0ffd0', '#ffd84d'], night: ['#0c0420', '#2a1060', '#5b2fb0', '#a8e63a', '#eaffc0', '#ff8a3d'] },
  onebit: { name: '1-ביט', morning: ['#06343e', '#a9e7f1', '#a9e7f1'], noon: ['#0b6d7e', '#e9fbfe', '#e9fbfe'], evening: ['#06343e', '#3cc4dc', '#3cc4dc'], night: ['#041418', '#3cc4dc', '#3cc4dc'] },
};
/* a scheme dresses the whole app: the scene's ramp, the CSS variables, the tab marker, the wipe, the filling and the mist */
QL.SCHEMES = {
  arcade: { pal: 'arcade', css: {}, bar: ['#3cc4dc', '#5b8def', '#a6f3e4', '#ff7ad9', '#5b3fc4'], ink: ['#ff7ad9', '#3cc4dc', '#5b3fc4', '#2a1a66'], tri: ['#ff7ad9', '#ffc93a', '#3cc4dc'], mist: ['#5b3fc4', '#a1418f'] },
  pastel: { pal: 'pastel', css: { '--bg': 'light-dark(#fffaf6,#1f2038)', '--soft': 'light-dark(#fbe3d6,#2e3052)', '--card': 'light-dark(#fffaf6,#1f2038)', '--ink': 'light-dark(#34335a,#f3eef8)', '--mute': 'light-dark(#625f88,#bdb7da)', '--line': 'light-dark(#e2b8a4,#565a8c)', '--cy': '#9edbe4', '--deep': '#3d3b68', '--link': 'light-dark(#5a4fa0,#bfe6ea)', '--d0': '#23223f', '--d1': '#35335c', '--d2': '#45427a', '--d3': '#56529a', '--d4': '#7268b8', '--a1': '#bfe6ea', '--a2': '#d8d2ee' }, bar: ['#9edbe4', '#b9b0ea', '#e6f8fa', '#dc93b4', '#8d7fc4'], ink: ['#f9c1a6', '#9edbe4', '#8d7fc4', '#4a4878'], tri: ['#f3b3cd', '#f7d98a', '#9edbe4'], mist: ['#7268b8', '#a86f95'] },
  handheld: { pal: 'handheld', css: { '--bg': 'light-dark(#f6fad8,#10240f)', '--soft': 'light-dark(#dbe8a0,#1d3d1a)', '--card': 'light-dark(#f6fad8,#10240f)', '--ink': 'light-dark(#0f380f,#e9f4c8)', '--mute': 'light-dark(#3f5f2a,#a9c487)', '--line': 'light-dark(#9db455,#42703a)', '--cy': '#9bbc0f', '--deep': '#0f380f', '--link': 'light-dark(#306230,#b5d94a)', '--d0': '#071a07', '--d1': '#0f300f', '--d2': '#1f4a1f', '--d3': '#2a5a2a', '--d4': '#3f7436', '--a1': '#cfe06a', '--a2': '#bdd39a' }, bar: ['#9bbc0f', '#6f9a1f', '#e6f2a8', '#cfe06a', '#306230'], ink: ['#e0ec90', '#9bbc0f', '#306230', '#0f380f'], tri: ['#6f9a1f', '#e0ec90', '#9bbc0f'], mist: ['#306230', '#6f9a1f'] },
  redscope: { pal: 'redscope', css: { '--bg': 'light-dark(#fff1ef,#0e0202)', '--soft': 'light-dark(#ffd3cc,#2a0606)', '--card': 'light-dark(#fff1ef,#0e0202)', '--ink': 'light-dark(#3a0505,#ffe6e1)', '--mute': 'light-dark(#8a2a22,#e09a90)', '--line': 'light-dark(#e88a7c,#6a1610)', '--cy': '#ff5a4a', '--deep': '#2a0303', '--link': 'light-dark(#a3100f,#ff9a8a)', '--d0': '#0a0000', '--d1': '#1f0404', '--d2': '#3a0707', '--d3': '#4f0b0a', '--d4': '#6e100d', '--a1': '#ff9a8a', '--a2': '#e8b3ab' }, bar: ['#ff3b2f', '#c4160f', '#ffe0d8', '#ff9a8a', '#6e100d'], ink: ['#ff9a8a', '#ff3b2f', '#6e100d', '#2a0303'], tri: ['#c4160f', '#ffe0d8', '#ff3b2f'], mist: ['#6e100d', '#c4160f'] },
  bubble: { pal: 'bubble', css: { '--bg': 'light-dark(#fff5fa,#1e0c22)', '--soft': 'light-dark(#ffd9ec,#3a1840)', '--card': 'light-dark(#fff5fa,#1e0c22)', '--ink': 'light-dark(#4a1240,#ffeef8)', '--mute': 'light-dark(#9a4a86,#d9a8cc)', '--line': 'light-dark(#f2a6cf,#7a3a72)', '--cy': '#7ff0cf', '--deep': '#3b1440', '--link': 'light-dark(#b0307e,#9ff5dc)', '--d0': '#14061a', '--d1': '#2a0f30', '--d2': '#3e1846', '--d3': '#4e1f58', '--d4': '#6a2a74', '--a1': '#ffb8de', '--a2': '#e9c3dc' }, bar: ['#ff7ac0', '#7ff0cf', '#fff0f8', '#ffb8de', '#9a3a8a'], ink: ['#ffb8de', '#ff7ac0', '#9a3a8a', '#3b1440'], tri: ['#7ff0cf', '#fff0f8', '#ff7ac0'], mist: ['#9a3a8a', '#ff7ac0'] },
  amber: { pal: 'amber', css: { '--bg': 'light-dark(#fff8ec,#120a02)', '--soft': 'light-dark(#ffe5b8,#2a1a06)', '--card': 'light-dark(#fff8ec,#120a02)', '--ink': 'light-dark(#3a2200,#ffe6b8)', '--mute': 'light-dark(#8a5a12,#d9b070)', '--line': 'light-dark(#e8b060,#6a4410)', '--cy': '#ffb000', '--deep': '#2a1800', '--link': 'light-dark(#9a5a00,#ffcf6a)', '--d0': '#0c0600', '--d1': '#1f1204', '--d2': '#33200a', '--d3': '#43290c', '--d4': '#5e3a10', '--a1': '#ffd27a', '--a2': '#e8c690' }, bar: ['#ffb000', '#c47f00', '#fff2d0', '#ffd27a', '#5e3a10'], ink: ['#ffd27a', '#ffb000', '#5e3a10', '#2a1800'], tri: ['#c47f00', '#fff2d0', '#ffb000'], mist: ['#5e3a10', '#c47f00'] },
  grape: { pal: 'grape', css: { '--bg': 'light-dark(#faf6ff,#120a22)', '--soft': 'light-dark(#e6dcff,#271846)', '--card': 'light-dark(#faf6ff,#120a22)', '--ink': 'light-dark(#2a1050,#f2ecff)', '--mute': 'light-dark(#6a4aa0,#bcaee0)', '--line': 'light-dark(#b8a0ec,#4a3480)', '--cy': '#b8f04a', '--deep': '#1c0a38', '--link': 'light-dark(#5b2fb0,#d6f57a)', '--d0': '#0a0418', '--d1': '#1a0c34', '--d2': '#28154c', '--d3': '#331c5e', '--d4': '#45287a', '--a1': '#d6f57a', '--a2': '#c8bde6' }, bar: ['#b8f04a', '#8a4fd0', '#f6ffe0', '#d6f57a', '#4a1f88'], ink: ['#d6f57a', '#b8f04a', '#4a1f88', '#1c0a38'], tri: ['#8a4fd0', '#f6ffe0', '#b8f04a'], mist: ['#4a1f88', '#8a4fd0'] },
  cyan: { pal: 'cyan', css: { '--bg': 'light-dark(#f3fcfd,#05181d)', '--soft': 'light-dark(#c9edf4,#0c2f39)', '--card': 'light-dark(#f3fcfd,#05181d)', '--line': 'light-dark(#7fc3d1,#1f6272)', '--d0': '#03141a', '--d1': '#06303a', '--d2': '#0b4452', '--d3': '#0b5364', '--d4': '#0b6d7e', '--a1': '#a9e7f1', '--a2': '#b4dbe3' }, bar: ['#3cc4dc', '#1c9db8', '#effbfd', '#a9e7f1', '#0b6d7e'], ink: ['#a9e7f1', '#3cc4dc', '#0b6d7e', '#06343e'], tri: ['#7fdcec', '#e2f9fd', '#3cc4dc'], mist: ['#0b6d7e', '#1c9db8'] },
};
const HEAT = ['#7a3b1c', '#d0702f', '#f2a65a', '#ffd9a0', '#fff1d0', '#e8492b'];
QL.TIMES = {
  morning: { name: 'בוקר', sky: [.62, .98], far: .58, mid: .36, front: .08, orb: [.2, .57], ink: 0 },
  noon: { name: 'צהריים', sky: [.52, .95], far: .6, mid: .34, front: .06, orb: [.5, .31], ink: 0 },
  evening: { name: 'לפנות ערב', sky: [.06, .95], far: .42, mid: .2, front: 0, orb: [.45, .69], ink: 1, lit: .45 },
  night: { name: 'לילה', sky: [.08, .5], far: .17, mid: .07, front: 0, orb: [.5, .3], ink: 1, lit: 1 },
};
QL.WEATHER = { sun: 'בהיר', cloud: 'מעונן', rain: 'גשם עדין', storm: 'סופה', snow: 'שלג', heat: 'שרב' };
QL.DITHERS = { bayer2: 'באייר 2×2', bayer4: 'באייר 4×4', bayer8: 'באייר 8×8', blue: 'רעש כחול', halftone: 'האלפטון', lines: 'פסים (CRT)', hatch: 'הצלבה', floyd: 'פלויד-סטיינברג', atkinson: 'אטקינסון', none: 'בלי דיתר' };

/* ---------- thresholds ---------- */
const bayer = n => { let m = [[0]]; while (m.length < n) { const k = m.length, r = Array.from({ length: 2 * k }, () => []); for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) { const v = 4 * m[y][x]; r[y][x] = v; r[y][x + k] = v + 2; r[y + k][x] = v + 3; r[y + k][x + k] = v + 1; } m = r; } return m.map(r => r.map(v => (v + .5) / (n * n))); };
const tile = (n, f) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => f(x, y)));
const blue = () => { // fill the emptiest cell next, on a torus: the fill order is the threshold
  const n = 32, e = new Float32Array(n * n), m = tile(n, () => 0); let seed = 7;
  for (let i = 0; i < n * n; i++) e[i] = (seed = seed * 16807 % 2147483647) / 2147483647 * .01;
  for (let k = 0; k < n * n; k++) {
    let b = 0; for (let i = 1; i < n * n; i++) if (e[i] < e[b]) b = i;
    const bx = b % n, by = b / n | 0; m[by][bx] = (k + .5) / (n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let dx = Math.abs(x - bx), dy = Math.abs(y - by); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); e[y * n + x] += Math.exp(-(dx * dx + dy * dy) / 4.5); }
    e[b] = 1e9;
  } return m;
};
const tri = (v, p) => Math.abs(((v % p) + p) % p / p * 2 - 1);
const TH = { bayer2: bayer(2), bayer4: bayer(4), bayer8: bayer(8), blue: blue(),
  halftone: tile(6, (x, y) => clamp(.5 + .25 * (Math.cos((x + y) * Math.PI / 3) + Math.cos((x - y) * Math.PI / 3)), .03, .97)),
  lines: tile(4, (x, y) => [.15, .45, .85, .6][y]), hatch: tile(8, (x, y) => clamp(Math.min(tri(x + y, 8), tri(x - y, 4) + .25), .04, .96)), none: [[.5]] };
QL.TH = TH;

const ramp = (cols, n) => Array.from({ length: n }, (_, i) => { const p = i / (n - 1) * (cols.length - 1), k = Math.min(cols.length - 2, Math.floor(p)); return mix(hex(cols[k]), hex(cols[k + 1]), p - k); });
QL.colorsOf = (S) => { let c = QL.PALETTES[S.palette][S.time]; if (S.weather === 'heat' && !QL.TIMES[S.time].ink && S.palette !== 'cyan' && S.palette !== 'handheld' && S.palette !== 'onebit') c = HEAT; return { ramp: ramp(c.slice(0, -1), S.palette === 'onebit' ? 2 : S.colors), acc: hex(c.at(-1)) }; };

/* red channel = tone along the ramp, green channel = how much accent */
function dither(src, w, h, S, calmTo = 0) {
  const d = src.data, { ramp: pal, acc } = QL.colorsOf(S), N = pal.length - 1, diff = S.dither === 'floyd' || S.dither === 'atkinson';
  const M = TH[S.dither] || TH.bayer4, n = M.length, s = S.dither === 'none' ? 0 : S.strength;
  const put = (i, c) => { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; };
  const tone = i => clamp((d[i] / 255 - .5) * S.contrast + .5);
  const buf = diff ? new Float32Array(w * h) : null; if (diff) for (let i = 0; i < w * h; i++) buf[i] = tone(i * 4) * N;
  for (let y = 0; y < h; y++) {
    const quiet = y < h * calmTo ? 1 - S.calm * (1 - y / (h * calmTo)) : 1, row = M[y % n];
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, th = row[x % n], a = d[i + 1] / 255; let k;
      if (diff) {
        const v = buf[y * w + x]; k = clamp(Math.round(v), 0, N); const e = (v - k) * s * quiet, j = y * w + x;
        const add = (dx, dy, f) => { if (x + dx >= 0 && x + dx < w && y + dy < h) buf[j + dy * w + dx] += e * f; };
        if (S.dither === 'floyd') { add(1, 0, 7 / 16); add(-1, 1, 3 / 16); add(0, 1, 5 / 16); add(1, 1, 1 / 16); }
        else { add(1, 0, .125); add(2, 0, .125); add(-1, 1, .125); add(0, 1, .125); add(1, 1, .125); add(0, 2, .125); }
      } else k = clamp(Math.floor(tone(i) * N + .5 + (th - .5) * s * quiet * .999), 0, N);
      put(i, a > .5 + (th - .5) * s * .96 ? acc : pal[k]);
    }
  }
  return src;
}

QL.PLACES = { givatayim: 'גבעתיים', coast: 'עיר חוף', metro: 'כרך', mountain: 'הרים', desert: 'מדבר', village: 'עיירה' };
/* ---------- the scene: Givatayim from the Kozlovsky hill (stylised), or a generated place ---------- */
let seedv = 1; const rnd = () => (seedv = seedv * 16807 % 2147483647) / 2147483647;
function scene(g, w, h, t, S, ground = .8) {
  const T = QL.TIMES[S.time], W = S.weather, u = w / 100, G = h * ground, wet = W === 'rain' || W === 'storm', grey = W === 'cloud' ? .35 : wet || W === 'snow' ? .55 : 0;
  const c = (tone, a = 0, o = 1) => `rgba(${clamp(tone) * 255 | 0},${a * 255 | 0},0,${o})`;
  const B = (x, y, ww, hh, tone, a = 0, o = 1) => { g.fillStyle = c(tone, a, o); g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(ww)), Math.max(1, Math.round(hh))); };
  const path = (pts, tone) => { g.fillStyle = c(tone); g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill(); };
  const disc = (x, y, r, tone, a = 0, o = 1) => { g.fillStyle = c(tone, a, o); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const flash = W === 'storm' && (t % 5 < .12 || (t % 5 > .22 && t % 5 < .3));
  const avg = (T.sky[0] + T.sky[1]) / 2 * (T.ink ? .7 : .95), s0 = lerp(T.sky[0], T.ink ? T.sky[0] : avg, grey), s1 = lerp(T.sky[1], avg, grey);
  // sky; the calm setting keeps the upper part, behind the text, even
  const sk = g.createLinearGradient(0, 0, 0, G); sk.addColorStop(0, c(s0 + (flash ? .3 : 0))); sk.addColorStop(.42, c(lerp(s0, s1, .42 - .3 * S.calm) + (flash ? .3 : 0))); sk.addColorStop(1, c(s1)); g.fillStyle = sk; g.fillRect(0, 0, w, h);
  seedv = 11;
  if (T.ink) for (let i = 0; i < 46; i++) { const x = rnd() * w, y = rnd() * G * .75, p = rnd() * 6; if (grey < .5 && (S.time === 'night' || y < G * .3)) B(x, y, 1, 1, .45 + .5 * (Math.sin(t * 1.6 + p) * .5 + .5)); }
  // sun or moon
  if (S.sky === 'deep') { // the deep: the surface far above, rays, bubbles rising, fish and a whale passing
    const wg = g.createLinearGradient(0, 0, 0, G); wg.addColorStop(0, c(.66)); wg.addColorStop(.5, c(.36)); wg.addColorStop(1, c(.14)); g.fillStyle = wg; g.fillRect(0, 0, w, G);
    for (let k = 0; k < 5; k++) { const x0 = (k * 23 + 4 + Math.sin(t * .3 + k) * 4) * u; g.fillStyle = c(.95, 0, .16 + .1 * Math.sin(t * .8 + k * 2)); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + 7 * u, 0); g.lineTo(x0 + 24 * u, G); g.lineTo(x0 + 11 * u, G); g.fill(); }
    for (let x = 0; x < w; x += 2) B(x, Math.round((2.2 + Math.sin(x / u * .25 + t * 1.4) * 1.2) * u), 2, Math.max(1, u * .6), .9, 0, .9);
    const wx = ((t * 2.2) % 170 - 35) * u, wy = G * .24; g.fillStyle = c(.05, 0, .8); g.beginPath(); g.ellipse(wx, wy, 15 * u, 4.2 * u, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(wx - 13 * u, wy); g.lineTo(wx - 21 * u, wy - (4 + Math.sin(t * 1.6) * 1.5) * u); g.lineTo(wx - 20 * u, wy + 3 * u); g.fill();
    for (let i = 0; i < 3; i++) { const dir = i % 2 ? 1 : -1, sp = 5 + i * 2.5, x = dir > 0 ? ((t * sp + i * 40) % 140 - 20) * u : (120 - (t * sp + i * 40) % 140) * u, y = G * (.42 + i * .15) + Math.sin(t * 1.5 + i) * 2 * u, s = (2.4 - i * .4) * u, fl = Math.sin(t * 10 + i) > 0 ? .3 : -.3, a = i === 0 ? .95 : 0;
      disc(x, y, s, .85 - i * .1, a); g.fillStyle = c(.85 - i * .1, a); g.beginPath(); g.moveTo(x - dir * s * .7, y); g.lineTo(x - dir * s * 2.2, y - s * (.8 + fl)); g.lineTo(x - dir * s * 2.2, y + s * (.8 - fl)); g.fill(); B(x + dir * s * .45, y - s * .3, 1, 1, .05); }
    seedv = 21; for (let i = 0; i < 26; i++) { const x = rnd() * w, sp = 4 + rnd() * 6, p = rnd() * G, big = rnd() < .25, y = G - ((t * sp * u + p) % G), wob = Math.sin(t * 2 + i) * u; if (big) { g.strokeStyle = c(.95, 0, .85); g.lineWidth = 1; g.beginPath(); g.arc(x + wob, y, 1.5 * u, 0, 7); g.stroke(); } else B(x + wob, y, Math.max(1, .8 * u), Math.max(1, .8 * u), .92, 0, .85); }
  }
  if (S.sky === 'rainbow') [[.3, 36, 0], [.76, 24, 3.4]].forEach(([cx, R, d]) => { // rainbows that draw themselves, one after another
    const q = ((t + d) % 7) / 7, grow = Math.min(1, q * 2.4), fade = q > .82 ? 1 - (q - .82) / .18 : 1, a1 = Math.PI * (1 + grow);
    [[.99, 1], [.9, 0], [.76, 0], [.62, 0], [.48, 0], [.34, 0]].forEach(([tn, ac], i) => { g.strokeStyle = c(tn, ac, fade); g.lineWidth = Math.max(1, 2.2 * u); g.beginPath(); g.arc(cx * w, G, (R - i * 2.2) * u, Math.PI, a1); g.stroke(); });
    if (grow < 1) { const ex = cx * w + Math.cos(a1) * (R - 5) * u, ey = G + Math.sin(a1) * (R - 5) * u; B(ex - 3 * u, ey, 7 * u, 1, 1, 1); B(ex, ey - 3 * u, 1, 7 * u, 1, 1); } });
  if (S.sky === 'fireworks') for (let i = 0; i < 4; i++) { // rockets climb and open, in turns
    const P = 2.6 + i * .37, q = ((t + i * 1.3) % P) / P, n = Math.floor((t + i * 1.3) / P), x = (14 + ((n * 37 + i * 23) % 72)) * u, top = G * (.16 + ((n * 13 + i * 7) % 30) / 100);
    if (q < .32) { const y = G - (G - top) * (q / .32); B(x, y, 1, Math.max(1, 2 * u), 1); B(x, y + 2.5 * u, 1, 1, .6); }
    else { const e = (q - .32) / .68, r = Math.sqrt(e) * 17 * u, fade = 1 - e, z = Math.max(1, u * 1.3 * fade + 1); if (e < .12) disc(x, top, 5 * u * (1 - e * 8), 1, 1, .8);
      for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2 + n, px = x + Math.cos(an) * r, py = top + Math.sin(an) * r + e * e * 7 * u; B(px, py, z, z, .7 + .3 * fade, (k + i) % 2 ? .95 : 0, fade); if (e < .45) B(px - Math.cos(an) * 2.5 * u, py - Math.sin(an) * 2.5 * u, 1, 1, .95, 0, fade); } } }
  if (S.sky === 'meteors') for (let i = 0; i < 13; i++) { // a shower of falling stars
    const P = 1.7 + i * .23, q = ((t + i * .61) % P) / P, n = Math.floor((t + i * .61) / P); if (q > .6) continue; const e = q / .6, x = (30 + ((n * 41 + i * 29) % 90) - e * 30) * u, y = G * (.05 + ((n * 17 + i * 11) % 40) / 100) + e * 18 * u;
    for (let j = 0; j < 10; j++) B(x + j * 1.5 * u, y - j * .9 * u, Math.max(1, 1.4 * u * (1 - j / 10)), 1, 1 - j * .07, j < 2 ? 1 : 0, (1 - e * .6) * (1 - j / 11)); }
  if (S.sky === 'aurora') for (let k = 0; k < 3; k++) for (let x = 0; x < w; x += 2) { // curtains of light, brightest at the hem
    const q = x / u, y = h * (.34 + k * .1) + (Math.sin(q * .07 + t * .22 + k * 2) * 7 + Math.sin(q * .19 - t * .3 + k) * 2.5) * u, l = (16 + 7 * Math.sin(q * .13 + t * .5 + k * 3)) * u, f = .5 + .5 * Math.sin(q * .045 - t * .18 + k * 2.4);
    for (let j = 0; j < 6; j++) B(x, y - l * (j + 1) / 6, 2, l / 6 + 1, j < 4 ? .68 : .55, k === 1 && j > 2 ? .9 : 0, f * (.75 - j * .11)); }
  if (S.sky === 'space') { const px = w * .47, py = h * .5, r = 10.5 * u, ring = (a, b) => { g.strokeStyle = c(.95, 1); g.lineWidth = Math.max(1, 1.5 * u); g.beginPath(); g.ellipse(px, py, r * 1.75, r * .42, -.32, a, b); g.stroke(); };
    for (let i = 0; i < 70; i++) { const x = rnd() * w, y = rnd() * G, p = rnd() * 6, z = Math.sin(t * 1.2 + p); B(x, y, 1, 1, .5 + .4 * z); if (i % 14 === 0 && z > .5) { B(x - 1, y, 3, 1, .9); B(x, y - 1, 1, 3, .9); } }
    ring(Math.PI, 2 * Math.PI); const gp = g.createLinearGradient(px - r, py - r, px + r, py + r); gp.addColorStop(0, c(1)); gp.addColorStop(.5, c(.66)); gp.addColorStop(1, c(.2)); g.fillStyle = gp; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
    g.save(); g.clip(); [-.5, .05, .5].forEach((v, i) => { g.fillStyle = c(.35, 0, .5); g.fillRect(px - r, py + (v + Math.sin(t * .2 + i) * .04) * r, r * 2, r * .16); }); g.restore(); ring(0, Math.PI);
    const a = t * .35, mx = px + Math.cos(a) * r * 2.5, my = py + Math.sin(a) * r * .9; if (Math.sin(a) > -.3 || Math.abs(Math.cos(a)) > .45) disc(mx, my, 2 * u, .9); const m = t % 6; if (m < .9) for (let i = 0; i < 9; i++) B((86 - m * 70 + i * 2.2) * u, h * .1 + (m * 34 - i * 1.1) * u, 1.6 * u, 1, 1 - i * .08, i < 2 ? 1 : 0); }
  else if (!wet && W !== 'snow' && S.sky !== 'deep') {
    const r = (S.time === 'evening' ? 10 : W === 'heat' ? 9 : 6.5) * u, ox = T.orb[0] * w, oy = T.orb[1] * h, gl = g.createRadialGradient(ox, oy, r * .6, ox, oy, r * 3.2 * (1 + .06 * Math.sin(t * 1.3)));
    if (S.time === 'night') { disc(ox, oy, r, 1); disc(ox - r * .42, oy - r * .2, r * .85, lerp(s0, s1, .55)); }
    else { const o = W === 'cloud' ? .25 : W === 'heat' ? .75 : .5; gl.addColorStop(0, c(1, o)); gl.addColorStop(1, c(s1, 0, 0)); g.fillStyle = gl; g.fillRect(0, 0, w, G); disc(ox, oy, r, 1, W === 'cloud' ? .6 : 1); }
  }
  // clouds drift and wrap around
  const cl = S.sky === 'deep' ? 0 : W === 'sun' || W === 'heat' ? 2 : 7; seedv = 5;
  for (let i = 0; i < cl; i++) { const z = .6 + rnd() * .9, x = ((rnd() * 130 + t * (1.2 + rnd()) * (W === 'storm' ? 4 : 1)) % 135 - 18) * u, y = (cl > 2 ? .1 + rnd() * .5 : .42 + rnd() * .14) * h, tn = T.ink ? s0 + .14 : wet ? s0 - .12 : 1;
    [[0, 0, 5], [5, -2.4, 6], [11, -1, 5], [16, .6, 3.4]].forEach(([dx, dy, r]) => disc(x + dx * u * z, y + dy * u * z, r * u * z, tn, 0, .8)); B(x - 4 * u * z, y + 2 * u * z, 24 * u * z, 2.4 * u * z, tn - .12, 0, .7); }
  if (W === 'storm' && t % 5 < .3) { g.strokeStyle = c(1, 1); g.lineWidth = Math.max(1, u * .9); g.beginPath(); let x = (25 + (t / 5 | 0) * 37 % 60) * u, y = h * .3; g.moveTo(x, y); while (y < G - 18 * u) { x += (rnd() - .5) * 9 * u; y += 5 * u; g.lineTo(x, y); } g.stroke(); }
  // birds by day, a blinking plane at night
  if (!T.ink && !wet) for (let i = 0; i < 4; i++) { const x = ((t * 5 + i * 5) % 130 - 12) * u, y = h * .53 + (i % 2 * 3 + Math.sin(t + i) * 1.4) * u, f = Math.sin(t * 9 + i) > 0 ? -1 : 1; B(x, y, 1.2 * u, 1, .05); B(x - u, y + f, 1.1 * u, 1, .05); B(x + 1.1 * u, y + f, 1.1 * u, 1, .05); }
  if (S.time === 'night' && !wet && S.sky !== 'deep') { const x = (110 - t * 4 % 130) * u, y = h * .5; B(x, y, 2.4 * u, 1, .8); if (t % 1 < .25) B(x + u, y - 1, 1, 1, 1, 1); }
  // windows that switch on and off, slowly
  const wins = (x, y, ww, hh, sx, sy, tone, id) => { for (let j = 0, yy = y; yy < y + hh - 1; yy += sy, j++) for (let i = 0, xx = x; xx < x + ww - .6; xx += sx, i++) { const r = Math.abs(Math.sin(id * 12.9 + i * 78.2 + j * 37.7) * 43758.5) % 1, on = T.lit && r < .5 * T.lit && Math.sin(t * .35 + r * 60) > -.75; B(xx, yy, Math.max(1, sx * .5), Math.max(1, sy * .5), on ? 1 : tone, on ? 1 : 0); } };
  const snow = (x, y, ww) => W === 'snow' && B(x, y - Math.max(1, .7 * u), ww, Math.max(1, .9 * u), 1);
  const F = T.far, tower = (x, ww, hh, id, kind) => {
    x *= u; ww *= u; hh *= u; const y = G - hh;
    if (kind === 'round') { const gr = g.createLinearGradient(x, 0, x + ww, 0); gr.addColorStop(0, c(F - .12)); gr.addColorStop(.35, c(F + .16)); gr.addColorStop(1, c(F - .2)); g.fillStyle = gr; g.fillRect(Math.round(x), y, Math.round(ww), hh); }
    else if (kind === 'tri') { B(x, y, ww * .6, hh, F + .08); B(x + ww * .6, y, ww * .4, hh, F - .18); }
    else { B(x, y, ww, hh, F); B(x + ww * .72, y, ww * .28, hh, F - .14); }
    wins(x + .8 * u, y + 2 * u, ww - 1.2 * u, hh - 3 * u, 1.9 * u, 2.1 * u, F - .1, id); snow(x, y, ww); return y; };

  function generate(kind) { // the same seed always draws the same place
    let q = (S.seed || 1) % 2147483646 + 1; const R = (a, b) => a + (b - a) * ((q = q * 16807 % 2147483647) / 2147483647); R(0, 1);
    const ridge = (base, amp, tone, cap) => { const n = 5 + Math.floor(R(0, 3)), pts = [[-5, 0]]; for (let i = 0; i < n; i++) { const x = (i + .5) * 110 / n - 5 + R(-4, 4), hh = base + R(0, amp); pts.push([x, hh]); pts.push([x + 55 / n, base * R(.35, .6)]); } pts.push([108, 0]);
      path(pts.map(([x, y]) => [x * u, G - y * u]), tone); for (let i = 1; i < pts.length - 1; i += 2) { const [x, y] = pts[i], [x2, y2] = pts[i + 1], f = .45; path([[x * u, G - y * u], [lerp(x, x2, f) * u, G - lerp(y, y2, f) * u], [(x + 1) * u, G - (y - 9) * u]], tone - .1); if (cap || W === 'snow') path([[x * u, G - y * u], [(x - 3) * u, G - (y - 5) * u], [(x - 1) * u, G - (y - 4) * u], [(x + .6) * u, G - (y - 6) * u], [(x + 3) * u, G - (y - 4.6) * u]], 1); } };
    const house = (x, ww, hh, tone, id, roof) => { const X = x * u, Y = G - hh * u, v = ww * u; B(X, Y, v, hh * u + 3 * u, tone); B(X + v * .7, Y, v * .3, hh * u + 3 * u, tone - .08); wins(X + u, Y + 1.5 * u, v - 1.6 * u, hh * u - u, 2.5 * u, 2.8 * u, tone - .16, id); if (roof === 'gable') { path([[X - u, Y], [X + v / 2, Y - v * .55], [X + v + u, Y]], tone - .2); } if (roof === 'dome') { g.fillStyle = c(tone + .1); g.beginPath(); g.arc(X + v / 2, Y + .5, v * .42, Math.PI, 0); g.fill(); } if (!roof) snow(X, Y, v); };
    if (kind === 'metro') { for (let x = -2, i = 0; x < 100; i++) { const ww = R(4, 8), hh = R(13, 36 - Math.abs(x - 50) * .22); const y = tower(x, ww, hh, 40 + i, ['', 'round', 'tri'][i % 3]); if (hh > 24) { B((x + ww / 2 - .4) * u, y - 5 * u, .8 * u, 5 * u, F - .1); if (T.lit && (t + i) % 2 < 1) B((x + ww / 2 - .4) * u, y - 6 * u, 1, 1, 1, 1); } x += ww + R(-.5, 2.5); } for (let x = -2, i = 0; x < 100; i++) { const ww = R(8, 13); house(x, ww, R(6, 13), T.mid + i % 2 * .07, 80 + i); x += ww + R(0, 2); } }
    if (kind === 'mountain') { ridge(17, 15, F + .06, true); ridge(8, 8, T.mid + .12); for (let i = 0; i < 6; i++) house(6 + i * 16 + R(-3, 3), R(6, 8), R(3, 4.5), T.mid - .04 + i % 2 * .08, 80 + i, 'gable'); }
    if (kind === 'desert') { for (let i = 0; i < 4; i++) { const x = i * 27 + R(-6, 6), ww = R(14, 24), hh = R(10, 21); path([[x * u, G], [(x + 3) * u, G - hh * u], [(x + ww - 2) * u, G - (hh + R(-1, 1)) * u], [(x + ww + 3) * u, G]], F + .05); path([[(x + ww * .7) * u, G - hh * u], [(x + ww - 2) * u, G - hh * u], [(x + ww + 3) * u, G], [(x + ww * .62) * u, G]], F - .1); } for (let k = 0; k < 2; k++) { g.fillStyle = c(T.mid + .16 - k * .12); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= 102; x += 2) g.lineTo(x * u, G - (6 - k * 3 + 2.5 * Math.sin(x / (11 + k * 5) + k * 2 + R(0, 0))) * u); g.lineTo(w, h); g.fill(); } for (let i = 0; i < 5; i++) house(16 + i * 15 + R(-4, 4), R(6, 9), R(4, 6.5), T.mid + .04, 80 + i, i % 2 ? 'dome' : 'flat'); }
    if (kind === 'coast') { const sea = G - 9 * u; B(0, sea, w, h - sea, lerp(F, s1, .35)); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const x = ((i * 13 + j * 7 + t * (1 + j * .5)) % 112 - 8) * u; B(x, sea + (1 + j * 1.3) * u, (2 + j * .7) * u, Math.max(1, .5 * u), T.ink ? .7 : 1, 0, .4 + .4 * Math.sin(t * 2 + i + j)); } const L = R(0, 1) > .5 ? 0 : 60; for (let i = 0, x = L; x < L + 38; i++) { const ww = R(5, 8); tower(x, ww, R(13, 25), 40 + i, i % 2 ? 'round' : ''); x += ww + R(0, 1.5); } for (let i = 0; i < 4; i++) house(L + i * 10, R(8, 10), R(6, 9), T.mid + i % 2 * .08, 80 + i); const bx = (L ? 24 : 76) * u + Math.sin(t * .3) * 5 * u, by = sea + 2 * u + Math.sin(t * 1.4) * .6 * u; path([[bx - 4 * u, by], [bx + 5 * u, by], [bx + 3 * u, by + 2 * u], [bx - 3 * u, by + 2 * u]], .08); path([[bx, by - .6 * u], [bx, by - 11 * u], [bx + 5 * u, by - .6 * u]], 1); path([[bx - .8 * u, by - .6 * u], [bx - .8 * u, by - 8 * u], [bx - 3.6 * u, by - .6 * u]], .8, 0); }
    if (kind === 'village') { ridge(6, 6, F + .1); const ch = R(24, 70); for (let i = 0, x = -2; x < 100; i++) { const ww = R(7, 10); house(x, ww, R(6, 11), T.mid + [0, .1, .05][i % 3], 80 + i, 'gable'); x += ww + R(.3, 2.2); } const X = ch * u; B(X, G - 22 * u, 6 * u, 22 * u, T.mid + .16); B(X + 4 * u, G - 22 * u, 2 * u, 22 * u, T.mid + .04); path([[X - u, G - 22 * u], [X + 3 * u, G - 33 * u], [X + 7 * u, G - 22 * u]], T.mid - .16); disc(X + 3 * u, G - 18 * u, 1.7 * u, 1, T.lit ? 1 : 0); B(X + 2.8 * u, G - 19 * u, .5 * u, 1.2 * u, 0); }
  }
  function plants(kind, hill, Fr) { let q = (S.seed || 1) * 7 % 2147483646 + 1; const R = (a, b) => a + (b - a) * ((q = q * 16807 % 2147483647) / 2147483647); R(0, 1);
    for (let i = 0; i < 7; i++) { const x = i * 15 + R(0, 9), X = x * u, Y = hill(x) + u, hh = R(7, 11);
      if (kind === 'coast' || kind === 'desert') { if (i % 2) continue; const tx = X + 1.5 * u + sway; g.strokeStyle = c(Fr); g.lineWidth = Math.max(1, u); g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X, Y - hh * .7 * u, tx, Y - hh * u); for (let k = 0; k < 6; k++) { const a = Math.PI * (1.02 + k * .19); g.moveTo(tx, Y - hh * u); g.quadraticCurveTo(tx + Math.cos(a) * 3.4 * u, Y - hh * u + Math.sin(a) * 3 * u, tx + Math.cos(a) * 5 * u + sway, Y - hh * u + Math.sin(a) * 1.4 * u + 1.8 * u); } g.stroke(); }
      else if (kind === 'mountain') for (let k = 0; k < 3; k++) { path([[X - (3 - k * .7) * u, Y - k * hh * .27 * u], [X + sway * k * .4, Y - (k * .27 + .46) * hh * u], [X + (3 - k * .7) * u, Y - k * hh * .27 * u]], Fr + k * .04); if (W === 'snow') B(X - u, Y - (k * .27 + .34) * hh * u, 2 * u, 1, 1); }
      else { B(X - .4 * u, Y - 4 * u, .9 * u, 5 * u, Fr); disc(X + sway, Y - hh * .7 * u, R(2.6, 3.8) * u, Fr + .05); } } }
  const sway = Math.sin(t * (W === 'storm' ? 5 : 1.4)) * (W === 'storm' ? 1.3 : .35) * u;
  const place = S.place || 'givatayim', home = place === 'givatayim';
  if (home) {
  // far: Azrieli's three shapes, Givatayim towers, the Ramat Gan exchange and Moshe Aviv with its crown
  tower(1, 5, 14, 1); tower(7, 7, 27, 2, 'round'); tower(15, 7, 24.5, 3, 'tri'); tower(23, 6.5, 22, 4); tower(32, 5, 15, 5); tower(39, 6, 19, 6); tower(47, 4.6, 13, 7);
  tower(56, 6, 24, 8); tower(64, 5, 17, 9); tower(71, 5.5, 21, 10); tower(88, 6, 18, 12); tower(95, 5, 13, 13);
  const my = tower(78.5, 8, 28, 11, 'round'); B(80 * u, my - 2 * u, 5 * u, 2 * u, F - .06); B(82.2 * u, my - 5.5 * u, .8 * u, 3.6 * u, F - .12);
  if (T.lit && t % 2 < 1) [[10.5, 28], [82.4, 34.3]].forEach(([x, y]) => B(x * u, G - y * u, 1, 1, 1, 1));
  // middle: apartment blocks with water heaters on the roofs, balconies and washing on the line
  const Mi = T.mid; [[-2, 13, 8], [12, 11, 10.5], [24, 14, 7.5], [39, 10, 9.5], [50, 13, 8], [64, 11, 11], [76, 13, 8], [90, 13, 10]].forEach(([x, ww, hh], i) => {
    const X = x * u, Y = G - hh * u, w2 = ww * u; B(X, Y, w2, hh * u + 2, Mi + (i % 2) * .07); B(X + w2 * .82, Y, w2 * .18, hh * u + 2, Mi - .08); wins(X + u, Y + 1.6 * u, w2 * .74, hh * u - 2 * u, 2.7 * u, 2.6 * u, Mi - .14, 30 + i);
    for (let k = 0; k < 2; k++) { const dx = X + (2 + k * 5) * u; B(dx, Y - 1.5 * u, 2.2 * u, u, Math.min(1, Mi + .35)); B(dx + .3 * u, Y - .6 * u, .5 * u, .7 * u, Mi - .1); path([[dx + 2.4 * u, Y], [dx + 3.9 * u, Y], [dx + 3 * u, Y - 1.4 * u]], Mi - .12); }
    snow(X, Y, w2);
    if (i === 2 && !wet) for (let k = 0; k < 4; k++) B(X + (1.5 + k * 2.4) * u, Y + 3.6 * u, 1.5 * u, (1.5 + .5 * Math.sin(t * 2.4 + k)) * u, 1, k % 2 ? .9 : 0);
  });
  } else generate(place);
  // front: the hill, the observatory, trees
  const Fr = T.front, hill = x => G - (home ? 2.5 + 3.4 * Math.exp(-((x - 70) ** 2) / 260) + 1.2 * Math.sin(x / 13) : 1.6 + 1.3 * Math.sin(x / 17 + (S.seed || 1))) * u;
  g.fillStyle = c(Fr); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= 100; x += 2) g.lineTo(x * u, hill(x)); g.lineTo(w, h); g.fill();
  const gg = g.createLinearGradient(0, G, 0, h); gg.addColorStop(0, c(Fr, 0, 0)); gg.addColorStop(1, c(Fr + .22)); g.fillStyle = gg; g.fillRect(0, G, w, h - G);
  if (home) {
  const ox = 70 * u, oy = hill(70) - 4 * u, look = Math.sin(t * .25), lite = T.ink ? Fr + .3 : .97;
  B(ox - 6 * u, oy, 12 * u, 5 * u, lite - .2); B(ox + 2 * u, oy, 4 * u, 5 * u, lite - .34); B(ox - 1 * u, oy + 2 * u, 2 * u, 3 * u, T.lit ? 1 : .1, T.lit ? 1 : 0);
  g.fillStyle = c(lite); g.beginPath(); g.arc(ox, oy, 5.6 * u, Math.PI, 0); g.fill(); g.fillStyle = c(lite - .22); g.beginPath(); g.moveTo(ox + 1.4 * u, oy); g.arc(ox, oy, 5.6 * u, -1.1, 0); g.fill();
  g.save(); g.translate(ox, oy); g.rotate(look * .55); B(-.8 * u, -5.9 * u, 1.6 * u, 4.4 * u, T.ink ? 1 : .05, T.ink ? 1 : 0); g.restore(); snow(ox - 2.6 * u, oy - 5 * u, 5.2 * u);
  [[6, 9], [10, 7], [52, 8], [55.5, 10], [86, 9], [91, 7.5]].forEach(([x, hh], i) => { const X = x * u, Y = hill(x) + u, k = sway * (1 + i % 2 * .5); g.fillStyle = c(Fr + (i % 2) * .05); g.beginPath(); g.moveTo(X - 1.5 * u, Y); g.quadraticCurveTo(X - 2 * u + k * .5, Y - hh * .6 * u, X + k, Y - hh * u); g.quadraticCurveTo(X + 2 * u + k * .5, Y - hh * .6 * u, X + 1.5 * u, Y); g.fill(); });
  } else plants(place, hill, Fr);
  if (home) [[25, 4.4], [34, 3.6]].forEach(([x, r]) => { const X = x * u, Y = hill(x); B(X - .5 * u, Y - 4 * u, u, 5 * u, Fr); disc(X + sway, Y - 5.5 * u, r * u, Fr + .05); disc(X + r * .8 * u + sway, Y - 4.4 * u, r * .75 * u, Fr); });
  // a cat on the hill, its tail moves
  const kx = 43 * u, ky = hill(43); B(kx, ky - 2 * u, 2.6 * u, 2 * u, Fr); B(kx + 2 * u, ky - 3.4 * u, 1.7 * u, 1.7 * u, Fr); B(kx + 2 * u, ky - 4 * u, .5 * u, u, Fr); B(kx + 3.2 * u, ky - 4 * u, .5 * u, u, Fr); B(kx - .8 * u, ky - (2.6 + Math.sin(t * 3)) * u, .8 * u, 2 * u, Fr);
  // what falls
  seedv = 3; const full = h + 8;
  if (wet) { const n = W === 'storm' ? 130 : 48, sl = W === 'storm' ? .5 : .16; g.strokeStyle = c(T.ink ? .85 : .25); g.lineWidth = 1; for (let i = 0; i < n; i++) { const v = (W === 'storm' ? 190 : 100) * (.8 + rnd() * .4), y = (rnd() * full + t * v * u * .5) % full, x = (rnd() * 1.4 * w - y * sl + w) % (w * 1.1), l = (W === 'storm' ? 5 : 2.6) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * sl, y + l); g.stroke(); } }
  if (W === 'snow') for (let i = 0; i < 90; i++) { const z = rnd(), y = (rnd() * full + t * (5 + z * 8) * u) % full, x = (rnd() * w + Math.sin(t + i) * 3 * u + w) % w; B(x, y, z > .6 ? 1.2 * u : 1, z > .6 ? 1.2 * u : 1, T.ink ? 1 : y < G * .75 ? .99 : 1); }
}
QL.drawScene = (cv, S, t, { cssW, cssH, ground = .8, calmTo = .5 } = {}) => {
  const w = Math.max(40, Math.round(cssW / S.px)), h = Math.max(30, Math.round(cssH / S.px));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d', { willReadFrequently: true }); scene(g, w, h, t, S, ground);
  let im = g.getImageData(0, 0, w, h);
  if (S.weather === 'heat') { const a = new Uint8ClampedArray(im.data); for (let y = h * .5 | 0; y < h * ground; y++) { const o = Math.round(Math.sin(y * .7 + t * 4) * 1.1); if (o) for (let x = 0; x < w; x++) { const f = (y * w + clamp(x + o, 0, w - 1)) * 4, k = (y * w + x) * 4; im.data[k] = a[f]; im.data[k + 1] = a[f + 1]; } } }
  g.putImageData(dither(im, w, h, S, calmTo), 0, 0);
};

/* ---------- the coin: the logo's last letter, struck on both faces ---------- */
const PENG = `.........######.........|.......##########.......|......############......|.....##############.....|....######.....#####....|....####........#####...|...####..........####...|...####...........####..|..####............####..|..####............####..|.#####.............####.|.####..............####.|.####..............####.|.####...............###.|.####..#........#...####|####..####....####..####|####..############..####|####...##########...####|####.....######.....####|####................####|####................####|.##..................###`.split('|');
const FACES = { // the other designs, smaller grids
  ghost: '....#####....|..#########..|.###########.|.###########.|###..###..###|###..###..###|#############|#############|#############|#############|#############|##.###.###.##|#...#...#...#',
  heart: '..........ggggg..|.........ggggg...|........#ggg.....|...####.d.####...|..######d######..|.######d########.|.######d########.|######d##########|######d##########|######d##########|######d##########|.######d########.|.######d########.|..######d######..|...###########...|.....#######.....|.......###.......', // a peach; the key stays, for anyone who bought this slot as a heart
  cat: '#...........#|##.........##|###.......###|#############|#############|##..#####..##|##..#####..##|#############|#####...#####|.#####.#####.|..#########..|....#####....',
  smile: '....#####....|..#########..|.###.....###.|.##.......##.|##.........##|.............|.............|...##...##...|...##...##...|...##...##...|.............', // a smiley, upside down
  egg: '...........gg..|..........ggg..|........gggg...|.......gg#gg...|.......g###g...|.......####....|......#####....|.....######....|....#######....|...########....|..#########....|.##########....|.##########....|.#########.....|..#######......|...####........',
  hamin: '.....###.....|...#######...|..####.####..|..###..####..|.####.######.|.###########.|.###########.|#############|#############|#############|.###########.|.###########.|..#########..|....#####....', // a brown egg, as in hamin
  shroom: '.....#####.....|...#########...|..###..######..|.####..###..##.|.#########..##.|###############|###############|...............|.....ddddd.....|.....ddddd.....|....ddddddd....|....ddddddd....' }; for (const k in FACES) FACES[k] = FACES[k].split('|');
const FACE_RAMP = { ghost: 'blue', heart: 'peach', cat: 'green', smile: 'gold', egg: 'violet', hamin: 'brown', shroom: 'pink' }, /* each coin its own colour */ mark = (k, u, v) => FACES[k]?.[Math.floor((v / 1.02 + .5) * FACES[k].length)]?.[Math.floor((u / 1.1 + .5) * FACES[k][0].length)] || '', face = (k, u, v) => (FACES[k] ? /[#gd]/.test(mark(k, u, v)) : peng(u, v));
const peng = (u, v) => { u += .045; v += .085; const x = Math.floor((u / 1.16 + .5) * 24), y = Math.floor((v / 1.08 + .5) * 22); return PENG[y]?.[x] === '#'; };
const CR = ['#06343e', '#0b6d7e', '#1c9db8', '#3cc4dc', '#8fe6f3', '#f1fdff'].map(hex), GR = ['#5a3a08', '#a86a12', '#d99a1f', '#ffc93a', '#ffe68a', '#fffbe0'].map(hex);
QL.coinFrame = (R, a, o = {}) => { // R = radius in pixels, a = turn angle
  const gold = o.gold ?? .35, tex = o.tex ?? .6, D = R * 2 + 1, im = new ImageData(D, D), cs = Math.cos(a), sn = Math.sin(a), f = Math.max(.06, Math.abs(cs)), th = R * .22 * Math.abs(sn), side = Math.sign(sn * cs) || 1, M = TH.bayer4, A = RAMPS[FACE_RAMP[o.kind]] || CR;
  const set = (x, y, v, gg, leaf) => { const n = M[y & 3][x & 3], k = clamp(Math.floor(v * 5 + .5 + (n - .5) * tex * 1.6), 0, 5), c = leaf ? GN[k] : gg > n ? GR[k] : A[k], i = (y * D + x) * 4; im.data.set([...c, 255], i); };
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const X = x - R, Y = y - R, chord = Math.sqrt(Math.max(0, (R + .3) ** 2 - Y * Y)); if (!chord || Math.abs(Y) > R) continue;
    const hw = chord * f * (1 - .11 * Math.abs(sn)), fx = X + side * th / 2, U = fx / (f * (1 - .11 * Math.abs(sn))) / R, V = Y / R, r = Math.hypot(U, V);
    if (Math.abs(fx) <= hw) { // face
      const E = .9, q = face(o.kind, U / E, V / E), hi = q && !face(o.kind, (U - 1.5 / R) / E, (V - 1.5 / R) / E), lo = !q && face(o.kind, (U - 1.5 / R) / E, (V - 1.5 / R) / E), band = Math.abs(U + V * .7 - lerp(-1.75, 1.75, (a / Math.PI + .5) % 1));
      let v = .56 - (U + V) * .13, gg = 0; if (r > .86) { v = .72 - (U + V) * .36; gg = gold * .9; } else if (r > .78) v = .22; else if (q) { v = hi ? 1 : .86; gg = gold * .35; } else if (lo) v = .1;
      if (band < .15) { v += q ? .1 : .24; gg += gold * .6; } const m = q && mark(o.kind, U / E, V / E); if (m === 'g' || m === 'd') { v = hi && m === 'g' ? .8 : .5; gg = 0; } set(x, y, clamp(v), gg, m === 'g');
    } else if (th > .4 && Math.abs(X - side * th / 2) <= hw + .5 || Math.abs(X) < Math.max(1, th / 2) && f < .1) set(x, y, (y & 1 ? .5 : .16) + (V < -.4 ? .2 : 0), gold * .5); // ridged edge
  }
  return im;
};
QL.sheet = (R, o) => { const n = 28, D = R * 2 + 1, cv = document.createElement('canvas'); cv.width = D * n; cv.height = D; const g = cv.getContext('2d'); for (let i = 0; i < n; i++) g.putImageData(QL.coinFrame(R, i / n * Math.PI, o), i * D, 0); return { cv, D, n }; };
QL.blit = (g, sh, turn, x, y, size) => { const i = ((Math.floor(turn * sh.n) % sh.n) + sh.n) % sh.n; g.imageSmoothingEnabled = false; g.drawImage(sh.cv, i * sh.D, 0, sh.D, sh.D, x - size / 2, y - size / 2, size, size); };

/* ---------- the day's pile: coins really slide down a heap, so any amount has a natural shape ---------- */
QL.STAGES = [['ריק', 0, 0], ['קומץ', 1, 7], ['ערימונת', 50, 24], ['ערימה', 150, 55], ['גבעה', 300, 105], ['הר', 500, 175], ['אוצר', 750, 270], ['אגדי', 1000, 400]];
QL.stageOf = n => { let k = 0; QL.STAGES.forEach((s, i) => { if (n >= s[1] && n > 0) k = i; }); return k; };
QL.coinsFor = n => { if (n <= 0) return 0; const k = QL.stageOf(n), a = QL.STAGES[k], b = QL.STAGES[k + 1]; return b ? Math.round(lerp(a[2], b[2], (n - a[1]) / (b[1] - a[1]))) : 400 + Math.min(40, Math.round((n - 1000) / 25)); };
const PW = 112, PH = 66, LAY = (() => {
  let q = 4242; const R = () => (q = q * 16807 % 2147483647) / 2147483647, H = {}, at = (x, z) => H[x + ',' + z] || 0, out = [];
  for (let i = 0; i < 440; i++) { let x = Math.round((R() + R() + R() - 1.5) * 2.2), z = Math.floor(R() * 4);
    for (let k = 0; k < 40; k++) { const nb = [[x - 1, z, 3], [x + 1, z, 3], [x, z - 1, 2], [x, z + 1, 2]].filter(([a, b]) => b >= 0 && b < 4 && Math.abs(a) < 10).sort((a, b) => at(a[0], a[1]) - at(b[0], b[1]) || R() - .5)[0]; if (at(x, z) - at(nb[0], nb[1]) >= nb[2] - (R() < .72 ? 1 : 0)) [x, z] = nb; else break; }
    const k = at(x, z); H[x + ',' + z] = k + 1; out.push({ i, z, k, X: PW / 2 + x * 5 + (z % 2) * 2 + (k % 2) * 2 - 1 + Math.round((R() - .5) * 4), Y: PH - 10 + z * 2 - k * 2 - (k && R() < .45 ? 1 : 0), v: R() }); }
  return out; })();
const ORDER = [...LAY].sort((a, b) => a.z - b.z || a.k - b.k);
QL.flat = gold => [0, 1, 2].map(v => { const cv = document.createElement('canvas'); cv.width = 9; cv.height = 4; const g = cv.getContext('2d'), r = (x, y, w, c) => { g.fillStyle = c; g.fillRect(x, y, w, 1); }, G = v === 0, A = (RAMPS[FACE_RAMP[QL.kind]] || CR).map(a => `rgb(${a})`);
  r(2, 0, 5, G ? '#ffe68a' : A[4]); r(0, 1, 9, G ? '#ffc93a' : A[3]); r(2, 1, 3, v === 1 ? '#ffe68a' : A[5]); r(0, 2, 9, G ? '#d99a1f' : A[2]); for (let x = 1; x < 9; x += 2) r(x, 2, 1, G ? '#a86a12' : A[1]); r(1, 3, 7, G ? '#5a3a08' : A[0]); return cv; });
QL.Pile = class {
  constructor(cv, gold = .6) { this.cv = cv; cv.width = PW; cv.height = PH; this.n = 0; this.amount = 0; this.born = []; this.gone = []; this.gold = gold; this.sp = QL.flat(); this.hop = this.glint = -9; this.next = 0; this.kick = 1; this.tap = -9; }
  jump(t) { this.hop = t; this.kick = 1.5; this.tap = t; } // a tap: quicker than the hops the heap makes by itself
  hopping(t) { return t - this.tap < .5; }
  set(amount, t, now = false) { const n = QL.coinsFor(amount), up = QL.stageOf(amount) > QL.stageOf(this.amount); this.amount = amount; for (let i = this.n; i < n; i++) this.born[i] = now ? -9 : t + (i - this.n) * Math.min(.03, 2.2 / (n - this.n)); if (n < this.n) for (let i = n; i < this.n; i++) this.gone.push([i, t + (this.n - i) * .004]); this.n = n; if (up && !now) { this.hop = t + .5; this.kick = 1; } if (up) this.next = t + 3; return up; }
  draw(t) {
    const g = this.cv.getContext('2d'), k = QL.stageOf(this.amount); g.clearRect(0, 0, PW, PH); g.imageSmoothingEnabled = false;
    if (this.n) { let a = PW, b = 0; for (let i = 0; i < this.n; i++) if (t > this.born[i] + .3) { a = Math.min(a, LAY[i].X); b = Math.max(b, LAY[i].X); } g.fillStyle = 'rgba(6,20,50,.5)'; for (let y = 0; y < 3; y++) for (let x = a - 6 + y * 2; x < b + 7 - y * 2; x++) if ((x + y) % 2 === 0) g.fillRect(x, PH - 4 + y, 1, 1); }
    if (k > 5 && t > this.next) { this.glint = t; if (k === 7) { this.hop = t; this.kick = 1; } this.next = t + 11; } // one clock: the sum glints from 750, the legendary heap also jumps
    for (const c of ORDER) { if (c.i >= this.n) continue; const q = (t - (this.born[c.i] ?? -9)) / .42; if (q <= 0) continue;
      let y = c.Y; if (q < 1) y = q < .62 ? lerp(-6, c.Y, (q / .62) ** 2) : c.Y - Math.sin((q - .62) / .38 * Math.PI) * 4;
      const quick = this.tap === this.hop, p = (t - this.hop - Math.abs(c.X - PW / 2) * (quick ? .0015 : .006)) / (quick ? .24 : .5); if (p > 0 && p < 1) y -= Math.sin(p * Math.PI) * (2 + c.k * .75) * this.kick; else if (p >= 1 && p < 1.5) y -= Math.sin((p - 1) * 2 * Math.PI) * (c.k * .18);
      g.drawImage(this.sp[c.v < this.gold * .42 ? 0 : c.v < .75 ? 1 : 2], Math.round(c.X - 4), Math.round(y - 1)); }
    this.gone = this.gone.filter(([i, s]) => { const q = clamp((t - s) / .45); if (q >= 1) return false; const c = LAY[i]; if ((c.i + (q * 8 | 0)) % 8 > q * 8) g.drawImage(this.sp[2], Math.round(c.X - 4 + q * (c.v - .5) * 50), Math.round(c.Y - Math.sin(q * 3) * 14)); return true; });
    const many = [0, 0, 1, 2, 4, 7, 12, 22][k]; for (let i = 0; i < many; i++) { const z = t * (.55 + i % 3 * .12) + i * .37, f = z % 1, c = LAY[Math.floor(Math.abs(Math.sin((i + 1) * 91.7 + Math.floor(z) * 13.1)) * this.n)]; if (!c || f > .55) continue; const s = [0, 1, 2, k > 5 && i % 4 === 0 ? 3 : 1, 0][f * 9 | 0] || 0, up = k === 7 && i % 2 ? (f * 16 | 0) : 0; g.fillStyle = i % 3 ? '#fff' : '#ffe68a'; g.fillRect(c.X - s, c.Y - 1 - up, 2 * s + 1, 1); g.fillRect(c.X, c.Y - 1 - up - s, 1, 2 * s + 1); }
  }
};

/* ---------- badges and cups: grey shapes, dithered into a metal ---------- */
const PK = ['#2a0f3d', '#6a2fb5', '#d16bd4', '#ff7ad9', '#ffc2ee', '#fff6ff'].map(hex), SV = ['#1c2740', '#4a5f86', '#8fa3c4', '#c4d3e8', '#e9f1fb', '#ffffff'].map(hex), BZ = ['#3a1609', '#7d3a1a', '#c46b34', '#f0a05e', '#ffd0a0', '#fff2e0'].map(hex), GN = ['#06302c', '#0d6b5a', '#1fae86', '#5be0a8', '#b6f7d6', '#f3fffa'].map(hex);
const RAMPS = { peach: ['#4a1420', '#b0442f', '#ee7f4e', '#ffac80', '#ffd6b5', '#fff6ea'].map(hex), violet: ['#1c0f3d', '#3a2580', '#6a4fd0', '#a98bff', '#d6c7ff', '#faf7ff'].map(hex), gold: GR, cyan: CR, pink: PK, silver: SV, bronze: BZ, green: GN, blue: ['#0a1440', '#1d3fa8', '#3a6ae8', '#7aa2ff', '#c2d4ff', '#f4f8ff'].map(hex), brown: ['#1e0f06', '#4a2a14', '#7a4a26', '#a8703f', '#d6a877', '#f8ead8'].map(hex), ember: ['#3a0a0a', '#8a1f12', '#d2401f', '#ff7a3a', '#ffc08a', '#fff1e0'].map(hex), locked: ['#101b2c', '#1b2a42', '#2a3c59', '#3b5073', '#50678c', '#6a82a8'].map(hex) };
QL.LOCKRAMP = RAMPS.locked; // the blue-grey of what is still locked, for the shop too
const tmp = document.createElement('canvas');
function metal(cv, N, ramp, paint, t, dy = 0, top = null) { // paint(g) draws in greys on an N grid
  tmp.width = tmp.height = N; const g = tmp.getContext('2d', { willReadFrequently: true }); g.clearRect(0, 0, N, N); paint(g); const im = g.getImageData(0, 0, N, N), d = im.data, M = TH.bayer4, P = RAMPS[ramp], a = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) a[i] = d[i * 4 + 3] > 120 ? 1 : 0;
  const sw = (t * .45 % 1) * 3.4 * N - N * .7; // one-way shine with a pause
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const j = y * N + x, i = j * 4; if (a[j]) { const v = d[i] / 255 + (Math.abs(x + y * .6 - sw) < N * .09 ? .28 : 0), c = P[clamp(Math.floor(v * 5 + .5 + (M[y & 3][x & 3] - .5) * .95), 0, 5)]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; } else if ((x && a[j - 1]) || (x < N - 1 && a[j + 1]) || (y && a[j - N]) || (y < N - 1 && a[j + N])) { d[i] = 6; d[i + 1] = 20; d[i + 2] = 40; d[i + 3] = 255; } else d[i + 3] = 0; }
  if (top) for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) { const s = (y * 20 + x) * 4, i = ((y + 9) * N + x + 14) * 4; if (top[s + 3]) { d[i] = top[s]; d[i + 1] = top[s + 1]; d[i + 2] = top[s + 2]; d[i + 3] = 255; } } // in the same write: a second drawing on top blinked on some phones
  if (cv.width !== N || cv.height !== N) { cv.width = cv.height = N; } const G = cv.getContext('2d'); G.clearRect(0, 0, N, N); G.putImageData(im, 0, Math.round(dy)); }
const gr = (g, x0, y0, x1, y1, a, b) => { const l = g.createLinearGradient(x0, y0, x1, y1), k = v => { v = v * 255 | 0; return `rgb(${v},${v},${v})`; }; l.addColorStop(0, k(a)); l.addColorStop(1, k(b)); return l; };
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const burst = (n, r1, r2, o = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2 + o, r = i % 2 ? r2 : r1; return [24 + Math.cos(a) * r, 24 + Math.sin(a) * r]; });
const FRAME = { round: g => { g.beginPath(); g.arc(24, 24, 20, 0, 7); g.fill(); }, shield: g => { g.beginPath(); g.moveTo(5, 6); g.lineTo(43, 6); g.lineTo(43, 24); g.quadraticCurveTo(41, 38, 24, 45); g.quadraticCurveTo(7, 38, 5, 24); g.fill(); }, hex: g => poly(g, [[24, 3], [43, 13.5], [43, 34.5], [24, 45], [5, 34.5], [5, 13.5]]), star: g => poly(g, burst(12, 22, 18)), gem: g => poly(g, [[12, 5], [36, 5], [45, 18], [24, 45], [3, 18]]) };
const SYM = { // on a 48 grid; each has its own small loop
  sun: (g, t) => { g.beginPath(); g.arc(24, 29, 8, Math.PI, 0); g.fill(); g.fillRect(11, 30, 26, 3); [[24, 18, 0], [14, 22, -1], [34, 22, 1]].forEach(([x, y, s], i) => { const k = Math.sin(t * 5 + i) > 0 ? 2 : 0; g.fillRect(x - 1.5 + s * k, y - 5 - k * .5, 3, 5); }); g.fillRect(16, 35, 16, 2); },
  trio: (g, t) => [[15, 28], [33, 28], [24, 16]].forEach(([x, y], i) => { g.beginPath(); g.arc(x, y - (Math.floor(t * 4) % 3 === i ? 2 : 0), 6, 0, 7); g.fill(); }),
  house: g => { poly(g, [[24, 11], [38, 23], [10, 23]]); g.fillRect(13, 24, 22, 12); g.clearRect(21, 28, 6, 8); },
  bolt: (g, t) => { const k = Math.sin(t * 9) > .4 ? 1 : 0; poly(g, [[27 + k, 9], [13, 26], [23, 26], [19 - k, 39], [35, 21], [25, 21]]); },
  flame: (g, t) => { const k = Math.sin(t * 7) * 2; g.beginPath(); g.moveTo(24 + k, 8); g.quadraticCurveTo(39, 22, 33, 33); g.quadraticCurveTo(24, 42, 15, 33); g.quadraticCurveTo(11, 24, 19 - k, 19); g.quadraticCurveTo(21, 24, 24, 22); g.quadraticCurveTo(26, 15, 24 + k, 8); g.fill(); },
  heart: (g, t) => { const s = 1 + (t % 1.2 < .15 ? .14 : 0); g.save(); g.translate(24, 25); g.scale(s, s); g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-22, -3, -10, -18, 0, -7); g.bezierCurveTo(10, -18, 22, -3, 0, 12); g.fill(); g.restore(); },
  target: (g, t) => { g.lineWidth = 3.4; [12, 5.5].forEach(r => { g.beginPath(); g.arc(24, 24, r, 0, 7); g.stroke(); }); const k = Math.max(0, Math.sin(t * 2)) * 5; g.fillRect(25 + k, 21 - k, 14, 3); poly(g, [[36 + k, 15 - k], [43 + k, 13 - k], [39 + k, 22 - k]]); },
  ghost: (g, t) => { const y = Math.sin(t * 3) * 2; g.beginPath(); g.arc(24, 21 + y, 10, Math.PI, 0); g.lineTo(34, 36 + y); g.lineTo(29, 32 + y); g.lineTo(24, 36 + y); g.lineTo(19, 32 + y); g.lineTo(14, 36 + y); g.fill(); g.clearRect(19, 19 + y, 3, 5); g.clearRect(26, 19 + y, 3, 5); },
  dig: (g, t) => { const a = Math.sin(t * 4) * .4 - .35; g.save(); g.translate(28, 36); g.rotate(a); g.fillRect(-1.5, -22, 3, 23); g.beginPath(); g.moveTo(-13, -19); g.quadraticCurveTo(0, -28, 13, -19); g.lineTo(13, -15); g.quadraticCurveTo(0, -23, -13, -15); g.fill(); g.restore(); g.fillRect(8, 36, 13, 3); [[8, 35], [8, 39], [21, 35], [21, 39]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); }); }, // a pick that swings over a bone
  crown: (g, t) => { const y = t % 2 < .2 ? -2 : 0; poly(g, [[10, 16 + y], [17, 24 + y], [24, 11 + y], [31, 24 + y], [38, 16 + y], [35, 32 + y], [13, 32 + y]]); g.fillRect(13, 34, 22, 3); },
  ten: (g, t) => { const y = t % 2 < .25 ? -2 : 0; g.fillRect(13, 14 + y, 5, 21); g.fillRect(10, 17 + y, 4, 4); g.fillRect(22, 14 + y, 15, 21); g.clearRect(27, 19 + y, 5, 11); },
  steps: (g, t) => [9, 16, 23].forEach((h, i) => { const y = Math.floor(t * 4) % 5 === i ? 2 : 0; g.fillRect(10 + i * 10, 36 - h - y, 8, h + y); }),
  week: (g, t) => { for (let i = 0; i < 7; i++) { const on = i === 1 || i === 3 || i === 6, y = on && Math.floor(t * 5) % 8 === i ? 2 : 0; g.fillRect(8 + i * 5, on ? 17 - y : 30, 4, on ? 18 + y : 5); } },
  star: (g, t) => { const p = burst(5, 14, 6, Math.sin(t * 2) * .15); poly(g, p); },
  vault: (g, t) => { g.lineWidth = 3; g.beginPath(); g.arc(24, 24, 12, 0, 7); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.floor(t * 3) * .26; g.beginPath(); g.moveTo(24, 24); g.lineTo(24 + Math.cos(a) * 11, 24 + Math.sin(a) * 11); g.stroke(); } g.beginPath(); g.arc(24, 24, 4, 0, 7); g.fill(); },
  book: (g, t) => { const k = t % 2 < .5 ? Math.sin(t % 2 / .5 * 3.14) * 5 : 0; poly(g, [[23, 15], [10, 12], [10, 32], [23, 36]]); poly(g, [[25, 15], [38, 12 - k], [38, 32 - k], [25, 36]]); },
  scale: (g, t) => { const k = Math.sin(t * 2) * 3; g.fillRect(22.5, 12, 3, 24); g.fillRect(16, 35, 16, 3); poly(g, [[10, 16 + k], [38, 16 - k], [38, 19 - k], [10, 19 + k]]); [[12, k], [36, -k]].forEach(([x, d]) => { g.beginPath(); g.arc(x, 25 + d, 6, 0, Math.PI); g.fill(); }); },
  seven: (g, t) => { const y = t % 2 < .25 ? -2 : 0; g.fillRect(14, 12 + y, 20, 5); poly(g, [[29, 16 + y], [34, 16 + y], [25, 36 + y], [19, 36 + y]]); },
  rings: (g, t) => { const k = Math.sin(t * 3) * 1.5; g.lineWidth = 4; [[18 - k, 24], [30 + k, 24]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); }); },
  laurel: (g, t) => { const k = Math.sin(t * 2) * .05; [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + s * (.5 + i * .5 + k); g.save(); g.translate(24 + Math.cos(a) * 13, 23 + Math.sin(a) * 13); g.rotate(a + s * .5); g.fillRect(-2, -4, 4.5, 8); g.restore(); } }); poly(g, burst(5, 6.5, 3).map(([x, y]) => [x, y - 1])); },
  clock: (g, t) => { g.lineWidth = 3.4; g.beginPath(); g.arc(24, 25, 12, 0, 7); g.stroke(); g.fillRect(22.5, 17, 3, 9); const a = Math.floor(t * 4) * Math.PI / 6; g.beginPath(); g.moveTo(24, 25); g.lineTo(24 + Math.cos(a) * 8, 25 + Math.sin(a) * 8); g.stroke(); g.fillRect(20, 8, 8, 3); },
  battery: (g, t) => { g.lineWidth = 3; g.strokeRect(11.5, 16.5, 23, 15); g.fillRect(36, 21, 3, 6); const n = Math.floor(t * 3) % 5; for (let i = 0; i < Math.min(3, n + 1); i++) g.fillRect(15 + i * 6, 20, 4.5, 8); },
  respawn: (g, t) => { g.save(); g.translate(24, 24); g.rotate(Math.floor(t * 6) * .26); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 10, .5, 5.4); g.stroke(); poly(g, [[3, -13], [14, -8], [5, -1]]); g.restore(); },
  boss: (g, t) => { const y = Math.sin(t * 4) > .5 ? 1 : 0; poly(g, [[10, 10], [18, 17], [13, 22]]); poly(g, [[38, 10], [30, 17], [35, 22]]); g.beginPath(); g.arc(24, 23, 11, 0, 7); g.fill(); g.fillRect(17, 30, 14, 5 + y); g.clearRect(17, 21, 5, 5); g.clearRect(26, 21, 5, 5); g.clearRect(20, 32, 2, 5); g.clearRect(26, 32, 2, 5); },
  arrow: (g, t) => { const y = -Math.abs(Math.sin(t * 3)) * 3; poly(g, [[24, 11 + y], [36, 23 + y], [12, 23 + y]]); g.fillRect(19, 22 + y, 10, 7); g.fillRect(19, 31, 10, 3); g.fillRect(19, 36, 10, 2); },
  bag: (g, t) => { const y = t % 2 < .2 ? -2 : 0; g.lineWidth = 3; g.beginPath(); g.arc(24, 19 + y, 6, Math.PI, 0); g.stroke(); poly(g, [[12, 19 + y], [36, 19 + y], [38, 37 + y], [10, 37 + y]]); },
  storm: (g, t) => { [[17, 22, 6], [25, 18, 8], [33, 23, 5]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); g.fillRect(15, 22, 20, 6); for (let i = 0; i < 4; i++) g.fillRect(15 + i * 6, 31 + (t * 12 + i * 3) % 7, 2, 4); },
};
QL.locked = (cv, o) => { QL.badge(cv, { ...o, ramp: 'locked' }, 0); const g = cv.getContext('2d'), b = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }; b(30, 34, 16, 12, '#06142a'); b(32, 28, 12, 8, '#06142a'); b(34, 30, 8, 6, '#c4d3e8'); b(36, 32, 4, 4, '#06142a'); b(32, 36, 12, 8, '#c4d3e8'); b(32, 42, 12, 2, '#8fa3c4'); b(37, 38, 2, 4, '#06142a'); };
QL.badge = (cv, o, t) => metal(cv, 48, o.ramp, g => { g.fillStyle = gr(g, 6, 4, 40, 46, .95, .3); FRAME[o.frame](g); g.save(); g.translate(24, 24); g.scale(.83, .83); g.translate(-24, -24); g.fillStyle = gr(g, 6, 4, 40, 46, .2, .5); FRAME[o.frame](g); g.restore();
  const l = document.createElement('canvas'); l.width = l.height = 48; const h = l.getContext('2d'); h.fillStyle = h.strokeStyle = '#000'; SYM[o.sym](h, t); g.globalAlpha = 1; g.drawImage(l, 1.5, 1.5); h.globalCompositeOperation = 'source-in'; h.fillStyle = gr(h, 10, 8, 36, 40, 1, .72); h.fillRect(0, 0, 48, 48); g.drawImage(l, 0, 0); }, t);
const EMO = {}; const cupEmoji = ch => { if (EMO[ch]) return EMO[ch]; const c = document.createElement('canvas'); c.width = c.height = 20; const g = c.getContext('2d', { willReadFrequently: true }); g.font = '16px "Apple Color Emoji","Noto Color Emoji",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 10, 11); // hard pixels with a dark outline, so it reads on any metal
  const im = g.getImageData(0, 0, 20, 20), d = im.data, a = []; for (let i = 0; i < 400; i++) a[i] = d[i * 4 + 3] > 110; for (let i = 0; i < 400; i++) { const x = i % 20; if (a[i]) { d[i * 4 + 3] = 255; for (let k = 0; k < 3; k++) d[i * 4 + k] = Math.min(255, Math.round(d[i * 4 + k] * 1.12 / 36) * 36); } else if ((x && a[i - 1]) || (x < 19 && a[i + 1]) || a[i - 20] || a[i + 20]) { d[i * 4] = 42; d[i * 4 + 1] = 15; d[i * 4 + 2] = 61; d[i * 4 + 3] = 255; } else d[i * 4 + 3] = 0; } return EMO[ch] = d; };
QL.emoji = (cv, ch) => { cv.width = cv.height = 20; const d = cupEmoji(ch); cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), 20, 20), 0, 0); };
QL.cup = (cv, ramp, emoji, t) => { const hop = t % 4 < .5 ? -Math.abs(Math.sin(t % 4 / .5 * Math.PI * 2)) * 3 * (1 - t % 4 / .5) : 0; metal(cv, 48, ramp, g => { g.strokeStyle = gr(g, 4, 8, 44, 24, .9, .3); g.lineWidth = 3.4; [[10, -1], [38, 1]].forEach(([x]) => { g.beginPath(); g.arc(x, 17, 6, 0, 7); g.stroke(); }); g.fillStyle = gr(g, 9, 0, 40, 0, .95, .2); g.beginPath(); g.moveTo(9, 7); g.lineTo(39, 7); g.quadraticCurveTo(39, 28, 27, 33); g.lineTo(27, 37); g.lineTo(34, 40); g.lineTo(34, 45); g.lineTo(14, 45); g.lineTo(14, 40); g.lineTo(21, 37); g.lineTo(21, 33); g.quadraticCurveTo(9, 28, 9, 7); g.fill(); g.fillStyle = 'rgb(250,250,250)'; g.fillRect(8, 5, 32, 3); }, t, hop, cupEmoji(emoji)); };

/* ---------- splash: the icon draws itself, then the name lands letter by letter, frame by frame ---------- */
const ease = t => 1 - (1 - clamp(t)) ** 3, back = t => { t = clamp(t) - 1; return 1 + 2.4 * t ** 3 + 1.4 * t ** 2; };
const word = (() => { let W = null; return () => { // letters on the font's own 8px grid, packed one pixel apart
  if (W) return W; if (!document.fonts.check('700 8px Silkscreen')) return null; const c = document.createElement('canvas'); c.width = 24; c.height = 14; const g = c.getContext('2d', { willReadFrequently: true }), L = []; let x = 0;
  for (const ch of 'QUEST LIFE') { if (ch === ' ') { x += 3; continue; } g.clearRect(0, 0, 24, 14); g.font = '700 8px Silkscreen'; g.textBaseline = 'alphabetic'; g.fillStyle = '#000'; g.fillText(ch, 2, 10); const d = g.getImageData(0, 0, 24, 14).data, px = []; for (let yy = 0; yy < 14; yy++) for (let xx = 0; xx < 24; xx++) if (d[(yy * 24 + xx) * 4 + 3] > 110) px.push([xx, yy - 4]); const m = Math.min(...px.map(p => p[0])), e = Math.max(...px.map(p => p[0])); L.push({ x, px: px.map(([a, b]) => [a - m, b]) }); x += e - m + 2; }
  return W = { L, w: x - 1 }; }; })();
QL.splash = (cv, t, o) => {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W) return; const px = o.px, w = Math.round(W / px), h = Math.round(H / px); t = Math.floor(t * 15) / 15; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d', { willReadFrequently: true }), k = w / 512 * .82, p = (a, b) => ease((t - a) / (b - a)), cy = h * .46, dith = o.look !== 'smooth';
  g.globalAlpha = 1; g.fillStyle = '#3cc4dc'; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, cy); g.scale(k, k); g.translate(-256, -300); g.lineCap = g.lineJoin = 'round';
  const line = (x1, y1, x2, y2, q, c, lw) => { if (q <= 0) return; g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(x1, y1); g.lineTo(lerp(x1, x2, q), lerp(y1, y2, q)); g.stroke(); };
  const mid = (y, half, q, c, lw) => { if (q > 0) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(256 - half * q, y); g.lineTo(256 + half * q, y); g.stroke(); } };
  const rise = back((t - .45) / .95), sy = 300 + 140 * (1 - rise), loop = t > 3 ? Math.sin((t - 3) * 2.2) : 0;
  g.save(); g.beginPath(); g.rect(-400, -700, 1400, 1000); g.clip(); const gl = g.createRadialGradient(256, sy, 100, 256, sy, 330); gl.addColorStop(0, `rgba(255,255,255,${.55 * clamp(rise)})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); if (dith) { g.fillStyle = gl; g.fillRect(-400, -700, 1400, 1000); } g.fillStyle = '#fff'; g.beginPath(); g.arc(256, sy, 132, 0, 7); g.fill(); g.restore();
  const rq = i => p(.8 + i * .07, 1.35 + i * .07), ex = loop * 7; line(256, 128, 256, 92 - ex, rq(0), '#fff', 20); line(146, 176, 120 - ex, 150 - ex, rq(1), '#fff', 20); line(366, 176, 392 + ex, 150 - ex, rq(1), '#fff', 20); if (o.more) { line(106, 252, 72 - ex, 240, rq(2), '#fff', 20); line(406, 252, 440 + ex, 240, rq(2), '#fff', 20); }
  if (o.check) { const q = clamp((t - 1.45) / .35), a = clamp(q / .36), b = clamp((q - .36) / .64); line(200, 226, 240, 264, a, '#06343e', 34); if (b) line(240, 264, 318, 182, b, '#06343e', 34); }
  mid(372, 106 + loop * 8, p(.85, 1.4), '#277f90', 20); mid(420, 60 - loop * 8, p(1, 1.5), '#277f90', 20); mid(300, 196, p(0, .5), '#06343e', 22); g.restore();
  if (dith) { const cols = ['#06343e', '#277f90', '#3cc4dc', '#9de2ee', '#ffffff'].map(hex), L = c => c[0] * .3 + c[1] * .6 + c[2] * .1, lv = cols.map(L), im = g.getImageData(0, 0, w, h), d = im.data, M = TH[o.dither] || TH.blue, n = M.length; for (let i = 0, j = 0; i < d.length; i += 4, j++) { const v = L([d[i], d[i + 1], d[i + 2]]); let q = 0; while (q < 3 && v > lv[q + 1]) q++; const f = clamp((v - lv[q]) / (lv[q + 1] - lv[q])), c = cols[f > (q < 2 ? .5 : clamp(.5 + (M[(j / w | 0) % n][j % w % n] - .5) * .94, .03, .97)) ? q + 1 : q]; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; } g.putImageData(im, 0, 0); }
  const N = word(); if (!N) return; const c = Math.max(1, Math.floor(w * .8 / N.w)), x0 = Math.floor((w - N.w * c - 1) / 2), y0 = Math.round(cy + 158 * k) + (o.gap | 0), B = TH.bayer4;
  N.L.forEach((l, i) => { const f = Math.floor((t - 1.5 - i * .09) * 15); if (f < 0) return; const dens = [.25, .5, .75, 1][Math.min(3, f)], dy = [-9, -6, -3, 0, 1, 1, -1, 0][Math.min(7, f)], col = f < 3 ? '#ffffff' : f < 5 ? '#9de2ee' : f < 6 ? '#277f90' : '#06343e';
    for (const [a, b] of l.px) { const sq = f === 4 && b < 3 ? 1 : 0; for (let yy = 0; yy < c; yy++) for (let xx = 0; xx < c; xx++) { const X = x0 + (l.x + a) * c + xx, Y = y0 + (b + dy + sq) * c + yy; if (dens < 1 && B[Y & 3][X & 3] > dens) continue; const s = ((t - 2.9) % 3.2) * 70 - (l.x + a) - b * .6, glint = t > 2.9 && s > 0 && s < 5 && B[Y & 3][X & 3] < (s < 1.5 || s > 3.5 ? .45 : .95); g.fillStyle = glint ? '#ffffff' : col; g.fillRect(X, Y, 1, 1); } } });
};
