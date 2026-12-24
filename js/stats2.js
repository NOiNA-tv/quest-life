// More of the statistics page: what the bonuses added, the rituals now and over their last rounds, the time in Journey,
// the bounties' flow, the shape of a week, and the wallet. All of it is counted from what the app keeps already; nothing new is stored.
/* global QL */
import { esc, ymd, addDays, fromYmd, daysBetween } from './util.js';
import { pref, dayRows, bought, total } from './ledger.js';
import { ECO } from './coins.js';
import { sorted, status, modeOf, PERIODS } from './habits.js';
import { rows as bountyRows } from './bounties.js';
import { SKINS, REAL, owns } from './shop.js';
import { still, cap, COL, dots } from './fx.js';

const N = QL.TH.blue, num = n => Math.round(n).toLocaleString('en-US'), HL = [...'אבגדהוש'], DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
const lo = (c, d = 2) => { const w = Math.round(c.clientWidth / d), h = Math.round(c.clientHeight / d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return [c.getContext('2d'), w, h]; };
const vis = el => { if (!el) return false; const r = el.getBoundingClientRect(); return r.bottom > -20 && r.top < innerHeight + 20; };
const px = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const sprite = (g, rows, x, y, pal) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) px(g, x + i, y + j, pal[ch]); }));
const eco = () => ({ ...ECO, ...pref('eco', {}) });
const kick = n => `<p class="wl">WORLD ${n}</p>`;

/* ---------- the parts, in the page's order ---------- */
export const TALLY = `<section><h3>סיכום שלב</h3><div class="tly" id="tly"></div><canvas id="tlyb" aria-hidden="true"></canvas><p id="tlyp"></p></section>`;
export const POTION = n => `<section data-ly>${kick(n)}<h3>שיקוי הטקסים <small>עכשיו</small></h3><div class="pot"><canvas id="potc" role="img"></canvas><div><div class="src" id="potl"></div></div></div><div class="chips" id="potx"></div></section>`;
export const STAGES = `<section><h3>שלבי הטקסים</h3><div id="stg"></div></section>`;
export const JOURNEY = n => `<section data-ly>${kick(n)}<h3>זמן במסע</h3><div class="sumr" id="jrs"></div><canvas id="jrc" aria-hidden="true"></canvas><div class="bl" id="jrb" aria-hidden="true"></div><div class="inv" id="jri"></div></section>`;
export const FLOW = `<section><h3>פס הייצור של הבאונטיז</h3><canvas id="btc" role="img"></canvas><div class="bl" id="btb" aria-hidden="true"></div><div class="src" id="btl"></div><div class="bst" id="bts"></div></section>`;
export const SHAPE = n => `<section data-ly>${kick(n)}<h3>צורת השבוע</h3><div class="shp" id="shg" role="img"></div><p id="shp"></p></section>`;
export const WALLET = `<section><h3>הארנק</h3><div class="sumr" id="was"></div><canvas id="wac" role="img"></canvas><div class="col" id="wcol"></div></section>`;

