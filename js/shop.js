// The shop: what coins can buy. A purchase is a row in the coin ledger, kept apart from what was earned,
// so the lifetime total never drops; the wallet is what was earned minus what was spent.
/* global QL */
import { px } from './px.js';
import { esc, ymd, fromYmd, addDays, longDate, uid } from './util.js';
import { L, put, drop, has, pref, setPref, dayRows, sum, total, spent, bought } from './ledger.js';
import { still, play, boing, dress as paint, coinSheet, CHEST_OPEN, pxsvg } from './fx.js';
import { machine } from './mystery.js';

export const SKINS = { // what can be worn; the first of each kind is the original and free. The rest come out of the machine, one draw at a time
  coin: { n: 'עיצובי מטבע', pre: 'מטבע', c: 800, e: '🪙', l: { peng: 'פינגווין', ghost: 'רוח', heart: 'אפרסק', hamin: 'ביצה חומה', cat: 'חתול', smile: 'סמיילי הפוך', egg: 'חציל', shroom: 'פטרייה' }, hush: ['hamin', 'shroom'] },
  scheme: { n: 'סכמות צבעים', pre: 'צבעי', c: 1200, e: '🎨', l: { arcade: 'ארקייד', pastel: 'פסטל', handheld: 'קונסולה', cyan: 'ציאן', redscope: 'תלת־אדום', bubble: 'מסטיק', amber: 'מסוף ענבר', grape: 'ענבים וליים' }, hush: [] },
  sky: { n: 'שמיים מיוחדים', pre: 'שמיים:', c: 1500, e: '🌌', l: { real: 'אמיתיים', snow: 'שלג', space: 'חלל', aurora: 'זוהר', deep: 'מעמקים', rainbow: 'קשת בענן', fireworks: 'זיקוקים', meteors: 'מטר מטאורים' }, hush: ['fireworks', 'meteors'] },
}; /* hush: secret until drawn, its picture pixelated and its name ??? */
export const REAL = [['dessert', '🍨', 'קינוח מוגזם', 1000], ['plugin', '🔌', 'תוסף לאפטר', 5000], ['font', '🔤', 'פונט', 10000], ['forest', '🍄', 'פטריות ביער', 15000], ['massage', '🧴', 'מסאז׳', 20000]].map(([id, e, n, c]) => ({ id, e, n, c }));
const ON = '<svg class="tag" viewBox="0 0 9 9" aria-hidden="true"><path fill="#06343e" d="M2 0h5v1h1v1h1v5h-1v1h-1v1h-5v-1h-1v-1h-1v-5h1v-1h1z"/><path fill="#fff" d="M6 2h1v1h1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v1h1v-1h1v-1h1z"/></svg>',
  OWN = '<svg class="tag" viewBox="0 0 9 9" aria-hidden="true"><path fill="#ffac80" d="M0 0h7v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1z"/><path fill="#7a3a1c" d="M7 0h1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1v-1h1z"/></svg>',
  LOCK = pxsvg(['..ooooo..', '.oo...oo.', '.o.....o.', '.o.....o.', 'ooooooooo', 'oyyyyyyyo', 'oyyyoyyyo', 'oyyyoyyyo', 'ossssssso', 'ooooooooo'], { o: '#06142a', y: '#c4d3e8', s: '#8fa3c4' }, 'tag lock');
const SHIELD = { id: 'shield', e: '🛡️', n: 'מגן רצף', c: 600 }, num = n => n.toLocaleString('en-US'), first = k => Object.keys(SKINS[k].l)[0];

export const wallet = () => total() - spent();
const rowOf = (k, v) => `s|${k}|${v}`; // the same id on every device, so nothing is bought twice
export const owns = (k, v) => v === first(k) || has(rowOf(k, v)) || (k === 'sky' && ['snow', 'space', 'aurora'].includes(v) && has('s|sky')); // before 0.9.28 one purchase opened those three skies
const drawn = k => Object.keys(SKINS[k].l).slice(1).filter(v => owns(k, v)).length;
export const cost = k => Math.round(SKINS[k].c * (1 + .2 * drawn(k)) / 50) * 50; // each draw in a category costs a fifth more than the first
export const worn = k => { const v = pref('wear:' + k, ''); return SKINS[k].l[v] && owns(k, v) ? v : first(k); };
const complete = k => Object.keys(SKINS[k].l).every(v => owns(k, v));
export const ripe = () => { const w = wallet(); return [SHIELD, ...Object.keys(SKINS).filter(k => !complete(k)).map(id => ({ id, e: SKINS[id].e, n: SKINS[id].n, c: cost(id) })), ...REAL].filter(g => g.c <= w); };

