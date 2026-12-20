// The big celebration: once a day the first great milestone takes the whole screen.
/* global QL */
import { $, still, now, play } from './fx.js';
const N = QL.TH.blue, badge = document.createElement('canvas'); let cur = null, done = null, end = 0;
export const staging = () => !!cur;
export function celebrate(m, label, coins, then) {
  const el = $('#stage'); cur = { m, at: now() }; done = then; el.className = 'in'; el.innerHTML = `<canvas aria-hidden="true"></canvas><div><b>${m.n}</b><p></p>${coins ? `<bdi>+${coins}</bdi>` : ''}</div>`; el.querySelector('p').textContent = label || m.d; el.showPopover?.(); play('stage'); if (m.how === 'sky') setTimeout(() => cur && play('pour'), 700); end = setTimeout(close, still ? 2600 : 4200);
}
function close() { if (!cur) return; clearTimeout(end); cur = null; const el = $('#stage'); el.className = 'out'; setTimeout(() => { if (cur) return; el.hidePopover?.(); el.innerHTML = ''; done?.(); }, still ? 0 : 300); }
$('#stage').onclick = close;
export function drawStage(t, look, sky) {
  if (!cur) return; const c = $('#stage canvas'), m = cur.m, W = innerWidth, H = innerHeight; QL.drawScene(c, { ...look, time: 'night', weather: m.sym === 'storm' ? 'rain' : look.sky === 'snow' ? 'snow' : 'sun' }, sky, { cssW: W, cssH: H, ground: .9, calmTo: 0 });
  const g = c.getContext('2d'), w = c.width, h = c.height, q = still ? 3 : Math.floor((t - cur.at) * 12) / 12, cx = w / 2, cy = h * .4; g.imageSmoothingEnabled = false; QL.badge(badge, m, t); let sz = 96;
  if (m.how === 'full') { const r = Math.min(1, q / .5) * h * .55; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > r) continue; const ray = Math.sin(Math.atan2(dy, dx) * 9 + (still ? 0 : t * 1.2)) > 0, th = N[y & 31][x & 31]; if ((ray ? .95 : .55) - d / w * .8 > th) { g.fillStyle = ray ? (th > .5 ? '#ffd84d' : '#f28b38') : '#6a2fb5'; g.fillRect(x, y, 1, 1); } } sz = q < .6 ? 48 : q < .7 ? 144 : 96; }
  else for (let i = 0; i < 7; i++) { const z = q * .55 - i * .17; if (z < 0) continue; const f = z % 1, s = Math.floor(z), x = w * (.08 + Math.abs(Math.sin((i + s * 7) * 33.3)) * .84), y0 = h * (.08 + Math.abs(Math.sin((i + s * 3) * 17.7)) * .4); g.fillStyle = ['#ffd84d', '#ff7ad9', '#3cc4dc', '#ffffff', '#a98bff'][(i + s) % 5];
    if (f < .3) g.fillRect(x, h * .85 - (h * .85 - y0) * (f / .3), 2, 5); else for (let k = 0; k < 22; k++) { const a = k * .571, d = (k % 2 ? 40 : 25) * (1 - (1 - (f - .3) / .7) ** 3); if (f > .72 && (k + Math.floor(t * 12)) % 2) continue; const e = f < .6 ? 2 : 1; g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y0 + Math.sin(a) * d + (f - .3) ** 2 * 30), e, e); } }
  if (q > .4) g.drawImage(badge, Math.round(cx - sz / 2), Math.round(cy - sz / 2), sz, sz);
}
