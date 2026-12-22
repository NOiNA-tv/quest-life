// The big celebration: once a day the first great milestone takes the whole screen.
/* global QL */
import { $, still, now, play, opt } from './fx.js';
const N = QL.TH.blue, badge = document.createElement('canvas'); let cur = null, done = null, end = 0;
export const staging = () => !!cur;
export function celebrate(m, label, coins, then) {
  const el = $('#stage'); cur = { m, at: now(), boss: m.how === 'full' && opt.wow && !still }; done = then; el.className = 'in' + (cur.boss ? ' boss' : ''); el.innerHTML = `<canvas aria-hidden="true"></canvas><div><b>${m.n}</b><p></p>${coins ? `<bdi>+${coins}</bdi>` : ''}</div>`; el.querySelector('p').textContent = label || m.d; el.showPopover?.(); play('stage'); if (m.how === 'sky') setTimeout(() => cur && play('pour'), 700); end = setTimeout(close, still ? 2600 : 4200 + (cur.boss ? 1100 : 0));
}
function close() { if (!cur) return; clearTimeout(end); cur = null; const el = $('#stage'); el.className = 'out'; setTimeout(() => { if (cur) return; el.hidePopover?.(); el.innerHTML = ''; done?.(); }, still ? 0 : 300); }
$('#stage').onclick = close;
export function drawStage(t, look, sky) {
  if (!cur) return; const c = $('#stage canvas'), m = cur.m, W = innerWidth, H = innerHeight; QL.drawScene(c, { ...look, time: 'night', weather: m.sym === 'storm' ? 'rain' : look.sky === 'snow' ? 'snow' : 'sun' }, sky, { cssW: W, cssH: H, ground: .9, calmTo: 0 });
  const g = c.getContext('2d'), w = c.width, h = c.height, q0 = still ? 3 : Math.floor((t - cur.at) * 12) / 12, q = q0 - (cur.boss ? 1.1 : 0), cx = w / 2, cy = h * .4; g.imageSmoothingEnabled = false; if (q < 0) return boss(g, w, h, q0, m); QL.badge(badge, m, t); let sz = 96;
  if (m.how === 'full') { const r = Math.min(1, q / .5) * h * .55; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > r) continue; const ray = Math.sin(Math.atan2(dy, dx) * 9 + (still ? 0 : t * 1.2)) > 0, th = N[y & 31][x & 31]; if ((ray ? .95 : .55) - d / w * .8 > th) { g.fillStyle = ray ? (th > .5 ? '#ffd84d' : '#f28b38') : '#6a2fb5'; g.fillRect(x, y, 1, 1); } } sz = q < .6 ? 48 : q < .7 ? 144 : 96; }
  else for (let i = 0; i < 7; i++) { const z = q * .55 - i * .17; if (z < 0) continue; const f = z % 1, s = Math.floor(z), x = w * (.08 + Math.abs(Math.sin((i + s * 7) * 33.3)) * .84), y0 = h * (.08 + Math.abs(Math.sin((i + s * 3) * 17.7)) * .4); g.fillStyle = ['#ffd84d', '#ff7ad9', '#3cc4dc', '#ffffff', '#a98bff'][(i + s) % 5];
    if (f < .3) g.fillRect(x, h * .85 - (h * .85 - y0) * (f / .3), 2, 5); else for (let k = 0; k < 22; k++) { const a = k * .571, d = (k % 2 ? 40 : 25) * (1 - (1 - (f - .3) / .7) ** 3); if (f > .72 && (k + Math.floor(t * 12)) % 2) continue; const e = f < .6 ? 2 : 1; g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y0 + Math.sin(a) * d + (f - .3) ** 2 * 30), e, e); } }
  if (q > .4) g.drawImage(badge, Math.round(cx - sz / 2), Math.round(cy - sz / 2), sz, sz);
  if (m.k === 'house' && q > .5) crowd(g, w, h, t);
}
function boss(g, w, h, k, m) { // a fighting game's intro card before the big one: two bars slam in, a flash, then the medal
  const e = z => 1 - (1 - Math.min(1, Math.max(0, z))) ** 3, a = e(k / .28), b = e((k - .1) / .28), sk = h * .05; g.direction = 'ltr'; g.fillStyle = '#0a0620cc'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 18; i++) { const y = (i * 53 % 97) / 97 * h, x = ((k * 2.6 + i * .37) % 1) * w * 1.6 - w * .3; g.fillStyle = i % 3 ? '#a98bff55' : '#ffffff66'; g.fillRect(Math.round(x), Math.round(y), Math.round(w * .18), 1); }
  const bar = (y0, y1, dx, c, txt, size, col) => { g.fillStyle = c; g.beginPath(); g.moveTo(dx - sk, y1); g.lineTo(dx + w + sk, y1); g.lineTo(dx + w + sk * 2, y0); g.lineTo(dx, y0); g.fill(); g.font = `700 ${size}px Silkscreen, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1c0f3d'; g.fillText(txt, dx + w / 2 + 2, (y0 + y1) / 2 + 2); g.fillStyle = col; g.fillText(txt, dx + w / 2, (y0 + y1) / 2); };
  bar(h * .3, h * .42, -w + a * w, '#ff7ad9', 'MILESTONE!', Math.round(h * .05), '#fffbe0'); bar(h * .46, h * .6, w - b * w, '#3cc4dc', m.n.toUpperCase(), Math.round(Math.min(h * .065, w * 1.6 / Math.max(6, m.n.length))), '#ffd84d');
  if (k > .78 && k < .95) { g.fillStyle = k < .86 ? '#ffffff' : '#ffffff88'; g.fillRect(0, 0, w, h); }
}
function crowd(g, w, h, t) { // Full House: a crowd of small coins cheers along the bottom
  const n = 9, r = Math.max(4, Math.round(w / 48)); for (let i = 0; i < n; i++) { const x = Math.round(w * (i + .5) / n), up = !still && (Math.floor(t * 7) + i * 3) % 5 < 2, y = Math.round(h * .9) - (up ? r * 2 : 0);
    for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u + .5, v + .5); if (d > r) continue; g.fillStyle = d > r - 1 ? '#7a3b1c' : u + v < -r * .6 ? '#fffbe0' : '#ffc93a'; g.fillRect(x + u, y + v, 1, 1); }
    g.fillStyle = '#1c0f3d'; g.fillRect(x - Math.ceil(r / 2), y - 1, 1, up ? 1 : 2); g.fillRect(x + Math.floor(r / 2), y - 1, 1, up ? 1 : 2); g.fillStyle = '#7a3b1c'; for (const s of [-1, 1]) for (let j = 1; j <= r; j++) g.fillRect(x + s * (r + Math.floor(j / 2)), y - (up ? j : -j / 2), 1, 1); }
}
