// The statistics page: the city at night, and under it the ground, one layer per subject.
// Every number is counted from the coin ledger.
/* global QL */
import { esc, ymd, fromYmd, addDays, daysBetween, dayName, longDate } from './util.js';
import { L, local, dayRows, sum, total } from './ledger.js';
import { ripe, fresh } from './shop.js';
import { MILE, keyOf, nextMaster, off } from './miles.js';
import { still, boing, cap, now, COL, SRC, play, drawBar, dots, spinCoin } from './fx.js';
import { wild, totem } from './wild.js';
import { more, TALLY, POTION, STAGES, JOURNEY, FLOW, SHAPE, WALLET } from './stats2.js';

const PER = { w: ['שבוע', 7, 'מאותם ימים בשבוע שעבר', 'השבוע'], m: ['חודש', 31, 'מאותם ימים בחודש שעבר', 'החודש'], q: ['רבעון', 91, '', 'ב־13 השבועות האחרונים'] }, HL = [...'אבגדהוש'];
const CR4 = COL.map(QL.RGB), N = QL.TH.blue, num = n => n.toLocaleString('en-US'), hh = h => String(h % 24).padStart(2, '0') + ':00', times = n => (n === 1 ? 'יום אחד' : `${n} ימים`);
const byK = d => { const b = [0, 0, 0, 0, 0]; d.forEach(e => { b[e.k] += e.c; }); return b; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
let per = 'm'; // remembered while the app is open

export const html = X => `<div class="sth"><canvas id="sts" aria-hidden="true"></canvas><canvas id="totem" aria-hidden="true"></canvas><div class="sbar"></div><div class="t"><canvas id="stc" width="66" height="66"></canvas><span id="stn">0</span></div><div class="tl" id="tl" tabindex="0" aria-label="שבועיים אחורה, ערימה לכל יום"></div></div>
<div class="stb" id="stb"><canvas id="strata" aria-hidden="true"></canvas><canvas id="life" aria-hidden="true"></canvas>
<section class="first" data-ly><div class="pers" id="pers" role="tablist" aria-label="טווח הזמן"><canvas aria-hidden="true"></canvas>${Object.entries(PER).map(([k, [n]]) => `<button role="tab" data-k="${k}">${n}</button>`).join('')}</div><div class="sumr" id="sumr" aria-live="polite"></div></section>
<section data-ly><p class="wl">WORLD 2</p><div class="hh"><h3>הימים שלך</h3><button id="mixb" role="switch" aria-label="סידור הצבעים בשכבות"><canvas width="17" height="17"></canvas><canvas width="17" height="17"></canvas></button></div><div id="hwrap"><div class="wk" id="wk"></div><canvas id="heat" role="img" aria-label="מפת הימים: צבע לפי סוג הקווסט, צפיפות לפי כמות המטבעות"></canvas></div><div id="hcap" aria-live="polite"></div></section>
<section data-ly><p class="wl">WORLD 3</p><h3>ממה הגיעו המטבעות</h3><canvas id="srcb" style="height:40px" aria-hidden="true"></canvas><canvas id="srcp" style="height:12px;margin-top:6px" aria-hidden="true"></canvas><div class="src" id="srcl"></div></section>
${TALLY}
${POTION(4)}
${STAGES}
<section><h3>גביעי הטקסים</h3><div class="pod" id="pod"></div><p id="nextc"></p></section>
${JOURNEY(5)}
${FLOW}
${SHAPE(6)}
<section><h3>מתי נסגרים קווסטים</h3><canvas id="clk" role="img" aria-label="שעון של 24 שעות, לפי כמות הקווסטים"></canvas><p id="clkp"></p></section>
<section><h3>מה מספרים בטברנה</h3><div class="ins" id="ins"></div></section>
<section data-ly><p class="wl">WORLD 7</p><h3>אבני דרך <small id="msp"></small></h3><div class="ms" id="ms"></div><button class="more" id="allm">לכל אבני הדרך</button><div class="near" id="near"></div></section>
${WALLET}
<section class="last" data-ly><p class="wl">WORLD 8</p><h3>שיאים <small>מכל הזמנים</small></h3><div class="rec"><canvas class="rb"></canvas><span>היום הכי טוב</span><b id="rday"></b><canvas class="rb"></canvas><span>השבוע הכי טוב</span><b id="rweek"></b><canvas class="rb"></canvas><span>עד הכספת הבאה</span><b id="tov"></b></div></section></div>`;

const lo = (c, d = 2) => { const w = Math.round(c.clientWidth / d), h = Math.round(c.clientHeight / d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [c.getContext('2d'), w, h]; };
const vis = el => { const r = el.getBoundingClientRect(); return r.bottom > -20 && r.top < innerHeight + 20; }; // only what is on screen is drawn

export function mount(root, { day, dig, look, back, again, onDay, onShop, onMiles, env }) { // → draw(t, sky)
  const $ = s => root.querySelector(s), $all = s => [...root.querySelectorAll(s)], memo = [], dateOf = i => addDays(day, -i);
  const dayOf = i => memo[i] ||= dayRows(ymd(dateOf(i))).map(q => { const d = new Date(q.t); return { k: q.k === 5 ? 4 : q.k, m5: q.k === 5 ? keyOf(q) : '', e: q.e, n: q.n, c: q.c, m: d.getHours() * 60 + d.getMinutes() }; });
  const span = (a, n) => Array.from({ length: n }, (_, i) => dayOf(a + i)).flat(), days = Object.values(L.rows).filter(r => !r.x && r.k < 4).map(r => r.day).sort(), age = days.length ? Math.max(0, daysBetween(fromYmd(days[0]), day)) + 1 : 1; // how long there is something to count
  const sums = Array.from({ length: age }, (_, i) => sum(dayOf(i))), best = Math.max(0, ...sums), week = Math.max(0, ...sums.map((_, i) => sums.slice(i, i + 7).reduce((a, v) => a + v, 0))), all = total(), vault = [10000, 25000, 50000, 100000, 250000, 500000, 1e6].find(v => v > all) || all * 2;
  const mx = more(root, { day, age });
  const rits = new Map(); span(0, Math.max(age, 100)).forEach(e => { if (e.k === 1 && !rits.has(e.n)) rits.set(e.n, e.e); });
  $('.t').classList.toggle('long', all >= 1e4); $('#rday').textContent = num(best); $('#rweek').textContent = num(week); $('#tov').textContent = num(vault - all);

  const $b = s => root.parentElement.querySelector(s); { const n = ripe().length, b = $b('#toshop'); const f = fresh().length; b.classList.remove('new'); b.querySelectorAll('em,:scope>b').forEach(x => x.remove()); if (f) { b.classList.add('new'); b.querySelector('span').insertAdjacentHTML('beforeend', '<em>חדש בחנות</em>'); } if (n) b.insertAdjacentHTML('beforeend', `<b>${n}</b>`); b.setAttribute('aria-label', (f ? 'חדש בחנות. ' : '') + (n === 1 ? 'חנות, אפשר לקנות פרס אחד' : n ? `חנות, אפשר לקנות ${n} פרסים` : 'חנות')); b.onclick = onShop; }

  /* the strip of piles */
  const DN = ['היום', 'אתמול', 'שלשום']; $('#tl').innerHTML = Array.from({ length: Math.min(14, age) }, (_, i) => `<button data-d="${i}"><canvas></canvas><b>${num(sums[i])}</b><small>${DN[i] || `${dateOf(i).getDate()}.${dateOf(i).getMonth() + 1}`}</small></button>`).join('');
  const piles = $all('#tl canvas').map((c, i) => { const p = new QL.Pile(c, .65); p.set(sums[i], 0, true); return p; });

  /* week, month or quarter */
  let sel = back?.sel || 0, cells = [], pt = 0, A = null, lay = '', won = [];
  const dim = () => new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate(), monthRows = () => Math.ceil(((day.getDay() - (day.getDate() - 1) % 7 + 7) % 7 + dim()) / 7);
  const lenOf = () => per === 'w' ? day.getDay() + 1 : per === 'm' ? day.getDate() : 91, backOf = () => per === 'w' ? 7 : per === 'm' ? daysBetween(new Date(day.getFullYear(), day.getMonth() - 1, Math.min(day.getDate(), new Date(day.getFullYear(), day.getMonth(), 0).getDate())), day) : 0; // this week from Sunday, this month from the 1st, each against the same days before
  const name = i => `${DN[i] ? DN[i] + ', ' : ''}יום ${dayName(dateOf(i))}, ${longDate(dateOf(i))}`;
  const pick = i => { sel = i; const d = dayOf(i), b = byK(d), n = sum(d); $('#hcap').innerHTML = `<div><span>${name(i)}</span><b>${num(n)}</b></div><div class="src">${n ? SRC.map((s, k) => (b[k] ? `<span><i style="background:${COL[k]}"></i>${s} <bdi>${num(b[k])}</bdi></span>` : '')).join('') : `<span>${i ? 'יום של מנוחה' : 'עוד אין מטבעות היום'}</span>`}</div>${n ? `<button class="more" data-d="${i}">כל היום, לפי שעות</button>` : ''}`; };
  function period() {
    const [, , than, words] = PER[per], len = lenOf(), back0 = backOf(), cur = span(0, len), old = back0 ? span(back0, len) : [], n = sum(cur), o = sum(old), k = byK(cur), hrs = Array(24).fill(0), hab = [...rits].map(([m, e]) => ({ m, e, d: 0 })); cur.forEach(e => { if (e.k < 4) hrs[e.m / 60 | 0]++; });
    for (let i = 0; i < len; i++) { const s = new Set(dayOf(i).filter(e => e.k === 1).map(e => e.n)); hab.forEach(h => { if (s.has(h.m)) h.d++; }); } hab.sort((a, b) => b.d - a.d); pt = now();
    const full = age >= back0 + len, ch = o && full ? Math.round((n / o - 1) * 100) : null, L3 = [hab[1], hab[0], hab[2]].map(h => (h?.d ? h : null)); A = { k, old: o && full ? byK(old) : null, hrs, n, cup: L3 };
    $('#sumr').innerHTML = `<b>${num(n)}</b><span>מטבעות ${words}<br><small>${num(Math.round(n / Math.min(len, age)))} ביום בממוצע${ch != null ? ` · <bdi class="${ch < 0 ? 'dn' : 'up'}">${ch < 0 ? '▼' : '▲'} ${Math.abs(ch)}%</bdi> ${than}` : ''}</small></span>`;
    pick(Math.min(sel, len - 1)); $('#srcl').innerHTML = n ? SRC.map((s, i) => (i < 4 || k[i] ? `<span><i style="background:${COL[i]}"></i>${s} <bdi>${Math.round(k[i] / n * 100)}%</bdi></span>` : '')).join('') + (A.old ? `<small style="width:100%">הפס הדק: אותם ימים ב${per === 'w' ? 'שבוע' : 'חודש'} שעבר</small>` : '') : '<span>הפס יתמלא עם הקווסט הראשון.</span>'; $('#srcp').hidden = !A.old;
    $('#pod').innerHTML = L3.map((h, i) => (h ? `<div><canvas class="cup"${i === 1 ? ' style="width:120px;height:120px"' : ''}></canvas><span>${esc(h.m)}</span><br><small>${times(h.d)}</small></div>` : '<div></div>')).join('');
    const gap = hab[3]?.d ? hab[2].d - hab[3].d + 1 : 0; $('#nextc').innerHTML = `<small>${!hab[0]?.d ? 'שלושת הטקסים שיסומנו בהכי הרבה ימים יקבלו כאן גביע.' : gap ? `הבא בתור: ${esc(hab[3].e)} ${esc(hab[3].m)}. ${gap === 1 ? 'עוד יום אחד' : `עוד ${gap} ימים`} והוא נכנס לתמונה.` : ''}</small>`;
    const C = {}; cur.forEach(e => { if (e.m5) C[e.m5] = (C[e.m5] || 0) + 1; }); const M = Object.keys(MILE).filter(x => C[x]).sort((a, b) => C[a] - C[b] || MILE[b].c - MILE[a].c).slice(0, 8).map(x => [x, C[x]]); // the rare ones first
    $('#msp').textContent = PER[per][3]; $('#ms').innerHTML = M.map(([i, c]) => `<div><canvas data-m="${i}"></canvas><b>${MILE[i].n}</b><bdi>×${c}</bdi></div>`).join(''); won = $all('#ms canvas');
    const top = hrs.indexOf(Math.max(...hrs)); $('#clkp').innerHTML = `<small>${n ? `השעה החזקה: ${hh(top)} עד ${hh(top + 1)}` : 'השעון מתמלא לפי השעה שבה סימנת.'}</small>`; $all('#pers button').forEach(b => b.setAttribute('aria-selected', b.dataset.k === per)); mx.update(per, len);
    const c = $('#heat'), w = day.getDay(), q = per === 'q', rows = monthRows(); $('#hwrap').className = 'per-' + per; c.style.aspectRatio = per === 'w' ? '7/1.5' : q ? `${Math.ceil((90 - w) / 7) + 1}/7` : `7/${rows}`; $('#wk').innerHTML = HL.map(x => `<span>${x}</span>`).join(''); lay = '';
  }
  const place = (w, h) => {
    const key = per + w + 'x' + h; if (lay === key) return; lay = key; cells = []; const wd = day.getDay(), q = per === 'q', len = lenOf(), cols = q ? Math.ceil((90 - wd) / 7) + 1 : 7, rows = q ? 7 : per === 'w' ? 1 : monthRows(), soon = per === 'q' ? 0 : per === 'w' ? 6 - wd : dim() - day.getDate(), cw = w / cols, ch = h / rows, sp = q ? 1 : 2;
    const put = (i, c, r) => { if (i < -soon || i >= len) return; const x = Math.round((cols - 1 - c) * cw), y = Math.round(r * ch), z = { i, x, y, w: Math.round((cols - c) * cw) - x - sp, h: Math.round((r + 1) * ch) - y - sp }, d = dayOf(i); z.n = sum(d); z.g = QL.sand(z.x, z.y, z.w, z.h, z.n, byK(d)); cells.push(z); }; // column 0 is the rightmost
    if (per === 'w') for (let c = 0; c < 7; c++) put(wd - c, c, 0); else if (per === 'm') { const fw = (day.getDay() - (day.getDate() - 1) % 7 + 7) % 7; for (let d = 1; d <= dim(); d++) { const at = fw + d - 1; put(day.getDate() - d, at % 7, Math.floor(at / 7)); } } else for (let c = 0; c < (q ? cols : rows); c++) for (let d = 0; d < 7; d++) { const i = ((q ? cols : rows) - 1 - c) * 7 + wd - d; if (q) put(i, c, d); else put(i, d, c); }
  };
  $('#heat').onclick = e => { const c = e.currentTarget, r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * c.width, y = (e.clientY - r.top) / r.height * c.height, z = cells.find(q => x >= q.x - 1 && x <= q.x + q.w + 1 && y >= q.y - 1 && y <= q.y + q.h + 1); if (z && z.i >= 0) pick(z.i); };
  root.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) { const i = +b.dataset.d, go = () => b.isConnected && onDay(ymd(dateOf(i)), { sel, top: root.parentElement.scrollTop }); if (!b.closest('#tl') || still || !sums[i]) return go(); boing(piles[i]); setTimeout(go, 230); } }); $('#allm').onclick = $b('#tomiles').onclick = () => onMiles({ sel, top: root.parentElement.scrollTop }); $b('#tomiles').setAttribute('aria-label', 'אבני דרך');
  const PB = { ind: null, from: 0, at: -9, pal: ['#b49cff', '#8467ea', '#fffbe0', '#ff7ad9', '#a98bff', '#e6dcff', '#3a2580'].map(QL.RGB) }; /* the page's own violet */ $('#pers').onclick = e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === per) return; per = b.dataset.k; PB.from = PB.ind; PB.at = now(); play('tab'); period(); };

  /* mixed or layered, like sand */
  let mix = local.get('mix') || 0, mixAt = -9; const mb = $('#mixb'), ui = () => mb.setAttribute('aria-checked', !!mix);
  mb.querySelectorAll('canvas').forEach((k, i) => { const g = k.getContext('2d'), im = g.createImageData(17, 17); QL.drawSand(im, 17, { x: 0, y: 0, w: 17, h: 17, g: QL.sand(0, 0, 17, 17, 900, [250, 250, 250, 150]) }, CR4, { to: i, q: 1 }); g.putImageData(im, 0, 0); });
  mb.onclick = () => { mix = mix ? 0 : 1; mixAt = now(); local.set('mix', mix); play('sand'); ui(); }; ui();

  /* tavern talk, and what is close */
  const r = QL.insights(Array.from({ length: 100 }, (_, i) => dayOf(i).filter(e => e.k < 4)), i => dateOf(i).getDay()), G1 = dots('#ffd84d', .85), G2 = dots('#5b8def', .55);
  $('#ins').innerHTML = r.need ? `<p>עוד שקט כאן. ${r.need === 1 ? 'יום אחד' : `${r.need} ימים`} של קווסטים, והשמועות יתחילו להגיע.</p>` : r.list.slice(0, 3).map(i => { const m = Math.max(...i.bars, .001); return `<div class="in1"><span class="ie">${esc(i.e)}</span><div><b>${esc(i.t)}</b><p>${esc(i.tip)}</p></div><div class="ib" aria-hidden="true">${i.bars.map((v, j) => `<span><i style="height:${Math.max(4, Math.round(v / m * 22) * 2)}px;background-image:${i.hi.includes(j) ? G1 : G2}"></i>${i.lab[j]}</span>`).join('')}</div></div>`; }).join('') || '<p>הכול יציב. כשמשהו ישתנה, ידברו על זה כאן.</p>';
  { const d = dayOf(0), t = new Set(d.map(e => e.k).filter(k => k < 3)), h = new Set(d.filter(e => e.k === 1).map(e => e.n)).size, left = dig?.n ? dig.n - dig.r : 0, mm = nextMaster(env);
    const l = [['ten', h, 10, h === 9 ? 'עוד טקס אחד היום' : `עוד ${10 - h} טקסים היום`], ['trick', t.size, 3, t.size === 2 ? `חסר רק קווסט אחד מ־${SRC[[0, 1, 2].find(k => !t.has(k))]}` : ''], ['page', dig?.r || 0, dig?.n || 0, left === 1 ? 'עוד פריט אחד בתלקיט' : `עוד ${left} פריטים בתלקיט`], ['vault', all, vault, `עוד ${num(vault - all)} מטבעות`], ...(mm ? [['master', mm.n, mm.m, `${mm.h.name}: עוד ${times(mm.m - mm.n)}`]] : [])].filter(([i, a, b, s]) => !off(i) && b && a < b && a / b >= .5 && s);
    $('#near').innerHTML = l.length ? `<h3>כמעט שם</h3>${l.map(([i, a, b, s]) => `<div><canvas data-l="${i}"></canvas><div><b><span>${MILE[i].n}</span><span>${num(a)}/${num(b)}</span></b><i style="--p:${Math.round(a / b * 100)}%"></i><small>${esc(s)}</small></div></div>`).join('')}` : ''; $all('[data-l]').forEach(c => QL.locked(c, MILE[c.dataset.l])); }
  period(); if (!won.length) $('#ms').innerHTML = '<p style="grid-column:1/-1;margin:0">אבן הדרך הראשונה מחכה לקווסט הראשון.</p>';
  if (back) root.parentElement.scrollTop = back.top;

  /* drawing */
  const strip = (c, by) => { const [g, w, h] = lo(c), s = by.reduce((a, v) => a + v, 0); if (!w) return; g.clearRect(0, 0, w, h); if (!s) { g.fillStyle = '#3b2a7a'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (N[y & 31][x & 31] < .4) g.fillRect(x, y, 1, 1); return; } let a = w; by.forEach((v, i) => { const b = a - w * v / s; for (let y = 0; y < h; y++) for (let x = Math.round(b); x < Math.round(a); x++) { const k = N[y & 31][x & 31], e = i < by.length - 1 && by[i + 1] ? cap(1 - (x - b) / 9, 0, 1) * .5 : 0; g.fillStyle = k < e ? COL[i + 1] : y > h * .62 && k < .42 ? '#0a0620' : COL[i]; g.fillRect(x, y, 1, 1); } a = b; }); };
  const heat = t => { const [g, w, h] = lo($('#heat')); if (!w) return; place(w, h); const im = g.createImageData(w, h); cells.forEach(c => QL.drawSand(im, w, c, CR4, { to: mix, q: still ? 1 : cap((t - mixAt - (1 - c.x / w) * .15) / .95, 0, 1), grow: still ? 1 : cap((t - pt - (1 - c.x / w) * .25) / .35, 0, 1), ring: c.i === sel, full: c.n >= 1000, shine: still ? -99 : (t * 16) % 90 - 8 })); g.putImageData(im, 0, 0); };
  const clock = t => { const [g, w] = lo($('#clk')), H = A.hrs, mx = Math.max(...H, 1), R = w / 2, on = still ? 12 : (t * 1.5) % 24; if (!w) return; g.clearRect(0, 0, w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const dx = x - R, dy = y - R, r = Math.hypot(dx, dy) / R; if (r > .98 || r < .36) continue; const a = (Math.atan2(dx, -dy) / 6.283 * 24 + 24) % 24, v = H[a | 0] / mx, top = .4 + v * .58; if (a % 1 < .07) continue; const k = N[y & 31][x & 31]; g.fillStyle = Math.abs(a - on) < .1 ? '#ffd84d' : r < top ? (k < (r - .36) * 1.5 ? '#ff7ad9' : '#5b3fc4') : k < .3 ? '#3a4f9a' : '#0d0c2c'; g.fillRect(x, y, 1, 1); } g.fillStyle = '#fff'; g.font = "14px 'Jersey 10'"; g.textAlign = 'center'; g.textBaseline = 'middle'; [['0', 0, -1], ['6', 1, 0], ['12', 0, 1], ['18', -1, 0]].forEach(([s, x, y]) => g.fillText(s, R + x * R * .25, R + y * R * .25)); };
  const ground = strata(root), t0 = again ? now() - 9 : now(), /* back from the shop or milestones: no count from zero again */ num1 = $('#stn'), sc = $('#sts'), keys = Object.keys(PER); let last = 0;
  return (t, sky) => {
    piles.forEach(p => p.hopping(t) && p.draw(t)); // a tapped heap moves at the full frame rate
    const fast = t - mixAt < 1.2 || t - pt < .8 || t - PB.at < .4; if (!fast && t - last < 1 / 12) return; const tick = t - last >= 1 / 12; if (tick) last = t;
    if (vis($('#pers'))) drawBar($('#pers canvas'), keys.indexOf(per), t, PB); if (vis($('#heat'))) heat(t); if (!tick) return; ground(t); mx.draw(t);
    if (vis($('.sth'))) { const e = cap((t - t0) / 1.8, 0, 1); num1.textContent = num(Math.round(all * (still ? 1 : 1 - (1 - Math.floor(e * 24) / 24) ** 3))); spinCoin($('#stc'), still ? 0 : t * .55, 66); totem($('#totem'), all, t, wild.tot); piles.forEach(p => { const b = p.cv.getBoundingClientRect(); if (b.right > 0 && b.left < innerWidth) p.draw(t); }); QL.drawScene(sc, { ...look, time: 'night', weather: look.sky === 'snow' ? 'snow' : 'sun' }, sky, { cssW: sc.clientWidth, cssH: sc.clientHeight, ground: .93, calmTo: .4 }); }
    if (won.length && vis($('#ms'))) won.forEach((c, i) => QL.badge(c, MILE[c.dataset.m], t + i * .7)); if (vis($('#srcb'))) { strip($('#srcb'), A.k); if (A.old) strip($('#srcp'), A.old); }
    if (vis($('#pod'))) { let j = 0; const cv = $all('.cup'); ['silver', 'gold', 'bronze'].forEach((m, i) => { if (A.cup[i]) QL.cup(cv[j++], m, A.cup[i].e, t + i * 1.3); }); }
    if (vis($('.rec'))) ['legend', 'week', 'vault'].forEach((m, i) => QL.badge($all('.rb')[i], MILE[m], t + i)); if (vis($('#clk'))) clock(t);
  };
}