/* ---------- shields: each one guards a ritual, and is spent only when it really saves a week ---------- */
export const shields = () => bought().filter(r => r.id.startsWith('s|shield|')).map(r => ({ r, s: pref('sh:' + r.id, {}) }));
export function covers() { const m = new Map(); shields().forEach(({ s }) => { if (s.d) (m.get(s.h) || m.set(s.h, new Set()).get(s.h)).add(s.d); }); return m; } // ritual → the days it doesn't count as missed

/* ---------- putting on what was bought ---------- */
let wearing = '';
export function dress(look) { const k = ['coin', 'scheme', 'sky'].map(worn), sig = k.join(); if (sig === wearing) return false; wearing = sig; paint(k[0], QL.SCHEMES[k[1]]); look.palette = QL.SCHEMES[k[1]].pal; look.sky = k[2] === 'real' ? '' : k[2]; return true; }

/* ---------- the page ---------- */
const pace = day => { let n = 0, age = 0; for (let i = 0; i < 28; i++) { const v = sum(dayRows(ymd(addDays(day, -i)))); n += v; if (v) age = i + 1; } return age < 7 ? 0 : n / age; };
const span = n => (n <= 1 ? 'עוד יום' : n === 2 ? 'עוד יומיים' : n < 14 ? `עוד ${n} ימים` : n < 70 ? `עוד ${Math.round(n / 7)} שבועות` : `עוד ${Math.round(n / 30)} חודשים`);
const price = c => `<b class="pr"><bdi>${num(c)}</bdi></b>`;
const row = (g, w, p, canvas, extra = '') => { const left = g.c - w; return `<button class="good${left > 0 ? '' : ' can'}" data-buy="${g.id}" style="--p:${Math.max(0, Math.min(100, Math.floor(w / g.c * 100)))}%"><canvas ${canvas}></canvas><span><b>${g.n}</b>${extra}<small>${left > 0 ? `חסרים <bdi>${num(left)}</bdi>${p ? ` · ${span(Math.ceil(left / p))}` : ''}` : 'אפשר לקנות'}</small><i></i></span>${price(g.c)}</button>`; };

export const fresh = () => { const s = pref('shopSeen') || []; return ripe().filter(g => !s.includes(g.id)); }; // prizes that came within reach since the shop was last opened
export function page(ctx, top = 0) {
  { const r = ripe().map(g => g.id).sort(), s = pref('shopSeen') || []; if (r.join() !== [...s].sort().join()) setPref('shopSeen', r); } // opening the shop is seeing them
  const w = wallet(), p = pace(ctx.day), sh = shields(), hist = [...bought()].sort((a, b) => b.t - a.t);
  const opts = k => Object.entries(SKINS[k].l).map(([v, n]) => { const o = owns(k, v), on = worn(k) === v, z = !o && SKINS[k].hush.includes(v), nm = z ? '???' : n;
    return `<button class="opt${o ? '' : ' lk'}" data-k="${k}" data-v="${v}" aria-pressed="${on}" aria-label="${nm}, ${on ? 'בשימוש' : o ? 'שלך, להחליף אליו' : 'נעול, יוצא במכונה'}">${on ? ON : o ? OWN : LOCK}<canvas data-c="${k}:${v}"${o ? '' : ' data-l="1"'}${z ? ' data-z="1"' : ''}></canvas><b>${nm}</b></button>`; }).join(''); /* a tick on the one in use, a folded corner on the others that are yours, a lock on what the machine still holds */
  const guards = sh.filter(x => !x.s.d).map(x => `${esc(x.s.e)} ${esc(x.s.n)}`), $$ = ctx.sheet(`<div class="bh2"><h2>חנות</h2></div>
<div class="purse"><canvas data-c="pile"></canvas><div><b><bdi>${num(w)}</bdi></b><small>בארנק${spent() ? ` · נאספו <bdi>${num(total())}</bdi>` : ''}</small></div></div>
<h3>באפליקציה</h3>${row(SHIELD, w, p, 'data-c="shield"', `<small>מכסה עוד יום אחד שהוחמץ</small>${guards.length ? `<small class="grd">שומר על ${guards.join(', ')}</small>` : ''}`)}
${Object.keys(SKINS).map(k => { const s = SKINS[k], full = complete(k), c = cost(k), left = c - w; return `<div class="skin"><h4>${s.n}${full ? '' : price(c)}</h4><div class="opts">${opts(k)}</div>${full ? '<p class="full"><b>הושלם</b></p>' : `<button class="big draw${left > 0 ? ' poor' : ''}" data-draw="${k}">${left > 0 ? `חסרים <bdi>${num(left)}</bdi>${p ? ` · ${span(Math.ceil(left / p))}` : ''}` : 'לסובב את המכונה'}</button>`}</div>`; }).join('')}
<h3>במציאות</h3>${REAL.map(g => row(g, w, p, `data-c="e:${g.e}"`)).join('')}
${hist.length ? `<h3>מה נקנה</h3><ul class="hist">${hist.map(r => { const s = r.id.startsWith('s|shield|') && pref('sh:' + r.id, {}); return `<li><span>${esc(r.e)}</span><div><b>${esc(r.n)}</b><small>${longDate(fromYmd(r.day))}${s ? (s.d ? ` · הציל את ${esc(s.n)}` : ` · שומר על ${esc(s.n)}`) : ''}</small></div><bdi>${num(r.c)}</bdi>${s?.d ? '<i></i>' : `<button data-undo="${esc(r.id)}" aria-label="ביטול הקנייה של ${esc(r.n)}">ביטול</button>`}</li>`; }).join('')}</ul>` : ''}`, 'חנות', 'full shop', 'shop');
  const root = $$('div'), dlg = root.parentElement, again = () => page(ctx, dlg.scrollTop); dlg.scrollTop = top;
  root.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if ('back' in d) return ctx.back();
    if (d.buy) return confirm(ctx, d.buy === 'shield' ? SHIELD : REAL.find(g => g.id === d.buy), dlg.scrollTop);
    if (d.draw) return slot(ctx, d.draw, dlg.scrollTop);
    if (d.k) { if (!owns(d.k, d.v)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; } if (worn(d.k) === d.v) return; setPref('wear:' + d.k, d.v); play(d.k === 'coin' ? 'clink' : 'sand'); ctx.worn(); return again(); }
    if (d.undo) { if (!b.classList.contains('sure')) { root.querySelectorAll('.sure').forEach(x => { x.classList.remove('sure'); x.textContent = 'ביטול'; }); b.classList.add('sure'); b.textContent = 'בטוח? להחזיר'; return; } const r = L.rows[d.undo], n = drop(d.undo); play('undo'); ctx.worn(); ctx.bought(); again(); ctx.say('px:undo', 'הקנייה בוטלה', r.n, n); } };
  ctx.draw(drawer(root, ctx, w));
}

