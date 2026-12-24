// The prize machine: one lever, one reel. Pull the lever down; the reel runs through what this category still holds
// and stops on one of them. Pixel art at the machine's own size, scaled up whole.
/* global QL */
import { still, play, coinSheet } from './fx.js';
import { pixelate } from './shop.js';

const N = QL.TH.blue, W = 120, H = 156, WX = 18, WY = 44, WW = 66, WH = 64, CH = 46, // the reel's window, and one prize's height on the strip
  RGB = h => QL.RGB(h), C = { body: ['#2a1a66', '#5b3fc4', '#8a6ef0'], trim: ['#7a3b1c', '#f28b38', '#ffd84d', '#fffbe0'], glass: '#0a0620', strip: ['#c9c2e8', '#efeaff', '#fff'], knob: ['#7a1030', '#e8314f', '#ff8aa0'], bulb: ['#5a2a10', '#ffd84d', '#fff6c0'], pink: '#ff7ad9', cyan: '#3cc4dc' };
const hum = p => navigator.userActivation?.hasBeenActive && navigator.vibrate?.(p); // the phone shakes with the lever, if it may
const QM = ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..']; // a question mark for the marquee

export function machine(ctx, kit) {
  const { s } = kit, c0 = kit.price(), poor = c0 > kit.wallet(), pool = kit.pool(), rows = [];
  const $$ = ctx.sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה לחנות">›</button><h2 data-back>${s.n}</h2></div>
<div class="mbox"><canvas class="mach" width="${W}" height="${H}" tabindex="0" role="button" aria-label="${poor ? 'אין מספיק מטבעות למשיכה' : 'הידית: למשוך למטה'}"></canvas><div class="won" aria-live="polite"></div></div>
<div class="sp${poor ? ' poor' : ''}"><b class="pr"><bdi>${kit.num(c0)}</bdi></b><small>${poor ? `חסרים <bdi>${kit.num(c0 - kit.wallet())}</bdi>` : 'מושכים את הידית למטה'}</small></div>`, s.n, 'full shop slot', 'shop');
  const root = $$('div'), dlg = root.parentElement, cv = root.querySelector('.mach'), g = cv.getContext('2d'), won = root.querySelector('.won'), sp = root.querySelector('.sp');
  let phase = 'idle', pull = 0, drag = null, spring = 0, p = 0, from = 0, to = 0, t0 = 0, tick = 0, v = '', shownAt = 0, last = 0, T = 0, parts = [];

  /* ---------- the strip: every prize this category still holds, grey; a secret one blurred ---------- */
  const thumb = (x, color) => { const c = document.createElement('canvas'); c.width = 48; c.height = 40; const q = c.getContext('2d');
    if (kit.k === 'coin') QL.blit(q, coinSheet(x, 18), 0, 24, 20, 37); else { const sc = document.createElement('canvas'); QL.drawScene(sc, { ...kit.view(x), px: 1.5 }, 2, { cssW: 72, cssH: 60, ground: .84, calmTo: 0 }); q.imageSmoothingEnabled = false; q.drawImage(sc, 0, 0, 48, 40); }
    if (!color && s.hush.includes(x)) pixelate(c, 6);
    if (!color) { const im = q.getImageData(0, 0, 48, 40), d = im.data; for (let i = 0; i < d.length; i += 4) { const y = d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15; d[i] = d[i + 1] = d[i + 2] = y * .9 + 14; } q.putImageData(im, 0, 0); }
    return c; };
  const order = [...pool].sort(() => Math.random() - .5); order.forEach(x => rows.push(thumb(x, false)));
  let live = null; const draw1 = (x, t) => { if (!live) live = document.createElement('canvas'), live.width = 48, live.height = 40; const q = live.getContext('2d'); q.clearRect(0, 0, 48, 40);
    if (kit.k === 'coin') QL.blit(q, coinSheet(x, 18), still ? 0 : t * .8, 24, 20, 37); else { const sc = draw1.sc ||= document.createElement('canvas'); QL.drawScene(sc, { ...kit.view(x), px: 1.5 }, t, { cssW: 72, cssH: 60, ground: .84, calmTo: 0 }); q.imageSmoothingEnabled = false; q.drawImage(sc, 0, 0, 48, 40); } return live; };

  /* ---------- drawing, pixel by pixel ---------- */
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const shade = (x, y, w, h, [lo, mid, hi]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = N[(y + j) & 31][(x + i) & 31], f = j / h, side = i / w; R(x + i, y + j, 1, 1, f > .62 + (n - .5) * .5 || side > .9 + (n - .5) * .2 ? lo : f < .14 + (n - .5) * .3 || side < .06 + (n - .5) * .1 ? hi : mid); } };
  const bulbs = (t, all) => { const pts = []; for (let x = 10; x <= 96; x += 6) pts.push([x, 25], [x, 144]); for (let y = 31; y <= 138; y += 6) pts.push([8, y], [98, y]); const k = Math.floor(t * (phase === 'spin' ? 18 : 6));
    pts.forEach(([x, y], i) => { const on = all ? Math.floor(t * 8) % 2 === 0 : (i + k) % 3 === 0; R(x, y, 2, 2, on ? C.bulb[1] : C.bulb[0]); if (on) R(x, y, 1, 1, C.bulb[2]); }); };
  function frame(t) {
    g.clearRect(0, 0, W, H);
    shade(6, 22, 96, 126, C.body); R(6, 22, 96, 1, C.trim[2]); R(6, 147, 96, 1, C.body[0]); // the cabinet
    R(12, 4, 84, 20, C.trim[0]); R(13, 5, 82, 18, '#1c0f3d'); for (let x = 13; x < 95; x++) if (N[5][x & 31] < .2) R(x, 5, 1, 1, '#3a2580'); // the marquee
    [0, 1, 2].forEach(i => QM.forEach((r, y) => [...r].forEach((ch, x) => ch === '#' && R(36 + i * 14 + x * 2 - (i === 1 ? 0 : 0), 7 + y * 2 + Math.round(Math.sin(t * 5 + i * 1.3) * (phase === 'won' ? 1.5 : .6)), 2, 2, (Math.floor(t * 3) + i) % 3 === 0 && phase !== 'idle' ? C.pink : C.trim[2]))));
    bulbs(t, phase === 'won');
    R(WX - 3, WY - 3, WW + 6, WH + 6, C.trim[1]); R(WX - 2, WY - 2, WW + 4, WH + 4, C.trim[2]); R(WX - 1, WY - 1, WW + 2, WH + 2, C.trim[0]); R(WX, WY, WW, WH, C.glass); // the window
    g.save(); g.beginPath(); g.rect(WX, WY, WW, WH); g.clip();
    R(WX + 4, WY, WW - 8, WH, C.strip[1]); const mid = WY + WH / 2, sp = phase === 'spin' ? Math.abs(p - (frame.lp ?? p)) / Math.max(1 / 60, t - (frame.lt ?? t)) : 0; frame.lp = p; frame.lt = t;
    for (let j = -2; j <= 2; j++) { const i = Math.floor(p) + j, y = mid + (i - p) * CH, n = ((i % rows.length) + rows.length) % rows.length, img = phase === 'won' && i === to ? draw1(v, t) : rows[n];
      if (sp > 5) { g.globalAlpha = .3; g.drawImage(img, WX + 9, Math.round(y - 20 - 6)); g.drawImage(img, WX + 9, Math.round(y - 20 + 6)); g.globalAlpha = 1; } g.drawImage(img, WX + 9, Math.round(y - 20)); R(WX + 4, Math.round(y + CH / 2), WW - 8, 1, C.strip[0]); }
    for (let j = 0; j < 14; j++) for (let i = WX; i < WX + WW; i++) { const n = N[j & 31][i & 31], f = 1 - j / 14; if (n < f * .8) { R(i, WY + j, 1, 1, '#0a0620'); R(i, WY + WH - 1 - j, 1, 1, '#0a0620'); } } // the drum curves away, top and bottom
    for (let i = WX + 6; i < WX + WW - 10; i += 1) if ((i + Math.floor(t * 20)) % 23 < 2) R(i, WY + 16, 1, 1, '#ffffff'); // a glint on the glass
    g.restore();
    [[WX - 6, 1], [WX + WW + 3, -1]].forEach(([x, d]) => { for (let k = 0; k < 4; k++) R(x + (d > 0 ? k : 3 - k), WY + WH / 2 - 3 + k, 1, 7 - 2 * k, phase === 'won' && Math.floor(t * 8) % 2 ? '#fff' : C.pink); }); // the line it pays on
    R(30, 118, 48, 14, C.trim[0]); R(31, 119, 46, 12, '#120830'); R(36, 124, 36, 2, C.trim[1]); // the tray
    const ky = 40 + pull * 64; R(103, 68, 9, 16, C.trim[0]); R(104, 69, 7, 14, C.trim[1]); R(104, 69, 7, 2, C.trim[3]); // the lever: its mount, rod and knob
    const top = Math.min(ky, 74), bot = Math.max(ky, 74); R(106, top, 3, bot - top, '#c4d3e8'); R(106, top, 1, bot - top, '#ffffff');
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r > 6.3) continue; const n = N[(y + 40) & 31][(x + 40) & 31], l = (x + y) / 9; R(107 + x, ky + y, 1, 1, l < -.55 + (n - .5) * .3 ? C.knob[2] : l > .35 + (n - .5) * .3 ? C.knob[0] : C.knob[1]); }
    R(104, ky - 4, 2, 2, '#fff');
    parts = parts.filter(q => q.life > 0); parts.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += .12; q.life--; R(q.x, q.y, q.s, q.s, q.c); }); // the confetti
  }

  /* ---------- the pull ---------- */
  const at = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H, h: r.height }; };
  const deny = () => { play('buzz'); hum(60); sp.classList.remove('no'); void sp.offsetWidth; sp.classList.add('no'); };
  cv.onpointerdown = e => { if (phase !== 'idle') return; const a = at(e); if (a.x < 86) return; /* the lever's side of the machine */ if (poor) return deny(); drag = { y: e.clientY, h: a.h, k: 0 }; try { cv.setPointerCapture(e.pointerId); } catch { /* a pointer that is already gone */ } };
  cv.onpointermove = e => { if (!drag) return; pull = Math.min(1, Math.max(0, (e.clientY - drag.y) / (drag.h * .42))); const k = Math.floor(pull * 9); if (k > drag.k) { play('ratch', k); hum(6); } drag.k = Math.max(drag.k, k); };
  cv.onpointerup = cv.onpointercancel = () => { if (!drag) return; drag = null; if (pull > .72) go(); else spring = 1; };
  cv.onkeydown = e => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); if (phase !== 'idle') return; if (poor) return deny(); pull = 1; go(); };
  async function go() {
    phase = 'busy'; play('clunk'); hum(40); spring = 1; const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!(await kit.buy(pick))) { phase = 'idle'; return kit.leave(); } // another device took it meanwhile
    sp.querySelector('small').textContent = 'מסתובב…'; v = pick; const n = order.indexOf(v), len = rows.length; from = p; to = Math.floor(p) + Math.max(2, Math.ceil(20 / len)) * len + ((n - Math.floor(p)) % len + len) % len; t0 = T; tick = Math.floor(p); phase = 'spin';
  }
  const SPIN = still ? .4 : 3.4, HOLD = still ? 1.6 : 3.2;
  function land(t) {
    const x = Math.min(1, (t - t0) / SPIN), d = to - from, over = .28; p = x < .9 ? from + (d + over) * (1 - (1 - x / .9) ** 4) : to + over * Math.cos((x - .9) / .1 * Math.PI / 2);
    const k = Math.floor(p + .5); if (k !== tick) { tick = k; play('reel', 1 - x); }
    if (x < 1) return; p = to; phase = 'won'; shownAt = t; play('thunk'); setTimeout(() => play('jackpot'), 120); hum([30, 50, 30, 50, 120]);
    won.innerHTML = `<b>${s.l[v]}</b>`; sp.querySelector('small').textContent = 'שלך! כבר בשימוש'; won.classList.add('in'); cv.setAttribute('aria-label', `יצא: ${s.l[v]}`);
    for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, f = 1 + Math.random() * 2.6; parts.push({ x: WX + WW / 2, y: WY + WH / 2, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 1.6, s: Math.random() < .3 ? 2 : 1, life: 40 + Math.random() * 40 | 0, c: [C.pink, C.cyan, C.trim[2], '#fff', C.body[2], '#7be0a0'][i % 6] }); }
  }
  let out = false; function leave() { if (out) return; out = true; dissolve(dlg, () => kit.leave()); }
  root.onclick = e => { if (e.target.closest('[data-back]') && phase !== 'busy' && phase !== 'spin') { if (phase === 'won') return leave(); kit.leave(); } };

  ctx.draw(t => { T = t; if (t - last < 1 / 30) return; last = t;
    if (spring && !drag) { pull = Math.max(0, pull - .14); if (!pull) spring = 0; }
    if (phase === 'spin') land(t); if (phase === 'won' && t - shownAt > HOLD) leave(); frame(t); });
}

/* ---------- out of the machine: blue-noise pixels cover the page, then uncover the shop ---------- */
function dissolve(dlg, change) {
  const c = document.createElement('canvas'), k = 3, w = Math.ceil(innerWidth / k), h = Math.ceil(innerHeight / k), col = getComputedStyle(dlg).backgroundColor; c.width = w; c.height = h; c.className = 'veilpx'; document.body.append(c);
  const x = c.getContext('2d'), m = document.createElement('canvas'); m.width = m.height = 32; const mg = m.getContext('2d'), D = still ? 1 : 420; let t0 = performance.now(), back = false;
  const step = () => { const q = Math.min(1, (performance.now() - t0) / D), f = back ? 1 - q : q; mg.clearRect(0, 0, 32, 32); mg.fillStyle = col; for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (N[j][i] < f) mg.fillRect(i, j, 1, 1);
    x.clearRect(0, 0, w, h); x.fillStyle = x.createPattern(m, 'repeat'); x.fillRect(0, 0, w, h);
    if (q < 1) return requestAnimationFrame(step); if (!back) { change(); back = true; t0 = performance.now(); return requestAnimationFrame(step); } c.remove(); };
  requestAnimationFrame(step);
}
