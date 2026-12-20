// The shop: what coins can buy. A purchase is a row in the coin ledger, kept apart from what was earned,
// so the lifetime total never drops; the wallet is what was earned minus what was spent.
/* global QL */
import { esc, ymd, fromYmd, addDays, daysBetween, longDate, uid } from './util.js';
import { L, put, drop, has, pref, setPref, dayRows, sum, total, spent, bought } from './ledger.js';
import { runs } from './coins.js';
import { still, dots, play, dress as paint, coinSheet } from './fx.js';

export const SKINS = { // what can be worn; the first of each kind is the original and free
  coin: { n: 'עיצוב מטבע חדש', sub: 'כל עיצוב נקנה פעם אחת', c: 800, e: '🪙', l: { peng: 'פינגווין', ghost: 'רוח', heart: 'לב', cat: 'חתול' } },
  scheme: { n: 'סכמת צבעים', sub: 'לשמיים, לכפתורים ולחלונות', c: 1200, e: '🎨', l: { arcade: 'ארקייד', pastel: 'פסטל', handheld: 'קונסולה', cyan: 'ציאן' } },
  sky: { n: 'שמיים מיוחדים', sub: 'קנייה אחת פותחת את שלושתם', c: 2000, e: '🌌', once: true, l: { real: 'אמיתיים', snow: 'שלג', space: 'חלל', aurora: 'זוהר' } },
};
export const REAL = [['dessert', '🍨', 'קינוח מוגזם', 1000], ['plugin', '🔌', 'תוסף לאפטר', 5000], ['font', '🔤', 'פונט', 10000], ['forest', '🍄', 'פטריות ביער', 15000], ['massage', '🧴', 'מסאז׳', 20000]].map(([id, e, n, c]) => ({ id, e, n, c }));
const SHIELD = { id: 'shield', e: '🛡️', n: 'מגן רצף', c: 600 }, num = n => n.toLocaleString('en-US'), first = k => Object.keys(SKINS[k].l)[0];

export const wallet = () => total() - spent();
const rowOf = (k, v) => (SKINS[k].once ? `s|${k}` : `s|${k}|${v}`); // the same id on every device, so nothing is bought twice
export const owns = (k, v) => v === first(k) || has(rowOf(k, v));
export const worn = k => { const v = pref('wear:' + k, ''); return SKINS[k].l[v] && owns(k, v) ? v : first(k); };
const complete = k => Object.keys(SKINS[k].l).every(v => owns(k, v));
export const ripe = () => { const w = wallet(); return [SHIELD, ...Object.entries(SKINS).filter(([k]) => !complete(k)).map(([id, s]) => ({ id, ...s })), ...REAL].filter(g => g.c <= w); };

/* ---------- shields: each one guards a ritual, and is spent only when it really saves a week ---------- */
const shields = () => bought().filter(r => r.id.startsWith('s|shield|')).map(r => ({ r, s: pref('sh:' + r.id, {}) }));
export function covers() { const m = new Map(); shields().forEach(({ s }) => { if (s.d) (m.get(s.n) || m.set(s.n, new Set()).get(s.n)).add(s.d); }); return m; }
export function guard(day, habitById) { // → the shields that have just worked
  const out = [], today = ymd(day), won = (n, c) => runs(i => { const d = ymd(addDays(day, -i)); return c.has(d) || dayRows(d).some(r => r.k === 1 && r.n === n); }, 28, 7, 1);
  for (const { r, s } of shields()) { if (!s.h || (s.d && s.at !== today)) continue; const h = habitById(s.h), n = h?.name || s.n, c = new Set(shields().filter(x => x.r.id !== r.id && x.s.n === n && x.s.d).map(x => x.s.d)), base = won(n, c); let d = '';
    for (let i = 1; i < 9 && !d; i++) { const k = ymd(addDays(day, -i)); if (!c.has(k) && !dayRows(k).some(q => q.k === 1 && q.n === n) && won(n, new Set([...c, k])) > base) d = k; }
    if (d === (s.d || '')) continue; setPref('sh:' + r.id, { ...s, n, d, at: d ? today : '' }); if (d && !s.d) out.push({ e: h?.emoji || s.e, n, d }); }
  return out;
}

/* ---------- putting on what was bought ---------- */
let wearing = '';
export function dress(look) { const k = ['coin', 'scheme', 'sky'].map(worn), sig = k.join(); if (sig === wearing) return false; wearing = sig; paint(k[0], QL.SCHEMES[k[1]]); look.palette = QL.SCHEMES[k[1]].pal; look.sky = k[2] === 'real' ? '' : k[2]; return true; }