/* ---------- the machine: one draw from what this category still holds ---------- */
export function trial(ctx, k) { const s = SKINS[k], all = Object.keys(s.l).slice(1); // a spin for testing (the lab): nothing is paid, nothing changes
  machine(ctx, { k, s, num, test: true, price: () => cost(k), wallet: () => Infinity, pool: () => all, buy: async () => true, view: v => ctx.view(k, v), leave: () => page(ctx) }); }
function slot(ctx, k, top) { const s = SKINS[k], c = cost(k); let got = '';
  machine(ctx, { k, s, num, price: () => c, wallet, pool: () => Object.keys(s.l).filter(v => !owns(k, v)),
    buy: async v => { await ctx.ready(); if (wallet() < c || owns(k, v)) return false; const n = `${s.pre} ${s.l[v]}`; put({ id: rowOf(k, v), day: ctx.key(), k: 4, e: s.e, n, c }); got = v; ctx.bought(rowOf(k, v), { ...s, id: k, v, n, c }); return true; }, // paid at the pull; worn once it is shown
    view: v => ctx.view(k, v),
    leave: () => { if (got) { setPref('wear:' + k, got); ctx.worn(); } page(ctx, top); } });
}

function confirm(ctx, g, top) {
  const w = wallet(), left = g.c - w, isS = g.id === 'shield', p = pace(ctx.day), l = isS ? ctx.rituals() : []; let h = null;
  const pic = isS ? 'shield' : g.v ? `${g.id}:${g.v}` : `e:${g.e}`;
  const $$ = ctx.sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה לחנות">${px('chevron-right')}</button><h2 data-back>${g.n}</h2></div><div class="deal"><canvas class="${g.v && g.id !== 'coin' ? 'wide' : ''}" data-c="${pic}"></canvas>${price(g.c)}
${isS ? '<p>ברצף של שבוע מותרת החמצה אחת. המגן מכסה עוד אחת, ונשמר עד שהוא באמת מציל שבוע.</p>' : ''}</div>
${isS && left <= 0 ? `<h3>על איזה טקס לשמור?</h3><div class="ward">${l.map(x => `<button data-h="${esc(x.id)}" aria-pressed="false">${esc(x.emoji)} ${esc(x.name)}</button>`).join('') || '<p>צריך טקס אחד לפחות.</p>'}</div>` : ''}
<button class="big" data-ok ${left > 0 || isS ? 'disabled' : ''}>${left > 0 ? `חסרים ${num(left)}${p ? ` · ${span(Math.ceil(left / p))}` : ''}` : 'לקנות'}</button>${left > 0 ? '' : `<p class="after">יישארו בארנק <bdi>${num(-left)}</bdi></p>`}`, g.n, 'shop');
  const root = $$('div'); root.onclick = async e => { const b = e.target.closest('button,h2[data-back]'), d = b?.dataset; if (!b) return; if ('back' in d) return page(ctx, top); /* the arrow or the name goes back */
    if (d.h) { h = l.find(x => x.id === d.h); root.querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-ok]').disabled = false; return play('tab'); }
    if ('ok' in d) { b.disabled = true; await ctx.ready(); if (!b.isConnected) return; if (wallet() < g.c || (g.v && owns(g.id, g.v))) return page(ctx, top); // another device may have bought meanwhile
      const id = g.v ? rowOf(g.id, g.v) : `s|${g.id}|${uid()}`; if (isS) setPref('sh:' + id, { h: h.id, n: h.name, e: h.emoji, d: '', at: '' }); put({ id, day: ctx.key(), k: 4, e: g.e, n: g.n, c: g.c }); if (g.v) setPref('wear:' + g.id, g.v);
      play('stage'); ctx.worn(); page(ctx, top); ctx.say(g.e, g.v || isS ? 'נקנה!' : 'נקנה! מגיע לך', g.n, -g.c); ctx.bought(id, g); } };
  ctx.draw(drawer(root, ctx, w));
}

const tiny = document.createElement('canvas');
export const pixelate = (c, b) => { const w = Math.ceil(c.width / b), h = Math.ceil(c.height / b); tiny.width = w; tiny.height = h; const t = tiny.getContext('2d'), g = c.getContext('2d'); t.imageSmoothingEnabled = true; t.clearRect(0, 0, w, h); t.drawImage(c, 0, 0, w, h); g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height); g.drawImage(tiny, 0, 0, w, h, 0, 0, w * b, h * b); }; // a secret stays a blur of big pixels
export const lockTone = c => { const g = c.getContext('2d', { willReadFrequently: true }), w = c.width, im = g.getImageData(0, 0, w, c.height), d = im.data, R = QL.LOCKRAMP, n = R.length - 1, B = QL.TH.blue; // the milestones' locked blue-grey, by brightness, dithered
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const p = i / 4, x = p % w, y = (p / w) | 0, l = (d[i] * .3 + d[i + 1] * .55 + d[i + 2] * .15) / 255, k = Math.max(0, Math.min(n, Math.floor(l * n * 1.2 + .5 + (B[y & 31][x & 31] - .5) * .9))); d[i] = R[k][0]; d[i + 1] = R[k][1]; d[i + 2] = R[k][2]; } g.putImageData(im, 0, 0); };
const drawer = (root, ctx, w) => { // what moves on the page; small scenes take turns, so a phone has time for them
  const cs = [...root.querySelectorAll('[data-c]')].map(c => [c, ...c.dataset.c.split(':')]), hide = c => { if (c.dataset.z) pixelate(c, c.width > 60 ? 7 : 6); if (c.dataset.l) lockTone(c); }, pile = new QL.Pile(document.createElement('canvas'), .65); let last = -1, n = 0;
  cs.forEach(([c, k, v]) => { if (k === 'pile') { pile.cv = c; c.width = 112; c.height = 66; pile.set(Math.max(0, w), 0, true); c.onclick = () => boing(pile); } if (k === 'e') QL.emoji(c, v); if (k === 'coin') c.width = c.height = 55; });
  return (t, sky) => { if (pile.hopping(t)) pile.draw(t); if (t - last < 1 / 12) return; last = t; n++; cs.forEach(([c, k, v], i) => { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (k === 'pile') pile.draw(t); if (k === 'shield') QL.badge(c, { frame: 'shield', sym: 'star', ramp: 'cyan' }, t);
    if (k === 'coin') { const g = c.getContext('2d'); g.clearRect(0, 0, 55, 55); QL.blit(g, coinSheet(v), still ? 0 : t * .55 + i * .2, 27.5, 27.5, 55); hide(c); }
    if ((k === 'scheme' || k === 'sky') && (n % 3 === i % 3 || n < 2)) { QL.drawScene(c, ctx.view(k, v), sky, { cssW: c.clientWidth, cssH: c.clientHeight, ground: .84, calmTo: 0 }); hide(c); } }); };
};