/* ---------- the ground: a layer for each subject, the vault at the bottom ---------- */
const EARTH = [['#2a1a66', '#3b2187', '#7be0a0'], ['#241356', '#33206f', '#5b3fc4'], ['#10244f', '#173468', '#3cc4dc'], ['#0f3a3a', '#16504a', '#7be0a0'], ['#371551', '#4a1f66', '#d16bd4'], ['#0c2c48', '#113c5c', '#3cc4dc'], ['#1c0f3d', '#2a1a66', '#a98bff'], ['#0a0620', '#1a0f3f', '#ffc93a']].map(l => l.map(QL.RGB));
const BUR = { // small finds, two or three tones each
  bone: ['.aa......aa.', 'aaaa....aaaa', '.aaaaaaaaaa.', '.abbbbbbbba.', 'aaaa....aaab', '.ab......bb.'], gem: ['..aaaa..', '.acbbba.', 'acbbbbba', '.abbbba.', '..abba..', '...aa...'], key: ['.aaa.......', 'aa.aaaaaaaa', 'a...aabbabb', 'aa.aa...a.a', '.aaa.......'], cart: ['aaaaaaaaaa', 'abbbbbbbba', 'abccccccba', 'abccaaccba', 'abccccccba', 'abbbbbbbba', 'aaaaaaaaaa', '.a.a..a.a.', '.a.a..a.a.'], pad: ['.aaa....aaa.', 'aabaaaaaacaa', 'abbbaaaacaca', 'aabaaaaaacaa', 'aaa.aaaa.aaa', '.a........a.'], shell: ['...aaaa...', '.aabaabaa.', 'abaabaabaa', 'aabaabaaba', '.abababaa.', '..aabaaa..', '....aa....'], egg: ['..aaa..', '.aaaba.', 'aabaaaa', 'aaaaaba', 'abaaaaa', '.aaaaa.', '..bbb..'], coin: ['.aaa.', 'acaab', 'caaab', 'aaaab', '.bbb.'] };