export function more(root, { day, age }) { // → { update(per, len), draw(t) }
  const $ = s => root.querySelector(s), dateOf = i => addDays(day, -i), rowsOf = i => dayRows(ymd(dateOf(i)));
  let A = null, seen = {};
  const fresh = (k, t) => { if (!seen[k]) seen[k] = t; return t - seen[k]; }; // time since a part first came on screen after the last update

  /* time in buckets: days for a week, weeks for longer; the oldest at the right, as on the heat map */
  const buckets = (per, len) => { if (len <= 7) return Array.from({ length: len }, (_, j) => { const i = len - 1 - j; return { a: i, b: i, l: HL[dateOf(i).getDay()] }; });
    const n = Math.ceil(len / 7); return Array.from({ length: n }, (_, j) => { const b = len - 1 - j * 7, a = Math.max(0, b - 6), d = dateOf(b); return { a, b, l: n > 8 && j % 2 ? '' : `${d.getDate()}.${d.getMonth() + 1}` }; }); };
  const inB = (B, i) => B.findIndex(x => i >= x.a && i <= x.b);
  const labels = (el, B) => { el.innerHTML = B.map(x => `<span>${x.l}</span>`).join(''); };

  function update(per, len) {
    seen = {}; const E = eco(), B = buckets(per, len), rng = Array.from({ length: len }, (_, i) => rowsOf(i));

    /* 1. the tally: the coins' base, and what the bonuses added on top */
    const T = { base: 0, ret: 0, rep: 0, mile: 0, dig: 0 };
    rng.flat().forEach(r => {
      if (r.k === 1) { const m = /^h\|[^|]+\|(.+)\|(\d+)$/.exec(r.id), base = Math.min(r.c, E[pref('lvl:h:' + (m?.[1] || ''), 'base')] || E.base), n = m ? +m[2] : 1;
        let rep = Math.min(r.c - base, Math.round(base * Math.min(E.repMax, E.rep * (n - 1)) / 100)); rep = Math.max(0, rep); T.base += base; T.rep += rep; T.ret += Math.max(0, r.c - base - rep); }
      else if (r.k === 5) T.mile += r.c; else if (r.k === 3 && /\|end$/.test(r.id)) T.dig += r.c; else T.base += r.c; });
    const tot = T.base + T.ret + T.rep + T.mile + T.dig, lines = [['base', 'מטבעות בסיס', '#8fa3c4'], ['ret', 'בונוס חזרה', '#ffc93a'], ['rep', 'בונוס כפולות', '#f28b38'], ['mile', 'אבני דרך', '#7be0a0'], ['dig', 'תלקיט שהושלם', '#a98bff']].filter(([k]) => k === 'base' || T[k]);
    $('#tly').innerHTML = lines.map(([k, s, c]) => `<div><em style="background:${c}"></em><span>${s}</span><i></i><b data-v="${T[k]}">0</b></div>`).join('') + `<div class="tot"><span>סה״כ</span><i></i><b data-v="${tot}">0</b></div>`;
    const up = T.base ? Math.round((tot - T.base) / T.base * 100) : 0;
    $('#tlyp').innerHTML = `<small>${tot ? up ? `הבונוסים הוסיפו <bdi>${up}%</bdi> על הבסיס. בונוס חזרה: טקס שחוזר אתמול, השבוע או החודש. כפולות: אותו טקס שוב באותו יום.` : 'עוד אין בונוסים בתקופה הזאת. טקס שחוזר מחר כבר יביא אחד.' : 'הסיכום יתמלא עם הקווסט הראשון.'}</small>`;

    /* 2. the potion: every ritual with a target, as it stands today */
    const rit = sorted().map(h => ({ h, s: status(h) })).filter(x => x.s.mode !== 'tally'), lv = x => (['ok', 'done'].includes(x.s.level) ? 0 : ['soon', 'risk'].includes(x.s.level) ? 1 : 2), P = [0, 0, 0];
    rit.forEach(x => { P[lv(x)]++; });
    $('#potl').innerHTML = rit.length ? [['במסלול', '#7be0a0'], ['מתקרב', '#ffc93a'], ['באיחור', '#ff7ad9']].map(([s, c], i) => `<span><i style="background:${c}"></i>${s} <bdi>${P[i]}</bdi></span>`).join('') : '<span>טקס עם יעד ימלא כאן את הבקבוק.</span>';
    const late = rit.filter(x => lv(x) === 2); $('#potx').innerHTML = late.length ? `<small>מחכים לך:</small>${late.map(x => `<span>${esc(x.h.emoji)} ${esc(x.h.name)}</span>`).join('')}` : rit.length ? '<small>אף טקס לא באיחור. השיקוי צלול.</small>' : '';
    $('#potc').setAttribute('aria-label', `${P[0]} טקסים במסלול, ${P[1]} מתקרבים, ${P[2]} באיחור`);

    /* 3. the stages: targets as blocks, once-a-cycle rituals as hearts */
    const quota = rit.filter(x => x.s.mode === 'quota'), cyc = rit.filter(x => x.s.mode === 'interval'), unit = h => PERIODS[h.period]?.unit || '';
    const row = (x, i, kind) => { const s = x.s; let meta;
      if (kind === 'q') meta = `<bdi>${s.count}/${s.times}</bdi> ב${unit(x.h)} הזה${s.streak > 1 ? ` · רצף <bdi>${s.streak}</bdi>` : ''}`;
      else { const h = (s.history || []).slice(-6), ok = h.filter(Boolean).length; meta = s.never ? 'עוד לא סומן' : `${s.until < 0 ? `באיחור של <bdi>${-s.until}</bdi> ימים` : s.until === 0 ? 'היום' : `עוד <bdi>${s.until}</bdi> ימים`}${h.length ? ` · בזמן <bdi>${Math.round(ok / h.length * 100)}%</bdi>` : ''}`; }
      return `<div class="sg"><span class="se">${esc(x.h.emoji)}</span><div><b>${esc(x.h.name)}</b><small>${meta}</small></div><canvas data-g="${kind}${i}" aria-hidden="true"></canvas></div>`; };
    $('#stg').innerHTML = (quota.length ? `<h4>יעדים <small>שמונה הסבבים האחרונים</small></h4>${quota.map((x, i) => row(x, i, 'q')).join('')}` : '') + (cyc.length ? `<h4>פעם בתקופה <small>שישה הסבבים האחרונים</small></h4>${cyc.map((x, i) => row(x, i, 'c')).join('')}` : '') || '<p><small>טקס עם יעד יקבל כאן שורת שלבים.</small></p>';

    /* 4. Journey: the hours of the events that paid, worked back from their coins (a half hour each, past the first) */
    const hrs = r => Math.max(.5, ((r.c - E.base) / E.evHalf + 1) / 2), J = B.map(() => 0), em = new Map(); let jn = 0, jh = 0, long = null;
    rng.forEach((l, i) => l.filter(r => r.k === 0).forEach(r => { const h = hrs(r); J[inB(B, i)] += h; jn++; jh += h; em.set(r.e, (em.get(r.e) || 0) + 1); if (!long || r.c > long.c) long = r; }));
    $('#jrs').innerHTML = `<b>${jh % 1 ? jh.toFixed(1) : jh}</b><span>שעות במסע<br><small>${jn ? `${jn === 1 ? 'אירוע אחד' : `${jn} אירועים`} · הכי ארוך: ${esc(long.e)} ${esc(long.n)}` : 'אירוע שמסתיים ביומן נכנס לכאן.'}</small></span>`;
    labels($('#jrb'), B); const top = [...em].sort((a, b) => b[1] - a[1]).slice(0, 5);
    $('#jri').innerHTML = top.length ? top.map(([e, c]) => `<span>${esc(e)}<bdi>×${c}</bdi></span>`).join('') : '';

    /* 5. the bounties: what came in and what got done, how long it took, where it came from */
    const all = bountyRows(), byId = new Map(all.map(r => [r.id, r])), from = ymd(dateOf(len - 1)), IN = B.map(() => 0), OUT = B.map(() => 0), src = {}; let lag = [], lateN = 0, done = 0;
    all.forEach(r => { if (!r.added || r.added < from || r.status === 'נמחק') return; const i = daysBetween(fromYmd(r.added), day); if (i < 0 || i >= len) return; IN[inB(B, i)]++; src[r.src || 'אפליקציה'] = (src[r.src || 'אפליקציה'] || 0) + 1; });
    rng.forEach((l, i) => l.filter(r => r.k === 2).forEach(r => { OUT[inB(B, i)]++; done++; const b = byId.get(String(r.id).slice(2)); if (b?.added) lag.push(Math.max(0, daysBetween(fromYmd(b.added), fromYmd(r.day)))); if (b?.due && r.day > b.due) lateN++; }));
    const avg = lag.length ? lag.reduce((a, v) => a + v, 0) / lag.length : null, inN = IN.reduce((a, v) => a + v, 0);
    labels($('#btb'), B); $('#btl').innerHTML = `<span><i style="background:#8fa3c4"></i>נכנסו <bdi>${inN}</bdi></span><span><i style="background:#ffc93a"></i>בוצעו <bdi>${done}</bdi></span>`;
    $('#bts').innerHTML = `<div><b>${avg == null ? '–' : avg < 1 ? '<1' : avg.toFixed(avg < 10 ? 1 : 0)}</b><small>ימים בממוצע עד ביצוע</small></div><div><b>${done ? Math.round(lateN / done * 100) + '%' : '–'}</b><small>בוצעו אחרי המועד</small></div>${Object.keys(src).length ? `<div class="w"><small>מאיפה הגיעו: ${Object.entries(src).sort((a, b) => b[1] - a[1]).map(([s, c]) => `${esc(s)} <bdi>${c}</bdi>`).join(' · ')}</small></div>` : ''}`;
    $('#btc').setAttribute('aria-label', `נכנסו ${inN} באונטיז, בוצעו ${done}`);

    /* 6. the shape of a week: for each kind, its coins on each weekday, on average; four weeks at least */
    const n6 = Math.min(Math.max(len, 28), Math.max(age, 7)), S = [0, 1, 2, 3].map(() => Array(7).fill(0)), cnt = Array(7).fill(0);
    for (let i = 0; i < n6; i++) { const w = dateOf(i).getDay(); cnt[w]++; rowsOf(i).forEach(r => { if (r.k < 4) S[r.k][w] += r.c; }); }
    const NAMES = ['Journey', 'טקסים', 'באונטיז', 'תלקיט'], best = [];
    $('#shg').innerHTML = `<span></span>${HL.map(x => `<span class="hd">${x}</span>`).join('')}` + S.map((r, k) => { const v = r.map((s, w) => (cnt[w] ? s / cnt[w] : 0)), m = Math.max(...v); if (m) best.push([k, v.indexOf(m)]);
      return `<span><i style="background:${COL[k]}"></i>${NAMES[k]}</span>${v.map((x, w) => `<i class="${m && x === m ? 'top' : ''}" style="background-image:${m ? dots(COL[k], .12 + .88 * x / m) : 'none'}"></i>`).join('')}`; }).join('');
    $('#shp').innerHTML = `<small>${best.length ? best.map(([k, w]) => `${NAMES[k]} ביום ${DAYS[w]}`).join(', ') + `. לפי ${Math.round(n6 / 7)} השבועות האחרונים.` : 'צורת השבוע תתבהר אחרי כמה שבועות של קווסטים.'}</small>`;
    $('#shg').setAttribute('aria-label', best.map(([k, w]) => `${NAMES[k]} הכי חזק ביום ${DAYS[w]}`).join(', ') || 'אין עוד מספיק ימים');

    /* 7. the wallet: earned against spent, the balance day by day, and how full the collection is */
    const buys = bought(), earnIn = rng.map(l => l.reduce((a, r) => a + r.c, 0)), spendIn = Array.from({ length: len }, (_, i) => { const k = ymd(dateOf(i)); return buys.filter(r => r.day === k).reduce((a, r) => a + r.c, 0); });
    const eIn = earnIn.reduce((a, v) => a + v, 0), sIn = spendIn.reduce((a, v) => a + v, 0), spentAll = buys.reduce((a, r) => a + r.c, 0), wal = total() - spentAll; let bal = wal - eIn + sIn; const line = [];
    for (let i = len - 1; i >= 0; i--) { bal += earnIn[i] - spendIn[i]; line.push({ v: bal, buy: spendIn[i] }); }
    $('#was').innerHTML = `<b>${num(wal)}</b><span>בארנק<br><small>הרווחת <bdi>${num(eIn)}</bdi> · הוצאת <bdi>${num(sIn)}</bdi> בתקופה</small></span>`;
    $('#wac').setAttribute('aria-label', `בארנק ${num(wal)} מטבעות`);
    const real = buys.filter(r => REAL.some(g => r.id.startsWith(`s|${g.id}|`))).length, shield = buys.filter(r => r.id.startsWith('s|shield|')).length;
    $('#wcol').innerHTML = `<h4>האוסף</h4>` + Object.entries(SKINS).map(([k, s]) => { const v = Object.keys(s.l), o = v.filter(x => owns(k, x)).length; /* only how many: what is still in the machine keeps its secret */
      return `<div><span>${s.e} ${s.n}</span><bdi>${o}/${v.length}</bdi><span class="sl">${v.map((_, i) => `<i class="${i < o ? 'on' : ''}"></i>`).join('')}</span></div>`; }).join('') + (real || shield ? `<div><span>${real ? `🎁 פרסים אמיתיים <bdi>${real}</bdi>` : ''}${real && shield ? ' · ' : ''}${shield ? `🛡️ מגני רצף <bdi>${shield}</bdi>` : ''}</span></div>` : '');

    A = { T, tot, P, quota, cyc, J, IN, OUT, line };
  }

  /* ---------- drawing ---------- */
  const count = t => { const g = fresh('tly', t), e = still ? 1 : cap(g / 1.1, 0, 1); root.querySelectorAll('#tly b').forEach((b, i) => { const k = cap(e * 1.25 - i * .06, 0, 1); b.textContent = num(+b.dataset.v * (1 - (1 - Math.floor(k * 20) / 20) ** 3)); }); };
  const bar = t => { const [g, w, h] = lo($('#tlyb')); if (!w) return; g.clearRect(0, 0, w, h); const s = A.tot, C = ['#8fa3c4', '#ffc93a', '#f28b38', '#7be0a0', '#a98bff'], V = [A.T.base, A.T.ret, A.T.rep, A.T.mile, A.T.dig];
    if (!s) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (N[y & 31][x & 31] < .3) px(g, x, y, '#3b2a7a'); return; }
    const grow = still ? 1 : cap(fresh('tlb', t) / .9, 0, 1); let a = w; V.forEach((v, i) => { const b = a - w * v / s * grow; for (let y = 0; y < h; y++) for (let x = Math.round(b); x < Math.round(a); x++) px(g, x, y, (y === 0 ? '#ffffff' : C[i])); a = b; });
    const sh = still ? -9 : (t * 40) % (w + 30) - 15; for (let y = 1; y < h; y++) for (let x = 0; x < 3; x++) { const X = Math.round(w - sh - x + y * .5); if (X > a && X < w) px(g, X, y, '#ffffff55'); } }; // a shine runs along the bar, right to left

  const flask = t => { const c = $('#potc'), [g, w, h] = lo(c); if (!w) return; g.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h - 28, r = Math.min(26, w / 2 - 2), nw = 6, s = A.P[0] + A.P[1] + A.P[2], top = cy - r + 8, bot = cy + r - 2, Cs = ['#7be0a0', '#ffc93a', '#ff7ad9'], Cd = ['#2f8f6a', '#f28b38', '#a1418f'];
    const inside = (x, y) => Math.hypot(x - cx, y - cy) < r - 2 || (Math.abs(x - cx) < nw - 1 && y > 6 && y < cy);
    const edge = (x, y) => !inside(x, y) && (Math.hypot(x - cx, y - cy) < r || (Math.abs(x - cx) < nw + 1 && y > 4 && y < cy - r + 6));
    const grow = still ? 1 : cap(fresh('pot', t) / 1.2, 0, 1), surf = bot - (bot - top) * grow, cuts = [], tt = still ? 0 : t; let acc = 0;
    [0, 1, 2].forEach(i => { acc += s ? A.P[i] / s : 0; cuts.push(bot - (bot - surf) * acc); });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (edge(x, y)) { px(g, x, y, '#0a0620'); continue; }
      if (!inside(x, y)) continue; const n = N[y & 31][x & 31], wave = Math.sin(x * .45 + tt * 3) * 1.3, sy = surf + wave;
      if (!s || y < sy) { px(g, x, y, n < .18 ? '#ffffff22' : '#1a0f3f'); continue; }
      let k = 0; while (k < 2 && y < cuts[k] + Math.sin(x * .3 + k + tt) * 1 + (n - .5) * 2) k++; // dithered seams between the layers
      px(g, x, y, y < sy + 1.5 ? '#ffffff' : n > .78 ? Cd[k] : Cs[k]);
    }
    if (s && !still) for (let i = 0; i < 7; i++) { const bx = Math.round(cx - r * .55 + (i * 37 % 100) / 100 * r * 1.1), by = Math.round(bot - ((t * (6 + i % 3 * 3) + i * 9) % Math.max(4, bot - surf - 2))); if (inside(bx, by) && by > surf + 2) px(g, bx, by, '#ffffffaa', i % 2 + 1, i % 2 + 1); }
    for (let j = 0; j < 9; j++) px(g, Math.round(cx - r * .62 + j * .18), Math.round(cy - r * .35 + j * 1.4), '#ffffff66'); // the glass catches the light
    px(g, cx - nw, 0, '#7a3b1c', nw * 2, 5); px(g, cx - nw + 1, 1, '#b0582a', nw * 2 - 2, 1); }; // the cork

  const BLK = (g, x, y, kind, k, t) => { const o = '#2a0f3d';
    if (kind === 'hit') { px(g, x, y, o, 7, 7); px(g, x + 1, y + 1, '#ffc93a', 5, 5); px(g, x + 1, y + 1, '#fffbe0', 5, 1); px(g, x + 1, y + 1, '#fffbe0', 1, 5); px(g, x + 5, y + 2, '#f28b38', 1, 4); px(g, x + 2, y + 5, '#f28b38', 4, 1); px(g, x + 3, y + 3, '#f28b38'); return; }
    if (kind === 'miss') { px(g, x, y, '#16243a', 7, 7); px(g, x + 1, y + 1, '#24384f', 5, 5); px(g, x + 1, y + 3, '#16243a', 5, 1); px(g, x + 3, y + 1, '#16243a', 1, 2); px(g, x + 2, y + 4, '#16243a', 1, 2); return; }
    const on = still || Math.floor(t * 2) % 2; px(g, x, y, on ? '#ffd84d' : '#ffd84d66', 7, 7); px(g, x + 1, y + 1, '#1a0f3f', 5, 5); const f = Math.round(5 * k); if (f) px(g, x + 1, y + 6 - f, '#ffc93a99', 5, f); }; // the round that is still on: a blinking frame that fills
  const HEART = ['.aa.aa.', 'acbabba', 'abbbbba', '.abbba.', '..aba..', '...a...'], CRACK = ['.aa.aa.', 'abbabba', 'abbabba', '.abab..', '..aba..', '...a...'];
  const HRT = (g, x, y, kind) => kind === 'none' ? sprite(g, HEART, x, y, { a: '#ffffff30' }) : sprite(g, kind === 'ok' ? HEART : CRACK, x, y + 1, kind === 'ok' ? { a: '#2a0f3d', b: '#ff7ad9', c: '#ffe6f7' } : { a: '#2a0f3d', b: '#4a2a55' });
  const stages = t => { const f = fresh('stg', t); root.querySelectorAll('#stg canvas').forEach(c => { const kind = c.dataset.g[0], i = +c.dataset.g.slice(1), x0 = kind === 'q' ? A.quota[i] : A.cyc[i], n = kind === 'q' ? 8 : 6, step = 9;
    c.style.width = (n * step - 2) * 2 + 'px'; c.style.height = '20px'; const [g, w, h] = lo(c); if (!w) return; g.clearRect(0, 0, w, h);
    const items = kind === 'q' ? [...x0.s.history.slice(-7).map(b => (b ? 'hit' : 'miss')), 'now'] : (() => { const l = (x0.s.history || []).slice(-6).map(b => (b ? 'ok' : 'bad')); return [...Array(6 - l.length).fill('none'), ...l]; })();
    items.forEach((it, j) => { const at = still ? 1 : cap((f - j * .07) / .28, 0, 1); if (!at) return; const dy = Math.round(-3 * Math.sin(Math.PI * at)), x = w - (j + 1) * step + 2; /* the newest at the left end, as time runs in this page */
      if (kind === 'q') BLK(g, x, 3 + dy, it, x0.s.times ? Math.min(1, x0.s.count / x0.s.times) : 0, t); else HRT(g, x, 3 + dy, it); }); }); };

  const film = t => { const [g, w, h] = lo($('#jrc')); if (!w) return; g.clearRect(0, 0, w, h); const B = A.J, n = B.length, m = Math.max(...B, .001), cw = w / n, grow = still ? 1 : cap(fresh('jr', t) / .7, 0, 1), base = h - 7;
    px(g, 0, base + 1, '#0a0620', w, 6); const off = still ? 0 : Math.floor(t * 6) % 6; for (let x = -off; x < w; x += 6) px(g, x + 2, base + 3, '#ffffff40', 2, 2); // a strip of film runs under the bars
    B.forEach((v, j) => { const x0 = Math.round(w - (j + 1) * cw) + 2, bw = Math.max(2, Math.round(cw) - 4), bh = Math.round((base - 4) * v / m * grow); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const Y = base - y, n2 = N[Y & 31][(x0 + x) & 31]; px(g, x0 + x, Y, y === bh - 1 ? '#ffe6f7' : n2 < .25 * y / Math.max(1, bh) ? '#a1418f' : '#ff7ad9'); } }); };

  const belt = t => { const [g, w, h] = lo($('#btc')); if (!w) return; g.clearRect(0, 0, w, h); const n = A.IN.length, m = Math.max(...A.IN, ...A.OUT, 1), cw = w / n, mid = Math.round(h / 2), grow = still ? 1 : cap(fresh('bt', t) / .7, 0, 1), room = mid - 4;
    px(g, 0, mid - 1, '#0a0620', w, 3); const off = still ? 0 : Math.floor(t * 8) % 8; for (let x = w + off; x > -8; x -= 8) px(g, x - 4, mid, '#8fa3c4', 3, 1); // the belt moves right to left, with time
    for (let j = 0; j < n; j++) { const x0 = Math.round(w - (j + 1) * cw) + 2, bw = Math.max(2, Math.round(cw) - 4), a = Math.round(room * A.IN[j] / m * grow), b = Math.round(room * A.OUT[j] / m * grow);
      for (let y = 0; y < a; y++) px(g, x0, mid - 3 - y, y === a - 1 ? '#e8eef8' : '#8fa3c4', bw, 1); for (let y = 0; y < b; y++) for (let x = 0; x < bw; x++) { const Y = mid + 3 + y; px(g, x0 + x, Y, y === b - 1 ? '#fffbe0' : N[Y & 31][(x0 + x) & 31] < .3 * y / Math.max(1, b) ? '#f28b38' : '#ffc93a'); } } };

  const coinsLine = t => { const [g, w, h] = lo($('#wac')); if (!w) return; g.clearRect(0, 0, w, h); const L2 = A.line, n = L2.length; if (!n) return; const lo2 = Math.min(0, ...L2.map(p => p.v)), hi = Math.max(1, ...L2.map(p => p.v)), y = v => Math.round(h - 4 - (v - lo2) / (hi - lo2) * (h - 12));
    const grow = still ? n : Math.ceil(n * cap(fresh('wa', t) / .9, 0, 1)), sx = j => Math.round(w - 2 - j * (w - 4) / Math.max(1, n - 1)); let last = null;
    for (let j = 0; j < grow; j++) { const p = L2[j], X = sx(j), Y = y(p.v), X2 = j + 1 < n ? sx(j + 1) : X; for (let x = X2; x <= X; x++) { for (let yy = Y + 2; yy < h; yy++) if (N[yy & 31][x & 31] < .5 * (1 - (yy - Y) / (h - Y))) px(g, x, yy, '#f28b3866'); px(g, x, Y, '#ffd84d', 1, 2); }
      if (last != null && last !== Y) px(g, X, Math.min(last, Y), '#ffd84d', 1, Math.abs(last - Y) + 1); last = Y;
      if (p.buy) { const bx = X - 2; sprite(g, ['aaaaa', '.aaa.', '..a..'], bx, Math.max(0, Y - 7), { a: '#ff7ad9' }); } }
    const j = grow - 1, X = sx(j), Y = y(L2[j].v); if (still || Math.floor(t * 2.5) % 2) px(g, X - 1, Y - 1, '#fffbe0', 3, 3); }; // the newest day blinks, a cursor on the score

  return {
    update,
    draw(t) { if (!A) return; if (vis($('#tly'))) { count(t); bar(t); } if (vis($('#potc'))) flask(t); if (vis($('#stg'))) stages(t); if (vis($('#jrc'))) film(t); if (vis($('#btc'))) belt(t); if (vis($('#wac'))) coinsLine(t); },
  };
}