/* ---------- the page ---------- */
const pace = day => { let n = 0, age = 0; for (let i = 0; i < 28; i++) { const v = sum(dayRows(ymd(addDays(day, -i)))); n += v; if (v) age = i + 1; } return age < 7 ? 0 : n / age; };
const span = n => (n <= 1 ? 'עוד יום' : n === 2 ? 'עוד יומיים' : n < 14 ? `עוד ${n} ימים` : n < 70 ? `עוד ${Math.round(n / 7)} שבועות` : `עוד ${Math.round(n / 30)} חודשים`);
const price = c => `<b class="pr"><bdi>${num(c)}</bdi></b>`;
const row = (g, w, p, canvas, extra = '') => { const left = g.c - w; return `<button class="good${left > 0 ? '' : ' can'}" data-buy="${g.id}" style="--p:${Math.max(0, Math.min(100, Math.floor(w / g.c * 100)))}%"><canvas ${canvas}></canvas><span><b>${g.n}</b>${extra}<small>${left > 0 ? `חסרים <bdi>${num(left)}</bdi>${p ? ` · ${span(Math.ceil(left / p))}` : ''}` : 'אפשר לקנות'}</small><i></i></span>${price(g.c)}</button>`; };

export function page(ctx, top = 0) {
  const w = wallet(), p = pace(ctx.day), sh = shields(), hist = [...bought()].sort((a, b) => b.t - a.t);
  const opts = k => Object.entries(SKINS[k].l).map(([v, n]) => { const o = owns(k, v), on = worn(k) === v; return `<button class="opt" data-k="${k}" data-v="${v}" aria-pressed="${on}"><canvas data-c="${k}:${v}"></canvas><b>${n}</b><small>${on ? 'בשימוש' : o ? 'להחליף' : `<bdi>${num(SKINS[k].c)}</bdi>`}</small></button>`; }).join('');
  const guards = sh.filter(x => !x.s.d).map(x => `${esc(x.s.e)} ${esc(x.s.n)}`), $$ = ctx.sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה לסטטיסטיקה">›</button><h2>חנות</h2>${ctx.X}</div>
<div class="purse"><canvas data-c="pile"></canvas><div><b><bdi>${num(w)}</bdi></b><small>בארנק${spent() ? ` · נאספו <bdi>${num(total())}</bdi>` : ''}</small></div></div>
<h3>באפליקציה</h3>${row(SHIELD, w, p, 'data-c="shield"', `<small>מכסה עוד יום אחד שהוחמץ</small>${guards.length ? `<small class="grd">שומר על ${guards.join(', ')}</small>` : ''}`)}
${Object.entries(SKINS).map(([k, s]) => `<div class="skin"><h4>${s.n}<small>${s.sub}</small></h4><div class="opts">${opts(k)}</div></div>`).join('')}
<h3>במציאות</h3>${REAL.map(g => row(g, w, p, `data-c="e:${g.e}"`)).join('')}
${hist.length ? `<h3>מה נקנה</h3><ul class="hist">${hist.map(r => { const s = r.id.startsWith('s|shield|') && pref('sh:' + r.id, {}); return `<li><span>${esc(r.e)}</span><div><b>${esc(r.n)}</b><small>${longDate(fromYmd(r.day))}${s ? (s.d ? ` · הציל את ${esc(s.n)}` : ` · שומר על ${esc(s.n)}`) : ''}</small></div><bdi>${num(r.c)}</bdi>${s?.d ? '<i></i>' : `<button data-undo="${esc(r.id)}" aria-label="ביטול הקנייה של ${esc(r.n)}">ביטול</button>`}</li>`; }).join('')}</ul>` : ''}`, 'חנות', 'full shop');
  const root = $$('div'), dlg = root.parentElement, again = () => page(ctx, dlg.scrollTop); dlg.scrollTop = top;
  root.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return;
    if ('back' in d) return ctx.back();
    if (d.buy) return confirm(ctx, d.buy === 'shield' ? SHIELD : REAL.find(g => g.id === d.buy), dlg.scrollTop);
    if (d.k) { if (!owns(d.k, d.v)) return confirm(ctx, { ...SKINS[d.k], id: d.k, v: d.v, n: SKINS[d.k].once ? SKINS[d.k].n : `${{ coin: 'מטבע', scheme: 'צבעי' }[d.k]} ${SKINS[d.k].l[d.v]}` }, dlg.scrollTop); if (worn(d.k) === d.v) return; setPref('wear:' + d.k, d.v); play(d.k === 'coin' ? 'clink' : 'sand'); ctx.worn(); return again(); }
    if (d.undo) { if (!b.classList.contains('sure')) { root.querySelectorAll('.sure').forEach(x => { x.classList.remove('sure'); x.textContent = 'ביטול'; }); b.classList.add('sure'); b.textContent = 'בטוח? להחזיר'; return; } const r = L.rows[d.undo], n = drop(d.undo); play('undo'); ctx.worn(); again(); ctx.say('↩', 'הקנייה בוטלה', r.n, n); } };
  ctx.draw(drawer(root, ctx, w));
}

function confirm(ctx, g, top) {
  const w = wallet(), left = g.c - w, isS = g.id === 'shield', p = pace(ctx.day), l = isS ? ctx.rituals() : []; let h = null;
  const pic = isS ? 'shield' : g.v ? `${g.id}:${g.v}` : `e:${g.e}`;
  const $$ = ctx.sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה לחנות">›</button><h2>${g.n}</h2>${ctx.X}</div><div class="deal"><canvas class="${g.v && g.id !== 'coin' ? 'wide' : ''}" data-c="${pic}"></canvas>${price(g.c)}
${isS ? '<p>ברצף של שבוע מותרת החמצה אחת. המגן מכסה עוד אחת, ונשמר עד שהוא באמת מציל שבוע.</p>' : g.once ? '<p>שלג, חלל וזוהר, בקנייה אחת.</p>' : ''}</div>
${isS && left <= 0 ? `<h3>על איזה טקס לשמור?</h3><div class="ward">${l.map(x => `<button data-h="${esc(x.id)}" aria-pressed="false">${esc(x.emoji)} ${esc(x.name)}</button>`).join('') || '<p>צריך טקס אחד לפחות.</p>'}</div>` : ''}
<button class="big" data-ok ${left > 0 || isS ? 'disabled' : ''}>${left > 0 ? `חסרים ${num(left)}${p ? ` · ${span(Math.ceil(left / p))}` : ''}` : 'לקנות'}</button>${left > 0 ? '' : `<p class="after">יישארו בארנק <bdi>${num(-left)}</bdi></p>`}`, g.n, 'shop');
  const root = $$('div'); root.onclick = async e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if ('back' in d) return page(ctx, top);
    if (d.h) { h = l.find(x => x.id === d.h); root.querySelectorAll('[data-h]').forEach(x => x.setAttribute('aria-pressed', x === b)); $$('[data-ok]').disabled = false; return play('tab'); }
    if ('ok' in d) { b.disabled = true; await ctx.ready(); if (!b.isConnected) return; if (wallet() < g.c || (g.v && owns(g.id, g.v))) return page(ctx, top); // another device may have bought meanwhile
      const id = g.v ? rowOf(g.id, g.v) : `s|${g.id}|${uid()}`; if (isS) setPref('sh:' + id, { h: h.id, n: h.name, e: h.emoji, d: '', at: '' }); put({ id, day: ctx.key(), k: 4, e: g.e, n: g.n, c: g.c }); if (g.v) setPref('wear:' + g.id, g.v);
      play('stage'); ctx.worn(); page(ctx, top); ctx.say(g.e, g.v || isS ? 'נקנה!' : 'נקנה! מגיע לך', g.n, -g.c); if (isS) ctx.guard(); } };
  ctx.draw(drawer(root, ctx, w));
}