const FIND = [[], [['cart', '#8a7ad0', '#5b3fc4', '#3cc4dc'], ['shell', '#ff7ad9', '#a1418f']], [['gem', '#3cc4dc', '#1c9db8', '#f1fdff'], ['gem', '#ff7ad9', '#a1418f', '#fff6ff'], ['gem', '#ffc93a', '#f28b38', '#fffbe0'], ['gem', '#a98bff', '#5b3fc4', '#ffffff']], [['coin', '#ffc93a', '#f28b38', '#fffbe0'], ['gem', '#ff7ad9', '#a1418f', '#fff6ff']], [['egg', '#ffc2ee', '#d16bd4'], ['key', '#ffc93a', '#f28b38']], [['pad', '#7fb4d8', '#173468', '#ff7ad9'], ['gem', '#3cc4dc', '#1c9db8', '#f1fdff']], [['bone', '#b8a9f0', '#6a59b5'], ['shell', '#7be0a0', '#2f8f6a']], [['coin', '#ffc93a', '#f28b38', '#fffbe0'], ['key', '#ffc93a', '#f28b38'], ['gem', '#ff7ad9', '#a1418f', '#fff6ff']]];
const stamp = (g, s, x, y, p, flip) => s.forEach((r, j) => [...r].forEach((c, i) => { const k = 'abc'.indexOf(c); if (k >= 0 && p[k]) { g.fillStyle = p[k]; g.fillRect(x + (flip ? r.length - 1 - i : i), y + j, 1, 1); } }));
const wob = (j, x) => Math.round(Math.sin(x * .05 + j * 2.1) * 3 + Math.sin(x * .16 + j * 4.7) * 1.6);
function strata(root) {
  const b = root.querySelector('#stb'), c = root.querySelector('#strata'), l = root.querySelector('#life'), se = [...b.querySelectorAll('section[data-ly]')]; /* a layer for each chapter of the page */ let was = '', tops = [], spark = [];
  const dig = () => {
    const W = Math.ceil(b.clientWidth / 2), H = Math.ceil(b.clientHeight / 2), key = [W, H, ...se.map(s => s.offsetTop)].join(); if (key === was || !W) return; was = key; c.width = l.width = W; c.height = l.height = H;
    tops = se.map((s, j) => (j ? Math.round(s.offsetTop / 2) - 18 : -20)); spark = []; const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, r = rng(5), veins = Array.from({ length: 4 }, (_, i) => [W * (.04 + i * .068), r() * 6, i]);
    for (let x = 0; x < W; x++) { let j = 0; for (let y = 0; y < H; y++) { while (j < 7 && y >= tops[j + 1] + wob(j + 1, x)) j++; const [a, z, e] = EARTH[j], top = tops[j] + wob(j, x), end = tops[j + 1] ?? H, u = (y - top) / (end - top), n = N[y & 31][x & 31], dy = y - top; let q = n < .62 * (1 - u) ** 1.5 ? z : a;
      if (j && (dy < 2 || (dy < 12 && n > .25 + dy / 14))) q = e; const near = (tops[j + 1] ?? 1e6) + wob(j + 1, x) - y; if (near < 9 && n > .35 + near / 13) q = EARTH[7][0];
      const side = Math.min(x, W - 1 - x); if (side < 7 && n > .45 + side / 12) q = z; // the walls close in at the edges
      if (j === 2) for (const [vx, ph, k] of veins) { const s = Math.abs(x - vx - Math.sin(y * .09 + ph) * 4); if (s < 2.4 && n < .34 - s * .1 && dy > 3 && dy < 110) q = CR4[k]; }
      if (j === 7) { const m = H - 4 - 34 * Math.exp(-(((x - W * .42) / (W * .34)) ** 2)) - Math.abs(Math.sin(x * .9)) * 1.4; if (y > m) q = n > .72 ? [255, 251, 224] : n > .3 ? [255, 201, 58] : n > .12 ? [242, 139, 56] : [122, 59, 28]; }
      const i = (y * W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } } g.putImageData(im, 0, 0);
    for (let j = 1; j < 8; j++) { const F = FIND[j]; F.forEach((f, i) => { const x = Math.round(10 + (i + .15 + r() * .5) * (W * .36) / F.length), y = tops[j] + 13 + Math.round(r() * 5) + wob(j, x); stamp(g, BUR[f[0]], x, y, f.slice(1), r() > .5); if (f[0] !== 'bone' && f[0] !== 'egg') spark.push([x + 2 + (r() * 4 | 0), y + 1 + (r() * 2 | 0), r() * 6]); }); for (let i = 0; i < 16; i++) { const x = r() * W | 0, y = tops[j] + 8 + r() * 14 | 0; g.fillStyle = r() > .5 ? '#ffffff22' : '#0a062088'; g.fillRect(x, y, 2 + r() * 3, 1 + r() * 2); } }
    for (let i = 0; i < 14; i++) spark.push([W * (.12 + r() * .6) | 0, H - 4 - r() * 26 | 0, r() * 6]);
  };
  return t => { // twinkles, and a lantern that drifts over the layers
    dig(); const g = l.getContext('2d'), W = l.width; g.clearRect(0, 0, W, l.height); if (!tops.length) return;
    if (!still) spark.forEach(([x, y, p]) => { const f = ((t * .4 + p) % 3) * 8 | 0; if (f > 3) return; const s = [0, 1, 2, 1][f]; g.fillStyle = '#fffbe0'; g.fillRect(x - s, y, 2 * s + 1, 1); g.fillRect(x, y - s, 1, 2 * s + 1); });
    const span = W - 34, z = still ? span * .3 : (t * 9) % (2 * span), x = Math.round(14 + (z < span ? z : 2 * span - z)), y = tops[3] + wob(3, x) - 2 + Math.round(Math.sin(t * 1.6) * 2); g.fillStyle = '#ffd84d';
    for (let v = -14; v < 9; v++) for (let u = -14; u < 15; u++) { const q = Math.hypot(u, v); if (q < 14 && N[(y + v + 64) & 31][(x + u + 64) & 31] < .5 - q / 30) g.fillRect(x + u, y + v, 1, 1); } g.fillStyle = '#7a3b1c'; g.fillRect(x - 2, y - 4, 5, 1); g.fillRect(x - 2, y + 3, 5, 1); g.fillRect(x, y - 6, 1, 2); g.fillStyle = '#fffbe0'; g.fillRect(x - 1, y - 3, 3, 6); };
}

/* ---------- the settings page: the same ground, a layer for each band, with small finds and slow lights ---------- */
const BAND = { link: ['#1c0f3d', '#26d6f2', [['key', '#ffc93a', '#f28b38'], ['gem', '#3cc4dc', '#1c9db8', '#f1fdff']]], coins: ['#381452', '#ffc93a', [['coin', '#ffc93a', '#f28b38', '#fffbe0'], ['gem', '#ffc93a', '#f28b38', '#fffbe0'], ['coin', '#ffc93a', '#f28b38', '#fffbe0']]], cals: ['#152059', '#ff7ad9', [['gem', '#ff7ad9', '#a1418f', '#fff6ff'], ['shell', '#ff7ad9', '#a1418f']]], sound: ['#0b3552', '#8fe6f3', [['shell', '#8fe6f3', '#1c9db8'], ['pad', '#7fb4d8', '#173468', '#ff7ad9']]], fun: ['#2a0f3d', '#ff7ad9', [['gem', '#ff7ad9', '#a1418f', '#fff6ff'], ['coin', '#ffc93a', '#f28b38', '#fffbe0']]], look: ['#0a4442', '#5be0a8', [['gem', '#7be0a0', '#2f8f6a', '#f1fff6'], ['egg', '#c9f5dd', '#2f8f6a']]], trips: ['#1b4428', '#ffac80', [['shell', '#ffac80', '#b0582a'], ['cart', '#8a7ad0', '#5b3fc4', '#3cc4dc'], ['coin', '#ffc93a', '#f28b38', '#fffbe0']]] };
const tint = (q, k) => q.map(v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)));
export function den(box) { // → draw(t)
  const c = document.createElement('canvas'), l = document.createElement('canvas'), se = [...box.querySelectorAll('.bd')], ks = se.map(s => s.className.match(/bd-(\w+)/)[1]);
  c.className = l.className = 'den'; c.setAttribute('aria-hidden', 'true'); l.setAttribute('aria-hidden', 'true'); box.prepend(c, l);
  const LY = ks.map(k => BAND[k]).map(([b, a, f]) => { const q = QL.RGB(b); return [q, tint(q, .09), QL.RGB(a), tint(q, -.5), a, f]; });
  let was = '', tops = [], spark = [], aura = [], last = -1;
  const dig = () => {
    const W = Math.ceil(box.clientWidth / 2), H = Math.ceil(box.clientHeight / 2), key = [W, H, ...se.map(s => s.offsetTop)].join(); if (key === was || !W) return; was = key; c.width = l.width = W; c.height = l.height = H;
    tops = se.map((s, j) => (j ? Math.round(s.offsetTop / 2) - 20 : -20)); spark = []; const J = tops.length - 1, g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, r = rng(9);
    aura = se.map((s, j) => { const i = s.querySelector('.ico'), h = i.offsetParent; return [Math.round((s.offsetLeft + h.offsetLeft + i.offsetLeft + 21) / 2), Math.round((s.offsetTop + h.offsetTop + i.offsetTop + 21) / 2), LY[j][4], j * 1.7]; }); /* offsets, not screen boxes: the sheet may still be sliding in */
    for (let x = 0; x < W; x++) { let j = 0; for (let y = 0; y < H; y++) { while (j < J && y >= tops[j + 1] + wob(j + 1, x)) j++; const [a, z, e, dk] = LY[j], top = tops[j] + wob(j, x), end = tops[j + 1] ?? H, u = (y - top) / (end - top), n = N[y & 31][x & 31], dy = y - top; let q = n < .55 * (1 - u) ** 1.6 ? z : a;
      if (j && (dy < 2 || (dy < 10 && n > .3 + dy / 12))) q = e; const near = (tops[j + 1] ?? 1e6) + wob(j + 1, x) - y; if (near < 8 && n > .4 + near / 12) q = dk;
      const side = Math.min(x, W - 1 - x); if (side < 6 && n > .5 + side / 10) q = dk; if (j === J && H - y < 10 && n > (H - y) / 10) q = dk;
      const i = (y * W + x) * 4; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; } } g.putImageData(im, 0, 0);
    for (let j = 1; j <= J; j++) { const F = LY[j][5]; F.forEach((f, i) => { const x = Math.round(8 + (i + .15 + r() * .5) * (W * .42) / F.length), y = tops[j] + 6 + Math.round(r() * 3) + wob(j, x); stamp(g, BUR[f[0]], x, y, f.slice(1), r() > .5); if (f[0] !== 'egg') spark.push([x + 2 + (r() * 3 | 0), y + 1 + (r() * 2 | 0), r() * 6]); }); for (let i = 0; i < 12; i++) { const x = r() * W | 0, y = tops[j] + 6 + r() * 12 | 0; g.fillStyle = r() > .5 ? '#ffffff1c' : '#0a062077'; g.fillRect(x, y, 2 + r() * 3, 1 + r() * 2); } }
  };
  return t => { // 12 frames a second: the finds twinkle, a light breathes behind each icon, a firefly wanders in each band
    if (last >= 0 && t - last < 1 / 12 && was) return; last = t; dig(); const g = l.getContext('2d'), W = l.width; g.clearRect(0, 0, W, l.height); if (!tops.length) return;
    aura.forEach(([x, y, col, p]) => { const R = 15 + (still ? 1 : Math.sin(t * 1.1 + p) * 3); g.fillStyle = col; g.globalAlpha = .2; /* a round, see-through pixel disc under the emoji, with a light that breathes around it */ for (let v = -11; v <= 11; v++) for (let u = -11; u <= 11; u++) if (Math.hypot(u + .5, v + .5) < 10.6) g.fillRect(x + u, y + v, 1, 1); g.globalAlpha = .55; for (let v = -11; v <= 11; v++) for (let u = -11; u <= 11; u++) { const q = Math.hypot(u + .5, v + .5); if (q < 10.6 && q >= 9.6) g.fillRect(x + u, y + v, 1, 1); } g.globalAlpha = 1; for (let v = -20; v <= 20; v++) for (let u = -20; u <= 20; u++) { const q = Math.hypot(u, v); if (q < R && q > 11.5 && N[(y + v + 64) & 31][(x + u + 64) & 31] < .7 * (1 - (q - 11.5) / (R - 11.5))) g.fillRect(x + u, y + v, 1, 1); } });
    if (still) return;
    spark.forEach(([x, y, p]) => { const f = ((t * .4 + p) % 3) * 8 | 0; if (f > 3) return; const s = [0, 1, 2, 1][f]; g.fillStyle = '#fffbe0'; g.fillRect(x - s, y, 2 * s + 1, 1); g.fillRect(x, y - s, 1, 2 * s + 1); });
    for (let j = 0; j < tops.length; j++) { const top = Math.max(tops[j], 30) + 14, h = (tops[j + 1] ?? l.height) - top - 8; if (h < 20) continue; const k = j * 2.3, x = Math.round(W * (.5 + .4 * Math.sin(t * .13 + k))), y = Math.round(top + h * (.5 + .45 * Math.sin(t * .21 + k * 1.4))), on = .5 + .5 * Math.sin(t * 1.7 + k); g.fillStyle = LY[j][4];
      for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) { const q = Math.hypot(u, v); if (q < 5 && N[(y + v + 64) & 31][(x + u + 64) & 31] < (.55 - q / 9) * on) g.fillRect(x + u, y + v, 1, 1); } g.fillStyle = '#fffbe0'; g.fillRect(x, y, 1, 1); }
  };
}