const drawer = (root, ctx, w) => { // what moves on the page; small scenes take turns, so a phone has time for them
  const cs = [...root.querySelectorAll('[data-c]')].map(c => [c, ...c.dataset.c.split(':')]), pile = new QL.Pile(document.createElement('canvas'), .65); let last = -1, n = 0;
  cs.forEach(([c, k, v]) => { if (k === 'pile') { pile.cv = c; c.width = 112; c.height = 66; pile.set(Math.max(0, w), 0, true); } if (k === 'e') QL.emoji(c, v); if (k === 'coin') c.width = c.height = 55; });
  return (t, sky) => { if (t - last < 1 / 12) return; last = t; n++; cs.forEach(([c, k, v], i) => { const r = c.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (k === 'pile') pile.draw(t); if (k === 'shield') QL.badge(c, { frame: 'shield', sym: 'star', ramp: 'cyan' }, t);
    if (k === 'coin') { const g = c.getContext('2d'); g.clearRect(0, 0, 55, 55); QL.blit(g, coinSheet(v), still ? 0 : t * .55 + i * .2, 27.5, 27.5, 55); }
    if ((k === 'scheme' || k === 'sky') && (n % 3 === i % 3 || n < 2)) QL.drawScene(c, ctx.view(k, v), sky, { cssW: c.clientWidth, cssH: c.clientHeight, ground: .84, calmTo: 0 }); }); };
};
