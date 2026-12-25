// Quest Life: the main screen.
/* global QL */
import { auth } from './auth.js';
import { APP_VERSION, DIGEST_URL } from './config.js';
import { state, api, init, refresh, subscribe, emit, toasts, undoToast, toast as plain, eventsOn, allTaskRoots, toggleTask, addTask, updateTask, deleteTask, setTaskReminder, reminderOf, nextUp, hasTaskList, TASK_LIST } from './data.js';
import { H, loadHabits, sorted, valueOn, setValue, saveHabit, deleteHabit, habitById, reorder, CYCLES, charge } from './habits.js';
import { weather, wmo, weatherLink, outfit, digestIndex } from './extras.js';
import { parseHebrew } from './voice.js';
import { pickDate, pickTime } from './pick.js';
import { matchEmojis } from './emoji.js';
import { pickEmoji, usedEmoji } from './emojipick.js';
import { esc, ymd, fromYmd, addDays, hm, dayName, longDate, relDayLabel, countdown, uid, daysBetween, haptic as buzz } from './util.js';
import { ECO, ECO_TEXT, ECO_GROUPS, LEVELS, gday, tier, habitCoins, eventCoins, eventLevel, lastMark, guess, split } from './coins.js';
import { L, local, open, put, drop, has, ever, pref, setPref, dayRows, sum, total, sync, recount } from './ledger.js';
import { $, still, cap, now, COL, SRC, sound, play, burst, boing, flying, ground, drawFx, drawBar, tabFrom, wipe, W, dots, orb, sparkle, heat, spinCoin, CHEST, CHEST_OPEN, TROPHY, opt, impact } from './fx.js';
import { ticks, hooks as bhooks } from './bounties.js';
import { wild } from './wild.js';
import * as statistics from './stats.js';
import * as shop from './shop.js';
import * as miles from './miles.js';
import * as trips from './trips.js';
import * as gallery from './gallery.js';
import { celebrate, staging, drawStage } from './stage.js';

const back = auth.handleRedirect(), NAMES = ['Journey', 'Rituals', 'Bounties'];
let ago = 0, drag = null, peek = null, day = gday(), tab = 1, editing = false, moreT = false, sky = 0, spin = 0, wx = null, dig = null, pane = '', popped = null, ready = null;
const eco = () => ({ ...ECO, ...pref('eco', {}) }), demo = () => state.mode === 'demo', key = () => ymd(day);
const haptic = ms => { if (local.get('hap') !== 0) buzz(ms); }, theme = () => { document.documentElement.style.colorScheme = local.get('theme') || ''; }; theme(); if (local.get('splash') === 0) $('#splash').remove();
const again = () => { try { sessionStorage.setItem('ql:again', 1); } catch {} location.reload(); }; // a reload for a new version: the splash already played
try { if (sessionStorage.getItem('ql:again')) { sessionStorage.removeItem('ql:again'); $('#splash')?.remove(); } } catch {}
const pile = new QL.Pile($('#pile'), .65); pile.set(0, 0, true);

// signed in before, but the sign-in ran out: hop to Google quietly
const online = () => navigator.onLine !== false;
if (auth.shouldSilentRefresh() && online()) auth.login({ silent: true }); else boot();

/* ---------- what there is to do today ---------- */
const rituals = sorted;
// how long a ritual recharges; until someone chooses, what the older app knew about it ("once a month")
const cyc = h => pref('cyc:h:' + h.id) ?? { p: h.times === 1 && h.period !== 'day' ? h.period : '' };
const seenDay = () => addDays(day, -ago); // the day the rituals grid shows: today, or up to two days back
const power = (h, d = day) => { const c = cyc(h); return CYCLES[c.p] ? { p: c.p, ...charge(c.p, lastMark(H.log, h.id, d), c.at && fromYmd(c.at), d) } : null; }; // by the marks before today, so nothing jumps under the finger
const urgent = () => (demo() || H.known ? rituals().filter(h => !valueOn(h, day)).map(h => ({ h, c: power(h) })).filter(x => x.c?.left < 0).sort((a, b) => a.c.left / SPAN[a.c.p] - b.c.left / SPAN[b.c.p]) : []), SPAN = { week: 7, '2weeks': 14, month: 30, '2months': 61, '3months': 91, '6months': 182, year: 365 };
const long = n => (n === 1 ? 'יום' : n === 2 ? 'יומיים' : n < 14 ? `${n} ימים` : n < 18 ? 'שבועיים' : n < 46 ? `${Math.round(n / 7)} שבועות` : n < 76 ? 'חודשיים' : n < 351 ? `${Math.round(n / 30)} חודשים` : 'שנה');
const lvlH = h => pref('lvl:h:' + h.id) || 'base';
const went = ev => !ev.guests?.some(g => g.self && g.status === 'declined');
const evs = (d = day) => eventsOn(d).filter(e => ymd(new Date(Math.max(e.start, d))) === ymd(d) && went(e));
const evId = e => `e|${e.calId}|${e.id}`, evDay = e => ymd(gday(e.start));
const paying = e => !e.allDay && !e.birthday;
const waiting = () => [...evs(addDays(day, -1)), ...evs()].filter(e => paying(e) && e.end <= new Date() && evDay(e) >= (local.get('start') || key()) && !ever(evId(e)));
const added = t => { const s = pref('seen:' + t.id) || (t.updated && ymd(new Date(t.updated))); return s || key(); }; // Google keeps no creation date, so: first seen here, or last changed
const doneAt = t => t.status === 'completed';
const bounties = () => { const r = allTaskRoots().filter(t => t.title), late = t => !doneAt(t) && t.due && t.due > key(), by = (a, b) => added(b).localeCompare(added(a)) || String(a.position).localeCompare(String(b.position)); const now = r.filter(t => !late(t)).sort(by), later = r.filter(late).sort((a, b) => a.due.localeCompare(b.due)), due = now.filter(t => t.due && t.due <= key()).sort((a, b) => a.due.localeCompare(b.due)); return { now, later, all: [...due, ...now.filter(t => !due.includes(t)), ...later] }; }; // all: one grid, a dated quest in its date's place
const level = t => pref('lvl:' + t.id) || guess(t.title), tId = t => `t|${t.id}`, hId = (h, n, d = key()) => `h|${d}|${h.id}|${n}`;

/* ---------- earning and giving back ---------- */
const SAY = { none: 'קווסט הושלם!', month: 'פעם נוספת החודש!', week: 'שוב השבוע!', day: 'יומיים ברצף!' };
function award(row, el, say, delay = 0) { put({ day: key(), ...row }); if (el) { burst(row.id, row.c, el, delay); if (!delay) popped = el.dataset.id; } if (say) say1(row.e, say, row.n, row.c); haptic(12); }
function refund(id, e, text, name, more = 0) { ground(id); const c = drop(id); play('undo'); const m = tally() + more; say1(e, text, m ? `${name}, וגם אבן דרך` : name, -c - m, true); }
async function can() { // marks wait for the first sync, so they never land on an old copy of the habits
  if (state.mode === 'away') { plain(online() ? 'צריך להתחבר שוב לגוגל כדי לסמן' : 'אין אינטרנט. אפשר יהיה לסמן כשהחיבור יחזור'); return false; }
  if (ready) await ready;
  if (state.mode === 'live' && !H.known) { plain('הטקסים עוד בדרך מגוגל. אפשר לסמן בעוד רגע'); return false; }
  return state.mode !== 'away';
}
const PAST = ['', 'אתמול', 'שלשום'];
/* the day's plan: which rituals today, asked on the first visit of the day. n is the first count; going past it pays */
const todayPlan = () => { const p = pref('plan'); return p?.d === key() ? p : null; }, doneN = () => todayPlan()?.n ? rituals().reduce((a, h) => a + valueOn(h, day), 0) : rituals().filter(h => valueOn(h, day)).length; // with a plan, every mark counts: a ritual can be planned more than once a day
async function markHabit(h, el) {
  const g = ago, d = seenDay(), k = ymd(d); if (!await can()) return; const n = valueOn(h, d) + 1;
  const t = tier(lastMark(H.log, h.id, d), d), row = { id: hId(h, n, k), k: 1, e: h.emoji, n: h.name, c: habitCoins(eco(), t, n, lvlH(h)) }; setValue(h.id, d, n);
  if (g) { popped = h.id; play('done'); award({ ...row, day: k, t: +d + 12 * 36e5 }, null, `נוסף ל${PAST[g]}!`); return ritualMiles(h, n, d, row.id); } // those coins belong to that day's pile, so nothing flies to today's
  const p = todayPlan(), over = p?.n > 0 && doneN() > p.n; if (over) { row.c += eco().over; haptic(30); }
  award(row, el, over ? 'מעבר לתוכנית!' : n > 1 ? `פעם ${n} היום!` : SAY[t]); if (lvlH(h) === 'hard') impact(); if (over) happen('over', row.id, k, h.name); ritualMiles(h, n, d, row.id);
}
async function unmarkHabit(h) { const d = seenDay(); if (!await can()) return; const n = valueOn(h, d); if (!n) return; setValue(h.id, d, n - 1); const p = !ago && todayPlan(), lost = (n === 1 ? miles.revoke('house', ymd(d)) + miles.revoke('charged', ymd(d)) : 0) + (p?.n > 0 && doneN() <= p.n ? miles.revoke('over', ymd(d)) : 0); /* back within the plan: the bonus stage goes too */ guardian(); refund(hId(h, n, ymd(d)), '↩', 'הסימון בוטל', h.name, lost); }
const kept = {}; // a reminder that went away with the mark comes back with the undo
async function markTask(t, el) {
  if (!await can() || String(t.id).startsWith('tmp-')) return; const s = split(t.title, '📝'), r = reminderOf(t.id);
  if (doneAt(t)) { toggleTask(t.id, { silent: true }); const lost = miles.revoke('bounty', key()); if (kept[t.id] > new Date()) setTaskReminder(t.id, kept[t.id]); return refund(tId(t), '↩', 'הסימון בוטל', s.n, lost); }
  const waited = daysBetween(fromYmd(added(t)), day), open = bounties().now.filter(x => !doneAt(x) && x.id !== t.id).length; if (r) kept[t.id] = r.time; toggleTask(t.id, { silent: true }); award({ id: tId(t), k: 2, e: s.e, n: s.n, c: eco()[level(t)] }, el, 'קווסט הושלם!'); if (level(t) === 'hard') impact();
  const id = tId(t), k = key(); if (r && Math.abs(r.time - new Date()) <= 18e5) happen('dot', id, k, s.n); if (waited >= 21) happen('ghost', id, k, s.n); if (waited >= 63) happen('arch', id, k, s.n); if (!open && dayRows(k).filter(x => x.k === 2).length >= 3) happen('bounty', id, k); tally();
}
function collect() { // events that ended count by themselves; on Journey the coins fly from the card, elsewhere from the tab
  if (state.mode === 'away') return; const l = waiting(); if (!l.length) return; let n = 0;
  l.forEach((e, i) => { const s = split(e.title, '📅'), c = eventCoins(eco(), e), el = (tab === 0 && document.querySelector(`[data-id="${CSS.escape(evId(e))}"]`)) || $('#tab0'); n += c; award({ id: evId(e), day: evDay(e), t: +e.end, k: 0, e: s.e, n: s.n, c }, el, '', i * .35); });
  const s = split(l[0].title, '📅'); say1(l.length > 1 ? '📅' : s.e, l.length > 1 ? `${l.length} אירועים נאספו!` : 'האירוע נאסף!', l.length > 1 ? 'לא היית באחד? אפשר לבטל בכרטיס' : s.n, n);
  l.forEach(wet); tally();
}
const wet = e => { const w = [wx?.today, wx?.tomorrow].find(x => x?.date === evDay(e)); if (w?.rainMm >= 1 && evDay(e) === key() && e.location && !/https?:|zoom|meet\b/i.test(e.location)) happen('storm', evId(e), key(), split(e.title, '📅').n); };
function skipEvent(e) { const s = split(e.title, '📅'), id = evId(e); if (has(id)) refund(id, '↩', 'לא הייתי', s.n); else award({ id, day: evDay(e), t: +e.end, k: 0, e: s.e, n: s.n, c: eventCoins(eco(), e) }, document.querySelector(`[data-id="${CSS.escape(id)}"]`), 'בכל זאת הייתי!'); if (has(id)) { wet(e); tally(); } }

/* ---------- home-screen widgets: a 'widget' tab in the coins sheet. A tick there waits here, then plays on its own tab ---------- */
const WT = 'widget', WH = ['סוג', 'מזהה', 'אימוג׳י', 'שם', 'פרטים', 'מטבעות', 'באפליקציה', 'בוידג׳ט', 'יום', 'עודכן', 'יעד', 'בתוכנית', 'נותר'];
/* a tick from the widget: the day, and '#3' when it means the third time that day. The app plays marks up to that count, so reading it twice adds nothing */
const wTick = v => { const m = /^(\d{4}-\d\d-\d\d)(?:#(\d+))?$/.exec(String(v || '')); return m ? { d: m[1], n: Math.min(20, +m[2] || 1) } : null; };
const goal = (h, p = todayPlan()) => Math.max(1, p?.ids?.includes(h.id) ? p.x?.[h.id] || 1 : 0, h.period === 'day' && h.times > 1 ? h.times : 0); /* how many times today: the day's plan, or a ritual that is several times a day by itself */
const wq = () => local.get('wq') || { r: [], b: [] }, wkeep = q => { local.set('wq', q); emit(); }, nap = ms => new Promise(r => setTimeout(r, ms));
const left = (h, v) => { const c = power(h); return !c || v || c.left > 7 ? '' : c.left > 0 ? (c.left === 1 ? 'מחר' : 'עוד ' + long(c.left)) : c.left < 0 ? 'מחכה לך' : 'היום'; }; /* as the tile says it, from a week before */
function wRows() {
  const k = key(), q = wq(), out = [WH];
  const p = todayPlan();
  for (const h of rituals()) { const v = valueOn(h, day), w = q.r.find(x => x.id === h.id); out.push(['R', h.id, h.emoji || '', h.name, v > 1 ? `${v} פעמים היום` : '', habitCoins(eco(), tier(lastMark(H.log, h.id, day), day), v + 1, lvlH(h)), v ? String(v) : '', w ? w.d + (w.n > 1 ? '#' + w.n : '') : '', k, '', String(goal(h, p)), p?.ids?.includes(h.id) ? '1' : '', left(h, v)]); }
  /* Bounties have their own tab now, which the widget reads and writes itself */
  return out;
}
let wBusy = 0, wLast = '', wT = 0;
async function wSync(pull) { // pull: read the ticks first; else only when what the widget shows has changed
  if (state.mode !== 'live' || !H.known || wBusy) return; const sh = local.get('sheet'); if (!sh) return;
  const rows = wRows(), s = JSON.stringify(rows); if (!pull && s === wLast) return; if (rows.length < 2) return; /* never empty the widget's tab */ wBusy = 1;
  try {
    const a = api(); if (!wLast) await a.ensureTabs(sh.id, [WT]); const t = (await a.readSheet(sh.id, [WT]))[WT] || [], q = wq(), was = JSON.stringify(q), far = ymd(addDays(day, -2));
    for (const [kind, id, , , , , , inW] of t.slice(1)) { const h = kind === 'R' && habitById(id); if (!h) continue; const w = wTick(inW), i = q.r.findIndex(x => x.id === id);
      if (w && w.d >= far && valueOn(h, fromYmd(w.d)) < w.n) { if (i < 0) q.r.push({ id, d: w.d, n: w.n }); else q.r[i] = { id, d: w.d, n: w.n }; } else if (i >= 0 && (!w || q.r[i].d === w.d)) q.r.splice(i, 1);
    }
    if (JSON.stringify(q) !== was) { wkeep(q); wPlay(); }
    const fresh = wRows(); fresh[1] && (fresh[1][9] = new Date().toISOString()); await a.writeSheet(sh.id, { [WT]: fresh }); wLast = JSON.stringify(wRows()); local.set('wsync', { at: Date.now(), n: fresh.length - 1 });
  } catch (e) { console.warn('widget', e); local.set('wsync', { ...local.get('wsync'), err: String(e?.message || e).slice(0, 80), errAt: Date.now() }); } finally { wBusy = 0; }
}
subscribe(() => { if (!wT) wT = setTimeout(() => { wT = 0; wSync(); }, 4000); bq(); }); /* within 4 s of the first change, however often the screen redraws */
document.addEventListener('visibilitychange', () => { if (!document.hidden && !booting) wSync(true); }); /* back from the home screen: read the widget's ticks */
function bq() { /* a Bounty ticked on the widget waits for its tab; a tick taken back there leaves the queue */ const q = wq(), t = ticks(), b = [...q.b.filter(id => t.includes(id)), ...t.filter(id => !q.b.includes(id))]; if (String(b) !== String(q.b)) { q.b = b; local.set('wq', q); wPlay(); } }
bhooks.coins = t => eco()[level(t)];
bhooks.emoji = t => split(t.title, '📝').e; /* the widget shows the same emoji as the app */
bhooks.took = (id, title, remind, coins) => { /* a Bounty added on the widget, with its coins and reminder chosen there */ const c = +coins, l = Object.keys(LEVELS).find(k => c && (c === eco()[k] || c === ECO[k])); if (l && l !== guess(title)) setPref('lvl:' + id, l); setPref('seen:' + id, key());
  const m = /^(\d{4}-\d\d-\d\d) (\d\d):(\d\d)$/.exec(remind || ''), at = m && new Date(+m[1].slice(0, 4), +m[1].slice(5, 7) - 1, +m[1].slice(8), +m[2], +m[3]); if (at && at > new Date() && !reminderOf(id)) setTimeout(() => setTaskReminder(id, at), 1500); }; bhooks.remind = t => { const r = reminderOf(t.id); return r ? `${ymd(r.time)} ${hm(r.time)}` : ''; };
let wOn = 0; async function wPlay() { // the full mark, with its sound, coins and toast, once its tab is open
  if (wOn || (tab !== 1 && tab !== 2)) return; const q = wq(), l = tab === 1 ? q.r : q.b; if (!l.length) return; if (booting || W.hid || dlg.open || $('#splash')) return void setTimeout(wPlay, 900); wOn = 1;
  if (tab === 1) q.r = []; else q.b = []; wkeep(q);
  try { for (const x of l) { await nap(450);
    if (tab === 1) { const d = fromYmd(x.d), g = daysBetween(d, day), h = habitById(x.id); if (!h || g < 0 || g > 2) continue; for (let k = 0; valueOn(h, d) < (x.n || 1) && k < 20; k++) { if (k) await nap(450); const was = ago; ago = g; const p = markHabit(h, g ? null : document.querySelector(`#pane [data-id="${CSS.escape(h.id)}"]`)); ago = was; await p; } }
    else { const t = allTaskRoots().find(y => y.id === x); if (t && !doneAt(t)) await markTask(t, document.querySelector(`#pane [data-id="${CSS.escape(t.id)}"]`)); } } }
  finally { wOn = 0; }
}

function asked() { /* a widget opens the app here: ?tab=r Rituals, ?tab=b Bounties, ?add=b Bounties with a new one to fill in */ const t = /[?&]tab=([rb])\b/.exec(location.search); if (t) { history.replaceState(history.state, '', location.pathname); go(t[1] === 'r' ? 1 : 2); return; } if (!/[?&]add=b\b/.test(location.search)) return; history.replaceState(history.state, '', location.pathname); const open = () => setTimeout(() => can().then(ok => ok && editor('t')), 350); if (tab === 2) open(); else go(2, open); }
addEventListener('pageshow', e => { if (e.persisted) asked(); });

/* ---------- milestones ---------- */
let news = []; // given, and waiting for their moment on screen; until then their coins are not on the pile
const env = () => ({ rituals, days: id => { let n = 0; for (const k in H.log) if (H.log[k] > 0 && k.endsWith('|' + id) && k.length === id.length + 11) n++; return n; }, hard: r => (r.k === 1 && r.id.startsWith('h|') ? pref('lvl:h:' + r.id.split('|')[2]) === 'hard' : r.c >= eco().hard), start: Object.values(L.rows).reduce((a, r) => (!r.x && r.k < 4 && r.day < a ? r.day : a), key()) });
const happen = (...a) => news.push(...miles.moment(...a)), medalSum = () => sum(Object.values(L.rows).filter(r => r.k === 5 && !r.x)), pending = () => sum(news.filter(x => has(x.r.id) && x.r.day === key()).map(x => x.r));
function ritualMiles(h, n, d, id) {
  const k = ymd(d), c = power(h, d), last = lastMark(H.log, h.id, d), slow = rituals().map(x => ({ x, c: power(x, d) })).filter(x => x.c);
  if (n === 1) { if (c && last && Math.abs(c.left) <= 2) happen('timing', id, k, h.name); if (!c && last && daysBetween(last, d) > 14) happen('back', id, k, h.name); if (c && slow.length >= 3 && slow.every(x => valueOn(x.x, d) || x.c.left > 0)) happen('charged', id, k);
    if (rituals().filter(x => valueOn(x, d)).length >= 3 && rituals().every(x => valueOn(x, d) || power(x, d)?.left > 0)) happen('house', id, k); }
  guardian(); tally();
}
function guardian() { shop.shields().forEach(({ r, s }) => { if (s.d) happen('guard', r.id, key(), s.n); }); miles.guard(day).forEach(x => happen('guard', x.id, key(), x.n)); } // a shield that has just saved a week
function tally(quiet) { // brings the last days in line; → coins of milestones that no longer hold
  if (state.mode === 'away' || (state.mode === 'live' && (!H.known || !L.prefs.mileAt && L.sync !== 'ok'))) return 0; const was = medalSum(), n0 = news.length, e = env(), begin = !pref('mileAt');
  for (let i = quiet || 2; i >= 0; i--) { const d = addDays(day, -i); if (ymd(d) >= e.start) news.push(...miles.check(d, e)); } news.push(...miles.long(day, e, begin)); if (begin) setPref('mileAt', key());
  if (quiet) news = []; const won = sum(news.slice(n0).map(x => x.r)), lost = was + won - medalSum(); news = news.filter(x => has(x.r.id)); if (news.length) herald(); return Math.max(0, lost);
}
let hw = 0; function herald() { clearTimeout(hw); hw = setTimeout(() => { // one great one a day takes the screen, the rest share a toast
  news = news.filter(x => has(x.r.id)); if (!news.length) return emit(); if (document.hidden || $('#splash') || staging() || $('#toast').classList.contains('in')) return herald();
  const great = pref('big') === key() ? null : news.filter(x => x.m.how).sort((a, b) => b.m.c - a.m.c)[0];
  if (great) { if (dlg.open) return herald(); setPref('big', key()); return celebrate(great.m, great.label, great.r.c, () => { news = news.filter(x => x !== great); if (great.r.c && great.r.day === key()) burst(great.r.id, great.r.c, $('#today')); emit(); if (news.length) herald(); }); }
  const l = news, c = sum(l.map(x => x.r)), m = l.map(x => x.m).sort((a, b) => b.c - a.c); news = []; medal = m[0]; play('stage'); haptic(12);
  pill(`<canvas class="te" width="48" height="48"></canvas><span class="tx"><bdi>${l.length > 1 ? `${l.length} אבני דרך!` : m[0].n}</bdi><small${l.length > 1 ? ' dir="ltr" style="text-align:right"' : ''}>${esc(l.length > 1 ? m.map(x => x.n).join(' · ') : l[0].label || m[0].d)}</small></span><span class="tn">${c ? '+' + c : ''}</span>`, false, 4600);
  l.filter(x => x.r.c && x.r.day === key()).forEach(x => burst(x.r.id, x.r.c, $('#toast'))); emit(); }, 400); }
let medal = null;

// marks made elsewhere (the older app, Google Tasks) get their coins too, quietly
function reconcile() {
  if (state.mode !== 'live' || !H.known) return; let n = 0; const start = local.get('start') || key();
  for (let i = 2; i >= 0; i--) { const d = addDays(day, -i), k = ymd(d); if (k < start) continue;
    for (const h of rituals()) { const v = valueOn(h, d), t = tier(lastMark(H.log, h.id, d), d);
      for (let j = 1; j <= v; j++) if (!has(hId(h, j, k))) n += put({ id: hId(h, j, k), day: k, t: i ? +d + 12 * 36e5 : Date.now(), k: 1, e: h.emoji, n: h.name, c: habitCoins(eco(), t, j, lvlH(h)) }).c;
      for (let j = v + 1; has(hId(h, j, k)); j++) n -= drop(hId(h, j, k)); } }
  for (const t of allTaskRoots()) { if (doneAt(t) && t.completed && ymd(gday(new Date(t.completed))) === key() && !has(tId(t))) { const s = split(t.title, '📝'); n += put({ id: tId(t), day: key(), t: Date.parse(t.completed), k: 2, e: s.e, n: s.n, c: eco()[level(t)] }).c; } else if (!doneAt(t) && has(tId(t))) n -= drop(tId(t)); }
  if (n > 0) say1('🎒', 'נאסף גם מה שסומן בחוץ', 'סימונים מהאפליקציה הקודמת ומגוגל', n);
}

/* ---------- the weekly digest: read on its own page, counted here ---------- */
async function digest() {
  if (demo()) { dig = { id: '', n: 40, r: 15 }; return emit(); }
  const id = (await digestIndex())[0]?.id; if (!id) return; if (dig?.id !== id) { const j = await fetch(`${DIGEST_URL}data/${id}.json`).then(r => r.json()).catch(() => null); if (!j) return; dig = { id, ids: (j.items || []).map(x => x.id) }; }
  let read = []; try { read = JSON.parse(localStorage.getItem('dd-read-' + id)) || []; } catch { /* nothing read */ } read = dig.ids.filter(x => read.includes(x)); dig.n = dig.ids.length; dig.r = read.length;
  if (state.mode === 'live') { if (!pref('digStart')) setPref('digStart', { id, had: read }); // what was read before the game began doesn't pay
    const had = pref('digStart'), fresh = read.filter(x => !(had.id === id && had.had.includes(x)) && !ever(`g|${id}|${x}`)); fresh.forEach(x => put({ id: `g|${id}|${x}`, day: key(), k: 3, e: '📰', n: 'פריט בתלקיט', c: eco().dig })); let n = fresh.length * eco().dig;
    if (dig.n && dig.r === dig.n && !(had.id === id && had.had.length === dig.n) && !ever(`g|${id}|end`)) { n += eco().digEnd; put({ id: `g|${id}|end`, day: key(), k: 3, e: '🏆', n: 'התלקיט הושלם', c: eco().digEnd }); } if (n) say1('📰', dig.r === dig.n ? 'התלקיט הושלם!' : 'קראת בתלקיט', fresh.length === 1 ? 'פריט אחד' : `${fresh.length} פריטים`, n); if (has(`g|${id}|end`) && L.rows[`g|${id}|end`].day === key()) happen('page', `g|${id}|end`, key()); tally(); }
  emit();
}

/* ---------- toasts ---------- */
let tt; function pill(html, bad, ms) { const el = $('#toast'); el.className = bad ? 'bad' : ''; el.innerHTML = `<div>${html}</div>`; if (el.showPopover) { if (el.matches(':popover-open')) el.hidePopover(); el.showPopover(); } void el.offsetWidth; el.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => el.classList.replace('in', 'out') || 0, ms); }
const say1 = (e, a, b, n, bad) => pill(`<span class="te">${esc(e)}</span><span class="tx">${esc(a)}<small>${esc(b)}</small></span><span class="tn">${n > 0 ? '+' : ''}${n}</span>`, bad, 3400);
toasts.listeners.add(t => { if (t) pill(`<span class="te">${t.undo ? '🗑️' : '📜'}</span><span class="tx" style="white-space:normal">${esc(t.text)}</span>${t.undo ? '<button data-undo>ביטול</button>' : '<span></span>'}`, true, 6000); else if ($('#toast [data-undo]')) $('#toast').classList.replace('in', 'out'); });
$('#toast').onclick = e => { if (e.target.closest('[data-shop]')) { $('#toast').classList.replace('in', 'out'); return market(); } if (e.target.closest('[data-undo]')) { undoToast(); play('undo'); } };

/* ---------- drawing the page ---------- */
const PAGE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M3 5h18v16H3zM8 2.5v4M16 2.5v4"/></svg>', PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/></svg>';
const OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="square" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const NOTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h8"/></svg>', DATE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M4 6h16v14H4zM4 10.5h16M8 3v4M16 3v4"/></svg>', BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zM10 20.5h4"/></svg>';
let called = null;
const TIDE = [[0, [123, 92, 255]], [.55, [255, 111, 208]], [.85, [255, 201, 58]], [1, [242, 139, 56]]]; // a periodic ritual's water: purple, then pink, then our yellow and orange
const tideRgb = f => { f = Math.max(0, Math.min(1, f)); const i = TIDE.findIndex(x => x[0] >= f), [a, b] = i < 1 ? [TIDE[0], TIDE[0]] : [TIDE[i - 1], TIDE[i]], k = b[0] === a[0] ? 0 : (f - a[0]) / (b[0] - a[0]); const A = hsl(a[1]), B = hsl(b[1]); let dh = B[0] - A[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; return rgbOf([(A[0] + dh * k + 360) % 360, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]); }; /* blended by hue, not by red-green-blue: pink to yellow runs through a full coral, not a greyish peach */
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const x = Math.max(r, g, b), n = Math.min(r, g, b), l = (x + n) / 2, d = x - n; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
const rgbOf = ([h, s, l]) => { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return [r, g, b].map(v => Math.round((v + m) * 255)); };
const tide = f => `rgb(${tideRgb(f)})`, inks = f => { const [r, g, b] = tideRgb(f), dark = r * .3 + g * .6 + b * .1 > 140 ? 'dk' : 'wh'; return [f >= .14 && dark + '-n', f >= .6 && dark + '-t'].filter(Boolean).join(' '); }; // the words the water reaches turn dark or white, whichever reads
const tile = (h, c) => { const v = valueOn(h, seenDay()), on = v > 0; return `<div class="q ${on ? 'on' : ''} ${!ago && todayPlan()?.ids.includes(h.id) ? 'pl' + (planted.has(h.id) ? ' plant' : '') : ''} ${c ? 'ch ' + (c.left < 0 && !on ? 'wt dk-n dk-t' : inks(c.f)) : ''} ${called === h.id && !on ? 'call' : ''}" data-id="${esc(h.id)}"${c || planted.has(h.id) ? ` style="${planted.has(h.id) ? `--pi:${planted.get(h.id)};` : ''}${c ? `--f:${Math.round(Math.min(1, c.f) * 100)}%;--uc:${tide(c.f)};--us:rgb(${tideRgb(c.f).map(v => Math.round(v * .62))})` : ''}"` : ''}><button data-h="${esc(h.id)}" aria-pressed="${on}">${c && !on ? `<small class="lf">${c.left > 0 ? (c.left === 1 ? 'מחר' : 'עוד ' + long(c.left)) : c.left < 0 ? 'מחכה לך!' : 'היום'}</small>` : ''}<span class="e">${esc(h.emoji)}</span><span class="nm">${esc(h.name)}</span></button>${on && !editing ? `<span class="pm"><button data-hm="${esc(h.id)}" data-s="−" aria-label="פחות ${esc(h.name)}"></button>${v}<button data-h="${esc(h.id)}" data-s="+" aria-label="עוד ${esc(h.name)}"></button></span>` : ''}</div>`; };
const remAt = t => { const r = !doneAt(t) && reminderOf(t.id); return r && ymd(r.time) >= key() ? r : null; }; // a reminder that already rang on an earlier day is over
const remTxt = (r, short) => (ymd(r.time) === key() ? '' : (short ? `${r.time.getDate()}.${r.time.getMonth() + 1}` : relDayLabel(r.time, day)) + ' ') + hm(r.time); // beside the notes, a later day is a short date
const when = t => (!t.due ? '' : t.due === key() ? 'היום' : relDayLabel(fromYmd(t.due), day)); // only a real date; a quest with none says nothing
const age = t => { if (doneAt(t)) return ''; const w = daysBetween(fromYmd(added(t)), day); return w >= 63 ? 'old3' : w >= 42 ? 'old2' : w >= 21 ? 'old1' : ''; }; // a quest left waiting turns to old stone: moss at three weeks, vines at six, a ruin at nine
const hsh = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const ruin = (t, a) => { if (!a) return ''; const L = +a[3]; let h = hsh(t.id); const R = () => (h = (Math.imul(h ^ h >>> 15, 2246822507) + 0x9e3779b9) >>> 0) / 4294967296, mix = l => l.map(v => [R(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]); // moss creeps in from its own edges, more of them each stage; vines keep to the edges, away from the words
  const TW = [0, 24, 40, 64], M = { b: (p, s) => `var(--tb${s}) ${p}% 100%/${TW[s]}px 20px no-repeat`, t: (p, s) => `var(--tt${s}) ${p}% 0/${TW[s]}px 20px no-repeat`, l: (p, s) => `var(--tl${s}) 0 ${p}%/20px ${TW[s]}px no-repeat`, r: (p, s) => `var(--tr${s}) 100% ${p}%/20px ${TW[s]}px no-repeat` }, V = { L: 'var(--vine) 0 0/16px 64px repeat-y', R: 'var(--vine) 100% 0/16px 64px repeat-y', T: 'var(--vinet) 0 0/64px 16px repeat-x', BL: 'var(--vup) 10% 100%/16px 80px no-repeat', BR: 'var(--vup) 90% 100%/16px 80px no-repeat', TL: 'var(--vdn) 16% 0/16px 72px no-repeat', TR: 'var(--vdn) 84% 0/16px 72px no-repeat' }, C = [['16%', '22%'], ['88%', '30%'], ['20%', '80%'], ['86%', '74%']];
  const vines = L < 2 ? [] : mix(Object.keys(V)).slice(0, L === 2 ? 2 : 4).map(k => V[k]), sides = mix(Object.keys(M)).slice(0, L + 1), moss = Array.from({ length: [0, 3, 5, 8][L] }, (_, i) => M[sides[i < sides.length ? i : Math.floor(R() * sides.length)]](Math.round(4 + R() * 92), 1 + Math.floor(R() * Math.min(3, L + 1)))), /* tufts here and there, never a whole edge: more and larger at each stage */ cracks = mix(C).slice(0, L).map(([x, y]) => `var(--crack) ${x} ${y}/80px 60px no-repeat`);
  return ` style="--ov:${[...vines, ...moss, ...cracks, `var(--grime${L}) 0 0/64px 64px`].join(',')}"`; };
const bounty = t => { const s = split(t.title, '📝'), r = remAt(t), a = age(t); return `<div class="q ${doneAt(t) ? 'on' : ''} ${t.notes ? 'has' : ''} ${a}"${ruin(t, a)} data-id="${esc(t.id)}"><button data-t="${esc(t.id)}" aria-pressed="${!!doneAt(t)}"><small>${r ? '&nbsp;' : when(t) || '&nbsp;'}</small><span class="e">${esc(s.e)}</span><span class="nm">${esc(s.n)}</span></button>${r ? `<button class="rm" data-r="${esc(t.id)}" aria-label="תזכורת ${remTxt(r)}, לשינוי">${BELL}<bdi>${remTxt(r, !!t.notes)}</bdi></button>` : ''}${t.notes ? `<button class="nt" data-n="${esc(t.id)}" aria-label="ההערות של ${esc(s.n)}"><i></i></button>` : ''}</div>`; };
const CAL = 'https://calendar.google.com/', going = e => `href="${esc(e.htmlLink || CAL)}" target="_blank" rel="noopener" data-out`;
const newEvent = () => { const a = new Date(), z = d => ymd(d).replace(/-/g, '') + 'T' + hm(d).replace(':', '') + '00'; if (a.getHours() < 23) a.setHours(a.getHours() + 1, 0, 0, 0); else a.setMinutes(0, 0, 0); return `${CAL}calendar/render?action=TEMPLATE&dates=${z(a)}/${z(new Date(+a + 36e5))}`; };
const SV = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="${d}"/></svg>`;
const I_PIN = SV('M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 6.5v5'), I_CAM = SV('M3 7h12v10H3zM15 11l6-4v10l-6-4'), I_PPL = SV('M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14c2 .6 3.3 2.6 3.5 6');
const plainText = h => { const d = document.createElement('div'); d.innerHTML = String(h).replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n'); return d.textContent.replace(/\n{2,}/g, '\n').trim(); };
const CALL = /https?:\/\/[^\s<>"]*(meet\.google|zoom\.us|teams\.microsoft|teams\.live|webex|whereby)[^\s<>"]*/i;
/* getting there: by bus in egg, by car in Waze, on foot in Google Maps. egg takes no destination from outside, so the address goes to the clipboard first */
const ways = place => { const q = encodeURIComponent(place), bus = `https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=transit`, out = 'target="_blank" rel="noopener" data-out';
  return `<a ${out} data-bus="${esc(place)}" href="${esc(/Android/i.test(navigator.userAgent) ? `intent://#Intent;package=com.egged.egg;S.browser_fallback_url=${encodeURIComponent(bus)};end` : bus)}" aria-label="באוטובוס, ב־egg"><i>🚌</i></a><a ${out} href="https://waze.com/ul?q=${q}&navigate=yes" aria-label="ברכב, בוויז"><i>🚗</i></a><a ${out} href="https://www.google.com/maps/dir/?api=1&destination=${q}&travelmode=walking" aria-label="ברגל, במפות גוגל"><i>🚶🏼</i></a>`; };
const ride = (but = null) => document.querySelectorAll('#pane .whr').forEach(w => { const b = w.querySelector('.go'), on = b === but && w.querySelector('.tip').hidden; w.querySelector('.tip').hidden = !on; b.setAttribute('aria-expanded', on); });
document.addEventListener('click', e => { if (e.target.closest('[data-orb]')) { sparkle($('#orb')); haptic(12); return; } }); // the crystal ball: a shower of glints and a chime
document.addEventListener('click', e => { const a = e.target.closest('[data-bus]'); if (a) { navigator.clipboard?.writeText(a.dataset.bus).then(() => plain('הכתובת הועתקה. ב־egg מדביקים אותה ביעד'), () => {}); } if (!e.target.closest('.whr')) ride(); });
function evMore(e) { // what else the event carries, laid out under it
  const url = /^https?:/i.test(e.location) ? e.location : '', call = e.meet || (CALL.exec(e.location) || CALL.exec(e.description || ''))?.[0] || url, place = url ? '' : e.location, note = plainText(e.description || '').replace(CALL, '').trim(), who = (e.guests || []).filter(g => !g.self);
  const l = [];
  if (place) l.push(`<div class="whr"><button type="button" class="go" data-go aria-expanded="false">${I_PIN}<span>${esc(place)}</span></button><div class="tip" hidden>${ways(place)}</div></div>`);
  if (call) l.push(`<a href="${esc(call)}" target="_blank" rel="noopener" data-out class="call">${I_CAM}<span>${/zoom/i.test(call) ? 'הצטרפות לזום' : /teams/i.test(call) ? 'הצטרפות ל־Teams' : 'הצטרפות לשיחה'}</span></a>`);
  if (who.length) l.push(`<p>${I_PPL}<span>${esc(who.slice(0, 3).map(g => g.name.split(/[\s@]/)[0]).join(', '))}${who.length > 3 ? ` ועוד ${who.length - 3}` : ''}</span></p>`);
  if (note) l.push(`<p class="nn">${NOTE}<span>${esc(note)}</span></p>`);
  return l.length ? `<div class="evx">${l.join('')}</div>` : '';
}
function evCard(e) { const s = split(e.title, '📅'), id = evId(e), over = e.end <= new Date(), got = has(id), off = over && ever(id) && !got; return `<div class="ev ${got ? 'on' : ''} ${off ? 'off' : ''}" data-id="${esc(id)}"><a ${going(e)}><span class="emo">${esc(s.e)}</span><span><b>${esc(s.n)}</b><small class="tm">${e.allDay ? 'כל היום' : `<bdi>${hm(e.start)}–${hm(e.end)}</bdi>`}</small></span></a>${paying(e) ? `<span class="r">${off ? '' : `+${eventCoins(eco(), e)}`}${over && ever(id) ? `<button data-e="${esc(id)}">${got ? 'לא הייתי' : 'הייתי'}</button>` : (eventLevel(eco(), e) === 'base' ? '' : `<small>${LEVELS[eventLevel(eco(), e)]}</small>`)}</span>` : ''}${evMore(e)}</div>`; }
let roadL = [];
function road(rd, t) { // the day as a map: a flag at the start, a stone for each event, a star at night; a small coin walks it with the clock
  const c = rd.querySelector('.rdc'), cs = [...rd.querySelectorAll(':scope>.ev')], H = Math.round(rd.clientHeight / 2); if (!H || cs.length !== roadL.length) return; if (c.width !== 12 || c.height !== H) { c.width = 12; c.height = H; }
  const g = c.getContext('2d'), P = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }, at = Date.now(), d7 = new Date(day).setHours(7, 0, 0, 0), first = Math.min(d7, ...roadL.map(e => (e.allDay ? d7 : +e.start))), last = Math.max(new Date(day).setHours(23, 0, 0, 0), ...roadL.map(e => (e.allDay ? 0 : +e.end)));
  const pts = [{ y: 6, a: first, b: first, k: 's' }, ...cs.map((el, i) => { const e = roadL[i]; return { y: Math.round((el.offsetTop + 42) / 2), a: e.allDay ? first : +e.start, b: e.allDay ? first : +e.end, on: el.classList.contains('on'), off: el.classList.contains('off') }; }), { y: H - 6, a: last, b: last, k: 'e' }];
  let wy = at < first ? pts[0].y : pts.at(-1).y; for (let i = 0; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; if (at >= p.a && at <= p.b) { wy = p.y; break; } if (at > p.b && at < q.a) { wy = p.y + (q.y - p.y) * (at - p.b) / Math.max(1, q.a - p.b); break; } }
  const xo = y => 6 + Math.round(Math.sin(y * .19) * 1.4); g.clearRect(0, 0, 12, H); for (let y = pts[0].y + 2; y < H - 8; y += 4) P(y <= wy ? '#ffc93a' : '#5b3fc4', xo(y) - 1, y, 2, 2);
  pts.forEach(p => { const x = xo(p.y), y = p.y; if (p.k === 's') { P('#c4d3e8', x - 1, y - 4, 1, 8); P('#ff7ad9', x, y - 4, 4, 3); return; } if (p.k === 'e') { const c2 = wy >= y ? '#ffd84d' : '#6a59b5'; P(c2, x - 2, y, 5, 1); P(c2, x, y - 2, 1, 5); P(c2, x - 1, y - 1, 3, 3); return; }
    const ring = (r, c2) => { for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) { const d = Math.hypot(u, v); if (d <= r + .2) P(d > r - 1 ? c2 : '#1c0f3d', x + u, y + v); } }; if (p.on) { ring(4, '#7a3b1c'); P('#ffc93a', x - 3, y - 2, 7, 5); P('#ffc93a', x - 2, y - 3, 5, 7); P('#fffbe0', x - 1, y - 2); } else if (p.off) ring(4, '#6a5fa0'); else if (at >= p.a && at <= p.b) { ring(4, '#ff7ad9'); if (!still && Math.floor(t * 3) % 2) P('#ff7ad9', x - 1, y - 1, 3, 3); } else ring(4, '#ff7ad9'); });
  const f = still ? 0 : Math.floor(t * 6) % 2, x = xo(wy), y = Math.round(wy) - 4 - f; for (let v = -4; v <= 3; v++) for (let u = -4; u <= 3; u++) { const d = Math.hypot(u + .5, v + .5); if (d <= 4) P(d > 3 ? '#7a3b1c' : u + v < -3 ? '#fffbe0' : u + v > 2 ? '#f28b38' : '#ffc93a', x + u, y + v); } P('#1c0f3d', x - 2, y - 1, 1, 2); P('#1c0f3d', x + 1, y - 1, 1, 2); P('#7a3b1c', x - 3 + f * 2, y + 4, 2, 1); P('#7a3b1c', x + 1 - f * 2, y + 4, 2, 1); // a coin with eyes, walking
}
function journey() {
  const l = evs(), seen = new Set(l.map(evId)), soon = [1, 2, 3].map(i => { const d = addDays(day, i); return [d, evs(d).filter(e => !seen.has(evId(e)) && seen.add(evId(e)))]; }).filter(x => x[1].length); // a long event is told once
  roadL = l; return `${l.length ? `<div class="road"><canvas class="rdc" aria-hidden="true"></canvas>${l.map(evCard).join('')}</div>` : `<p class="none">${state.loading ? 'היומן בדרך…' : 'אין אירועים היום. יום פנוי להרפתקאות צד.'}</p>`}<a class="ev plus" href="${newEvent()}" target="_blank" rel="noopener" data-out aria-label="אירוע חדש ביומן, היום">+</a>
<section class="omen"><header><button class="orbb" data-orb aria-label="לנער את כדור הבדולח"><canvas id="orb" width="34" height="36" aria-hidden="true"></canvas></button><div><h2>נבואות</h2><p>מה הכדור רואה בשלושת הימים הבאים</p></div></header>${soon.map(([d, x]) => `<h3>${relDayLabel(d, day)}</h3>${x.map(e => { const s = split(e.title, '📅'); return `<a ${going(e)}><span>${esc(s.e)}</span><b>${esc(s.n)}</b><bdi${e.allDay ? ' class="al"' : ''}>${e.allDay ? 'כל היום' : hm(new Date(Math.max(e.start, d)))}</bdi></a>`; }).join('')}`).join('') || `<p class="mist">${state.loading ? 'הערפל מתפזר…' : 'הכדור שקט. שום דבר לא מסתמן בדרך.'}</p>`}</section>`;
}
function panes() {
  if (tab === 0) return journey(); const plus = 'style="place-items:center;justify-content:center;align-items:center"';
  if (tab === 1) {
    const l = rituals(), cells = l.map(h => tile(h, power(h, seenDay()))).join('');
    return `<div class="tools"><button data-add="h" aria-label="טקס חדש">+</button><button data-edit aria-label="${editing ? 'שמירת הסידור' : 'עריכת טקסים'}" aria-pressed="${editing}">${editing ? `${OK}<small>שמור</small>` : PEN}</button>${editing || ago ? '' : `<button data-plan aria-label="${todayPlan()?.n ? `תוכנית היום: ${todayPlan().n} טקסים, לשינוי` : 'תוכנית היום'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M6 21V4h12l-3 4.5 3 4.5H6"/></svg></button>`}${editing ? '' : `<button class="ago${ago ? ' past' : ''}" data-ago="${(ago + 1) % 3}" aria-label="מסמנים ל${ago ? PAST[ago] : 'היום'}. מעבר ל${PAST[(ago + 1) % 3] || 'היום'}"><small>${ago ? 'מסמנים ל' + PAST[ago] : 'היום'}</small><i>${PAGE}<b>${seenDay().getDate()}</b></i></button>`}</div><div class="grid rg ${editing ? 'ed' : ''}">${cells}</div>${l.length ? '' : '<p class="none">עוד אין טקסים. הראשון מתחיל בפלוס.</p>'}`;
  }
  const { all: a } = bounties(); return `<div class="grid t3">${a.map(bounty).join('')}<button class="q add" data-add="t" aria-label="משימה חדשה" ${plus}>+</button></div>${!hasTaskList() && !state.loading ? `<p class="none">כאן מופיעות רק משימות מהרשימה <bdi>${TASK_LIST}</bdi> ב־Google Tasks. היא תיווצר עם המשימה הראשונה.</p>` : ''}`;
}
const tallies = [], STAR = '<svg class="star" viewBox="0 0 7 7" aria-hidden="true"><path d="M3 0h1v2H3zM0 2h7v1H0zM1 3h5v1H1zM2 4h3v1H2zM1 5h2v1H1zM4 5h2v1H4zM1 6h1v1H1zM5 6h1v1H5z"/></svg>'; // a cleared tab: a pixel star, 2 px a pixel like the rest
$('#tabs').insertAdjacentHTML('beforeend', NAMES.map((n, i) => `<button role="tab" id="tab${i}" aria-controls="pane" data-i="${i}">${n}<small></small></button>`).join(''));
function render() {
  const e = evs().filter(paying), h = rituals(), b = bounties().now, cnt = [[e.filter(x => x.end <= new Date()).length, e.length], (p => p?.n ? [doneN(), p.n] : [doneN()])(todayPlan()), [b.filter(doneAt).length, b.length]], w = state.mode === 'away' ? 0 : waiting().length;
  document.querySelectorAll('#tabs button').forEach((x, i) => { const s = cnt[i].join('/'), clr = cnt[i][1] > 0 && cnt[i][0] >= cnt[i][1], ov = clr && cnt[i][0] > cnt[i][1], was = tallies[i]?.ok && tallies[i], bdg = i === 0 ? (w && tab ? w : 0) : i !== tab ? wq()[i === 1 ? 'r' : 'b'].length : 0; tallies[i] = { s, clr, ok: !state.loading }; /* what arrives with the first sync is not news */ if (x.dataset.k !== `${s}|${clr}|${bdg}`) { x.dataset.k = `${s}|${clr}|${bdg}`; x.innerHTML = `${NAMES[i]}<small class="${was && was.s !== s ? 'up' : ''} ${clr ? 'clr' : ''} ${clr && was && !was.clr ? 'new' : ''} ${ov ? 'ov' : ''} ${ov && was && was.s !== s ? 'bonus' : ''}">${clr ? STAR : ''}${s}</small>${bdg ? `<em aria-label="${i ? (bdg === 1 ? 'סימון אחד מהווידג׳ט מחכה' : `${bdg} סימונים מהווידג׳ט מחכים`) : w === 1 ? 'אירוע אחד מחכה לאיסוף' : `${w} אירועים מחכים לאיסוף`}">${bdg}</em>` : ''}`; } /* an unchanged tab keeps its element, so a tick or a star already playing is not cut short */ x.setAttribute('aria-selected', i === tab); x.tabIndex = i === tab ? 0 : -1; }); $('#pane').setAttribute('aria-labelledby', 'tab' + tab);
  wear(); tempt(); const html = panes(); if (html !== pane && !W.hid && !drag) { pane = html; const f = document.activeElement?.closest?.('#pane [data-h],#pane [data-t]')?.parentElement.dataset.id; $('#pane').innerHTML = html; fit(); if (popped) { document.querySelector(`#pane [data-id="${CSS.escape(popped)}"]`)?.classList.add('pop'); popped = null; } if (f) document.querySelector(`#pane [data-id="${CSS.escape(f)}"] button`)?.focus({ preventScroll: true }); }
  $('#dn').textContent = dayName(day); $('#dd').textContent = longDate(day); next(); light(); alarm();
  const p = dig?.n ? Math.round(dig.r / dig.n * 100) : 0; $('#digb i').style.width = p + '%'; $('#digb').setAttribute('aria-valuenow', p); $('#digl').hidden = !dig?.n; $('#digl').classList.toggle('done', p === 100); $('#diga>span').textContent = p === 100 ? '✓' : '¶'; $('#digl>bdi').textContent = dig?.n ? `${dig.r}/${dig.n}` : ''; if (!demo()) $('#diga').href = DIGEST_URL;
  const n = $('#note'); n.hidden = state.mode === 'live' && !state.error; if (!n.hidden) n.innerHTML = state.mode === 'live' ? `<span>${online() ? 'גוגל לא ענה' : 'אין אינטרנט'}. מוצג מה שנשמר במכשיר.</span><button data-retry>לנסות שוב</button>` : `<span>${demo() ? 'אלה נתונים לדוגמה.' : online() ? 'החיבור לגוגל פג.' : 'אין אינטרנט. מוצג מה שנשמר במכשיר.'}</span>${online() ? '<button data-login>חיבור לגוגל</button>' : ''}`;
  const tr = trips.stays(myEvents()).find(e => !trips.asked(e)), el = $('#trip'); el.hidden = !tr || state.mode !== 'live';
  const th = el.hidden ? '' : `<span>✈️</span><div><b>${esc(trips.city(tr))}</b><small>${trips.nights(tr) === 1 ? 'לילה אחד' : `${trips.nights(tr)} לילות`} מחוץ לבית. להכין רקע?</small></div><button data-y>כן</button><button data-n>לא</button>`; if (el.innerHTML === '' || el.dataset.h !== th) { el.dataset.h = th; el.innerHTML = th; }
  land(); ask();
}
let asking = false, planted = new Map(); // the flags just chosen, in grid order: they drop onto their tiles once the sheet has sunk
function ask() { // the first visit of the day to Rituals asks for the plan
  const can2 = () => tab === 1 && !ago && !editing && !booting && !dlg.open && !$('#splash') && !staging() && !W.hid && state.mode !== 'away' && (demo() || H.known) && rituals().length && !todayPlan();
  if (asking || !can2()) return; asking = true; setTimeout(() => { asking = false; if (can2()) planner(); }, 700);
}
function planner() {
  const p = todayPlan(), pick = new Map((p?.ids || []).map(id => [id, p.x?.[id] || 1])), first = !p?.n, all = () => [...pick.values()].reduce((a, b) => a + b, 0);
  const item = h => { const k = pick.get(h.id) || 0; return `<div class="pi" data-w="${esc(h.id)}"><button type="button" data-p="${esc(h.id)}" aria-pressed="${!!k}"><span>${esc(h.emoji)}</span><b>${esc(h.name)}</b></button>${k ? `<span class="st"><button type="button" data-pm="${esc(h.id)}" aria-label="${k > 1 ? 'פעם אחת פחות' : 'בלי ' + esc(h.name)}">−</button><bdi aria-label="${k} פעמים">×${k}</bdi><button type="button" data-pp="${esc(h.id)}" aria-label="עוד פעם היום" ${k > 8 ? 'disabled' : ''}>+</button></span>` : ''}</div>`; }; // a ritual done more than once a day: + and − under it
  const $$ = sheet(`<div class="hd"><h2>אילו טקסים היום?</h2>${X}</div><p class="plh">${first ? 'מה שבוחרים עכשיו הוא היעד של היום. כל טקס מעבר אליו מביא בונוס. טקס שעושים כמה פעמים ביום? ה־+ שמתחתיו מוסיף עוד פעם.' : `הבונוס נמדד מול התוכנית הראשונה: <bdi>${p.n}</bdi> טקסים.`}</p><div class="pln">${rituals().map(item).join('')}</div><button class="big" data-go></button>${first ? '<button class="more" data-skip>היום בלי תוכנית</button>' : ''}`, 'תוכנית היום');
  const go = $$('[data-go]'), sync2 = () => { go.disabled = !pick.size; go.textContent = pick.size ? (first ? `יוצאים לדרך עם ${all()}` : 'שמירת התוכנית') : 'בוחרים לפחות טקס אחד'; }; sync2();
  dlg.querySelector('div').onclick = e => { const b = e.target.closest('[data-p],[data-pm],[data-pp]'); if (b) { const d = b.dataset, id = d.p || d.pm || d.pp, k = pick.get(id) || 0, v = d.p ? (k ? 0 : 1) : d.pp ? Math.min(9, k + 1) : k - 1; v ? pick.set(id, v) : pick.delete(id); const w = b.closest('.pi'); w.outerHTML = item(rituals().find(h => h.id === id)); play('tab'); haptic(8); dlg.querySelector(`.pi[data-w="${CSS.escape(id)}"] [data-${d.p ? 'p' : v ? (d.pp ? 'pp' : 'pm') : 'p'}]`)?.focus(); return sync2(); }
    if (e.target.closest('[data-go]') && pick.size) { const had = new Set(p?.ids || []); planted = new Map(rituals().filter(h => pick.has(h.id) && !had.has(h.id)).map((h, i) => [h.id, Math.min(i, 8)])); setTimeout(() => { planted = new Map(); }, 2400); setPref('plan', { d: key(), ids: [...pick.keys()], x: Object.fromEntries(pick), n: first ? all() : p.n }); play('done'); dlg.close(); return emit(); }
    if (e.target.closest('[data-skip]')) { setPref('plan', { d: key(), ids: [], n: 0 }); dlg.close(); emit(); } };
  dlg.addEventListener('close', () => { if (!todayPlan()) setPref('plan', { d: key(), ids: [], n: 0 }); }, { once: true }); // closing it is a choice too: no plan today, and no asking again
}
const vista = e => trips.page({ sheet, X, look: () => LOOK, done: () => { dlg.close(); emit(); }, draw: f => { live = t => f(t, sky); } }, e);
$('#trip').onclick = ev => { const e = trips.stays(myEvents()).find(x => !trips.asked(x)); if (!e) return; if (ev.target.closest('[data-y]')) vista(e); else if (ev.target.closest('[data-n]')) { trips.refuse(e); play('tab'); } };
let hot = null, hotEnd = 0, hotHtml = ''; // a ritual whose time has passed: a short event above the day, like the ones games run
function alarm() {
  const l = urgent(), el = $('#urg'); if (peek && Date.now() > peek.till) { if (hot === peek.id) hot = null; peek = null; } const ex = !l.length && peek && habitById(peek.id); if (ex) l.push({ h: ex, c: { left: -4 } }); const u = l[0]; let html = '', done = false;
  if (hot && u?.h.id !== hot) { const h = habitById(hot); if (h && (valueOn(h, day) || power(h)?.left >= 0)) { if (!hotEnd) { hotEnd = Date.now() + 2600; setTimeout(emit, 2650); } done = Date.now() < hotEnd; if (done) html = `<span class="e">${esc(h.emoji)}</span><span class="m"><b>הקווסט הדחוף הושלם!</b><span>${esc(h.name)}</span></span><bdi>✓</bdi>`; } }
  if (!done) { hotEnd = 0; hot = u?.h.id || null; if (u) html = `<span class="e">${esc(u.h.emoji)}</span><span class="m"><b>קווסט דחוף</b><span>${esc(u.h.name)} · מחכה ${long(-u.c.left)}${l.length > 1 ? ` · ועוד ${l.length - 1}` : ''}${ex ? ' · לדוגמה' : ''}</span></span><bdi>+${habitCoins(eco(), tier(lastMark(H.log, u.h.id, day), day), 1, lvlH(u.h))}</bdi>`; }
  if (html !== hotHtml) { hotHtml = html; el.hidden = !html; el.classList.toggle('won', done); $('#urg div').innerHTML = html; $('#hero').classList.toggle('hot', !!html); }
}
function sample() { const l = rituals(), h = l.find(x => power(x)) || l[0]; if (!h) return plain('צריך טקס אחד לפחות כדי להציג דוגמה'); peek = { id: h.id, till: Date.now() + 6e4 }; setTimeout(emit, 60100); scrollTo(0, 0); emit(); }
function callOut(id) { editing = false; ago = 0; called = id; render(); document.querySelector(`#pane [data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' }); setTimeout(() => { if (called === id) { called = null; emit(); } }, 4500); }
$('#urg').onclick = () => { const id = hot; if (!id || W.hid) return; if (tab === 1) callOut(id); else go(1, () => callOut(id)); };
function next() {
  const ev = nextUp(), el = $('#next'), t = bounties().now.find(x => !doneAt(x)); let s = { e: '🌴', n: 'אין קווסטים קרובים' }, sub = 'זמן טוב לנוח', href = '';
  if (ev && daysBetween(day, ev.start) < 2) { s = split(ev.title, '📅'); const on = ev.start <= new Date(); sub = [on ? `עכשיו, עד ${hm(ev.end)}` : countdown(ev.start - new Date()), ].filter(Boolean).join(''); href = ev.htmlLink; } else if (t) { s = split(t.title, '📝'); sub = 'מחכה ב־Bounties'; }
  el.innerHTML = `<span>${esc(s.e)}</span><b>${esc(s.n)}</b><small>${esc(sub)}</small>`; if (href) el.href = href; else el.removeAttribute('href');
}
const LOOK = { dither: 'blue', palette: 'arcade', px: 2, colors: 6, strength: 1, contrast: 1.2, calm: .25, place: 'givatayim' };
const myEvents = () => state.events.filter(e => went(e) && !offCals().includes(e.calId));
const veil = l => { if (l.sky === 'snow') l.weather = 'snow'; else if (l.sky === 'rainbow') { l.time = 'noon'; l.weather = 'sun'; } else if (l.sky) { l.time = 'night'; l.weather = 'sun'; } return l; }; // a special sky wins over the real one
let bar = true; // the phone's status bar takes the colour of the top of the sky
function topBar() { bar = false; const d = $('#sky').getContext('2d').getImageData(0, 0, 24, 1).data, n = {}; for (let i = 0; i < d.length; i += 4) { const c = `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`; n[c] = (n[c] || 0) + 1; } skyTop = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; $('#hero').style.setProperty('--bar', skyTop); paintBar(); }
let nextTone = null, skyTop = '#3cc4dc'; const paintBar = () => { $('meta[name=theme-color]').content = skyTop; }; // the phone's bar (when it shows) wears the top of the sky
function light() { bar = true; // the sky follows the real sun and weather
  const m = s => { const [a, b] = s.split(':'); return a * 60 + +b; }, d = new Date(), t = d.getHours() * 60 + d.getMinutes(), up = m(wx?.today?.sunrise || '06:20'), dn = m(wx?.today?.sunset || '17:30'), c = wx?.code ?? 0;
  LOOK.time = t < up - 25 || t > dn + 25 ? 'night' : t < 11 * 60 ? 'morning' : t < dn - 100 ? 'noon' : 'evening'; LOOK.weather = c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 3 ? 'cloud' : wx?.now >= 33 ? 'heat' : 'sun'; veil(LOOK); const gone = trips.dress(LOOK, myEvents(), wx); $('#sky').setAttribute('aria-label', `קו רקיע מאויר של ${gone || 'גבעתיים'}`);
  const ink = !!QL.TIMES[LOOK.time].ink, rr = QL.colorsOf(LOOK).ramp, pc = ink ? rr[0] : rr.at(-1); $('#hero').classList.toggle('lt', ink); $('#hero').style.setProperty('--plate', `rgb(${pc.map(Math.round)})`); { const lum = c => c.reduce((a, v, i) => { v /= 255; return a + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); }, 0), nx = ink ? rr.filter(c => 1.05 / (lum(c) + .05) >= 7).at(-1) : null, k = nx ? nx.map(Math.round).join() : ''; if (k !== nextTone) { nextTone = k; document.documentElement.style.setProperty('--dz-next', k ? dots(`rgb(${k})`, .8) : 'var(--dz-ink)'); } } /* the next-up row stands out of a dark sky in the palest tone white still reads on */ // the pile's backing: the sky's own deepest or palest tone, against the text colour
  $('#wx').innerHTML = wx ? `${wmo(wx.code, wx.isDay).icon} <bdi>${wx.now}°</bdi>` : ''; $('#wx').setAttribute('aria-label', wx ? `${wx.now} מעלות, ${wmo(wx.code).label}. פרטים` : 'מזג האוויר');
}
/* tooltips: the same grain as the sky, falling into place */
const tips = new Map(); function tip(el, show) { clearTimeout(tips.get(el)); el.classList.remove('in', 'out'); if (show) { el.hidden = false; el.style.setProperty('--h', el.offsetHeight + 'px'); el.classList.add('in'); play('tab'); return; } if (el.hidden) return; el.classList.add('out'); tips.set(el, setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, still ? 0 : 310)); }
const hush = () => { if (isUp($('#wxt'))) wxTip(false); if (isUp($('#ntip'))) tip($('#ntip'), false); }, isUp = el => !el.hidden && !el.classList.contains('out'), wxTip = show => { tip($('#wxt'), show); $('#wx').setAttribute('aria-expanded', show); };
$('#wx').onclick = () => { if (isUp($('#wxt')) || !wx) return wxTip(false); const el = $('#wxt'), o = outfit(wx.today), al = (o?.tips || []).filter(t => t[2] === 'alert' || t[2] === 'warn').slice(0, 3); el.href = weatherLink(); el.target = el.href.startsWith('intent:') ? '_self' : '_blank'; el.innerHTML = `<b>${esc(wx.city || 'מזג האוויר')}</b> · <bdi>${wx.min}°–${wx.max}°</bdi> · ${wmo(wx.code).label}${al.map(t => `<p>${t[0]} ${esc(t[1])}</p>`).join('')}${o ? `<p>👕 ${esc(o.wear)}${o.shoes ? '. ' + esc(o.shoes) : ''}</p>` : ''}`; wxTip(true); };
let noteOf = null; function notes(t, b) { const el = $('#ntip'); if (noteOf === t.id && isUp(el)) return tip(el, false); noteOf = t.id; el.textContent = t.notes; el.hidden = false; const r = b.getBoundingClientRect(), h = el.offsetHeight, up = r.top - h - 8; el.style.top = `${Math.max(8, r.bottom + h + 8 < innerHeight ? r.bottom + 4 : up)}px`; tip(el, true); }
addEventListener('pointerdown', e => { if (isUp($('#wxt')) && !e.target.closest('#wx,#wxt')) wxTip(false); if (isUp($('#ntip')) && !e.target.closest('.nt,#ntip')) tip($('#ntip'), false); }); addEventListener('scroll', () => isUp($('#ntip')) && tip($('#ntip'), false), { passive: true }); addEventListener('keydown', e => { if (e.key === 'Escape') hush(); });

/* ---------- taps ---------- */
const go = (i, then) => { if (i === tab || W.hid) return; const d = i > tab ? 1 : -1; hush(); tabFrom(); tab = i; editing = false; ago = 0; document.querySelectorAll('#tabs button').forEach((b, j) => b.setAttribute('aria-selected', j === i)); wipe(d, () => { W.hid = 0; render(); if (i === 0) collect(); else wPlay(); then?.(); }); };
$('#tabs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
$('#tabs').onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && NAMES[tab + d]) { go(tab + d); document.querySelectorAll('#tabs button')[tab].focus(); } };
let held = 0, hold; const task = id => allTaskRoots().find(t => t.id === id);
$('#pane').addEventListener('pointerdown', e => { held = 0; clearTimeout(hold); const b = e.target.closest('[data-t]'); if (b) { const x = e.clientX, y = e.clientY, off = () => { clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }, mv = m => Math.hypot(m.clientX - x, m.clientY - y) > 10 && off(); addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); hold = setTimeout(() => { held = 1; haptic(20); const t = task(b.dataset.t); if (t) { deaf(); editor('t', t); } }, 480); } });
/* the editor opens under a finger that is still down: until it lifts, and a moment after, taps in it do nothing, or the lift lands on מחיקה */
function deaf() { const stop = e => { e.stopPropagation(); e.preventDefault(); }, on = ['click', 'pointerup', 'touchend'], end = () => setTimeout(() => on.forEach(t => removeEventListener(t, stop, true)), 400); on.forEach(t => addEventListener(t, stop, true)); addEventListener('pointerup', end, { once: true, capture: true }); addEventListener('pointercancel', end, { once: true, capture: true }); setTimeout(end, 4000); }
$('#pane').addEventListener('contextmenu', e => { if (e.target.closest('[data-h]')) return e.preventDefault(); const b = e.target.closest('[data-t]'); if (!b) return; e.preventDefault(); if (!$('#sheet').open) { clearTimeout(hold); editor('t', task(b.dataset.t)); } });
/* every ritual tile is one size: a name or a time that does not fit gets smaller, half a pixel at a time */
function fit() { for (const el of $('#pane').querySelectorAll('.rg .nm,.rg .lf')) { el.style.fontSize = ''; let s = parseFloat(getComputedStyle(el).fontSize); const min = el.classList.contains('lf') ? 10 : 11; while (s > min && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)) el.style.fontSize = (s -= .5) + 'px'; } }
document.fonts?.ready.then(fit);
/* rituals: a long press starts editing; while editing, a short hold picks one up */
const spring = (el, k) => still || el.animate(k, { duration: 320, easing: 'steps(8)' });
function lift(el, e) {
  const r = el.getBoundingClientRect(), g = drag = { el, gx: e.clientX - r.left, gy: e.clientY - r.top, x: e.clientX, y: e.clientY, vx: 0, vy: 0, moved: false }; held = 1; haptic(15); play('tab'); el.classList.add('drag');
  const step = () => { if (drag !== g) return; if (!el.isConnected) { drag = null; return; } const edge = g.y < 90 ? -1 : g.y > innerHeight - 70 ? 1 : 0; if (edge) { scrollBy(0, edge * 7); over(); } g.vx *= .8; g.vy *= .8; const a = still ? 0 : Math.min(.2, Math.abs(g.vx) / 90), b = still ? 0 : Math.min(.2, Math.abs(g.vy) / 90); el.style.translate = `${g.x + scrollX - el.offsetLeft - g.gx}px ${g.y + scrollY - el.offsetTop - g.gy}px`; el.style.scale = `${1.1 + a - b} ${1.1 + b - a}`; requestAnimationFrame(step); }; step();
}
// into edit mode without redrawing the grid: the tile under the finger must stay the same element, or the phone stops sending its moves and scrolls instead
function edit(el) { const g = el.parentElement, h = document.createElement('div'); g.classList.add('ed'); g.querySelectorAll('.pm').forEach(p => p.remove()); h.innerHTML = panes(); const t = h.querySelector('.tools'); if (t) $('#pane .tools')?.replaceWith(t); }
function over() { const g = drag, o = document.elementFromPoint(g.x, g.y)?.closest('.ed .q'); if (!o || o === g.el || o.getAnimations().some(a => a.id === 'slide')) return; swap(g.el, o); g.moved = true; }
function swap(el, o) { // el takes o's place, and the ones between slide over
  const all = [...el.parentElement.children], was = new Map(all.map(q => [q, [q.offsetLeft, q.offsetTop]])); if (all.indexOf(o) > all.indexOf(el)) o.after(el); else o.before(el); haptic(6);
  if (!still) for (const [q, [x, y]] of was) { const dx = x - q.offsetLeft, dy = y - q.offsetTop; if (q !== el && (dx || dy)) q.animate([{ translate: `${dx}px ${dy}px`, scale: '1.06 .94' }, { translate: '0 0', scale: '1 1' }], { id: 'slide', duration: 170, easing: 'steps(6)' }); }
}
const placed = el => { reorder([...el.parentElement.children].map(q => q.dataset.id)); pane = panes(); }; // what's on screen already is the new order
function dropIt() { const g = drag; if (!g) return; const el = g.el, at = el.style.translate; el.classList.remove('drag'); el.style.translate = el.style.scale = ''; drag = null; if (!el.isConnected) return; if (g.moved) placed(el); play('land'); spring(el, [{ translate: at, scale: '1.1 1.1' }, { translate: '0 0', scale: '1.18 .8', offset: .4 }, { scale: '.92 1.1', offset: .7 }, { scale: '1 1' }]); render(); }
$('#pane').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-h]'), el = b?.closest('.q'); if (!b || drag || !e.isPrimary || b.dataset.s || e.button) return; const x = e.clientX, y = e.clientY; let wait = 0;
  const off = () => { clearTimeout(wait); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); dropIt(); };
  const mv = m => { if (!drag) { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) off(); return; } drag.vx += m.clientX - drag.x; drag.vy += m.clientY - drag.y; drag.x = m.clientX; drag.y = m.clientY; over(); };
  addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off);
  wait = setTimeout(() => { if (!el.isConnected) return off(); if (editing) { if (state.mode === 'away') { off(); return plain('צריך להתחבר שוב לגוגל כדי לסדר'); } lift(el, e); } else { held = 1; haptic(20); editing = true; ago = 0; if (state.mode === 'away') { off(); return render(); } edit(el); lift(el, e); } }, editing ? 220 : 480); // the long press both starts editing and picks the ritual up
});
$('#pane').addEventListener('touchmove', e => { if (drag && e.cancelable) e.preventDefault(); }, { passive: false });
$('#pane').addEventListener('keydown', e => { const n = editing && { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 4, ArrowUp: -4 }[e.key], el = n && e.target.closest('.ed .q'); if (!el) return; e.preventDefault(); const all = [...el.parentElement.children], o = all[cap(all.indexOf(el) + n, 0, all.length - 1)]; if (o !== el) { swap(el, o); placed(el); el.querySelector('button').focus(); } });
let went2 = false; document.addEventListener('click', e => { if (e.target.closest('[data-out],#next')) went2 = true; }); // back from the calendar: look again
$('#pane').onclick = e => {
  if (held) { held = 0; return; } const b = e.target.closest('button'); if (!b || W.hid) return; const d = b.dataset, box = b.closest('[data-id]'); if ('go' in d) { haptic(8); return ride(b); }
  if (d.h) { const h = habitById(d.h); if (editing) editor('h', h); else markHabit(h, box); } else if (d.hm) unmarkHabit(habitById(d.hm)); else if (d.t) markTask(task(d.t), box);
  else if (d.e) { const ev = evs().find(x => evId(x) === d.e); if (ev) can().then(ok => ok && skipEvent(ev)); } else if (d.r) retime(task(d.r)); else if (d.n) notes(task(d.n), b); else if (d.add) { can().then(ok => ok && editor(d.add)); }
  else if ('edit' in d) { editing = !editing; ago = 0; render(); } else if ('plan' in d) { play('tab'); planner(); } else if (d.ago) { ago = +d.ago; play('tab'); render(); } else if ('mt' in d) { moreT = !moreT; render(); }
};
const clock = (d, t) => { const [h, m] = t.split(':'), x = fromYmd(d); x.setHours(h, m); return x; };
async function retime(t) { if (!await can()) return; const r = reminderOf(t.id); if (!r) return; const v = await pickTime(hm(r.time)); if (v === undefined) return; if (v === null) return setTaskReminder(t.id, null); let at = clock(ymd(r.time), v); if (at < new Date()) { at = clock(ymd(new Date()), v); if (at < new Date()) at = addDays(at, 1); } setTaskReminder(t.id, at); }
$('#note').onclick = e => { if (e.target.closest('[data-login]')) connect(); else if (e.target.closest('[data-retry]')) load(); };
$('#today').onclick = () => { if (pile.amount && !still) boing(pile); }; /* only a hop: the day's details open from the pile on the statistics page */ $('#bank').onclick = () => stats(); $('#set').onclick = () => settings();
const connect = () => (/^(localhost|127\.)/.test(location.hostname) ? plain('החיבור לגוגל יעבוד כשהאפליקציה תעלה לכתובת שלה') : auth.login({ silent: false }));

/* ---------- sheets ---------- */
const dlg = $('#sheet'); let live = null; // live: what the open sheet draws each frame
const FULL = ['sheet', 'emo', 'pop'], keep = d => { if (!d._out) return false; clearTimeout(d._out); d._out = null; d.classList.remove('out'); return true; }; // a page asked back while it was leaving stays
function sheet(html, label, full = '', mode = '') { // mode: the statistics, shop and milestones pages share a row of buttons that stays while the page under it changes
  hush(); live = null; keep(dlg); const cb = dlg.open && mode ? dlg.querySelector(':scope>.cbar') : null, same = cb?.dataset.m === mode, old = cb && !same && !still ? dlg.querySelector(':scope>div:not(.cbar):not(.old)') : null;
  dlg.className = full + (old ? ' swap' : same ? '' : ' in'); dlg.setAttribute('aria-label', label); const nd = document.createElement('div'); nd.innerHTML = html; if (mode) nd.dataset.k = full; dlg.querySelectorAll(':scope>.old').forEach(o => o.remove());
  if (old) { const l = old.getBoundingClientRect().left - dlg.getBoundingClientRect().left - dlg.clientLeft, w = old.offsetWidth; old.classList.add('old'); old.style.marginTop = -dlg.scrollTop + 'px'; old.style.left = l + 'px'; old.style.right = 'auto'; old.style.width = w + 'px'; /* the leaving page keeps its exact place */ clearTimeout(dlg._sw); dlg._sw = setTimeout(() => { old.remove(); dlg.classList.remove('swap'); }, 320); } else [...dlg.children].forEach(c => c !== cb && c.remove());
  dlg.append(nd); if (mode) cbar(mode, cb); dlg.scrollTop = 0; if (!dlg.open) dlg.showModal(); return s => (s === 'div' ? nd : nd.querySelector(s) || dlg.querySelector(':scope>.cbar ' + s));
}
function cbar(mode, b) { const was = b?.dataset.m; if (!b) { b = document.createElement('nav'); b.className = 'cbar'; b.innerHTML = `<button id="toshop" class="toshop"><span>${CHEST}${CHEST_OPEN}</span></button><button id="tomiles" class="tomiles" aria-label="אבני דרך"><span>${TROPHY}</span></button>${X}`; dlg.prepend(b); }
  b.dataset.m = mode; const s = b.querySelector('#toshop'), m = b.querySelector('#tomiles'); s.toggleAttribute('data-back', mode === 'shop'); m.toggleAttribute('data-back', mode === 'miles');
  if (mode === 'shop') { s.setAttribute('aria-label', 'סגירת החנות, חזרה לסטטיסטיקה'); s.onclick = () => { play('tab'); stats(); }; } if (mode === 'miles') m.setAttribute('aria-label', 'סגירת אבני הדרך, חזרה לסטטיסטיקה');
  if (was && was !== mode && !still) { const p = mode === 'shop' || was === 'shop' ? s : m; p.classList.remove('prs'); void p.offsetWidth; p.classList.add('prs'); } }
dlg.onanimationend = e => { if (e.target === dlg) dlg.classList.remove('in'); }; dlg.onclose = () => { if (dlg.open) return; live = null; dlg.innerHTML = ''; };
dlg.addEventListener('cancel', e => { const b = dlg.querySelector('[data-back]'); if (b) { e.preventDefault(); b.click(); } }); // Escape goes back one page, closes only at the top
{ // the phone's back gesture does the same: each open window leaves a step in the history, which back takes away
  const show = HTMLDialogElement.prototype.showModal; let ours = false, skip = false;
  HTMLDialogElement.prototype.showModal = function () { if (keep(this)) return; if (FULL.includes(this.id)) this.classList.add('in'); show.call(this); history.pushState({ qd: 1 }, ''); this.addEventListener('close', () => { if (ours) { ours = false; return; } if (history.state?.qd) { skip = true; history.back(); } }, { once: true }); };
  const shut = HTMLDialogElement.prototype.close; // full-screen pages leave the way they came: the dithered edge sinks back down
  HTMLDialogElement.prototype.close = function (v) { if (this._out || !this.open || still || !FULL.includes(this.id)) { keep(this); return shut.call(this, v); } this.classList.remove('in'); this.classList.add('out'); this._out = setTimeout(() => { this._out = null; this.classList.remove('out'); shut.call(this, v); }, 300); };
  addEventListener('popstate', () => { if (skip) { skip = false; return; } const d = [...document.querySelectorAll('dialog[open]')].pop(); if (!d) return; const b = d.querySelector('[data-back]'); if (b) { b.click(); history.pushState({ qd: 1 }, ''); } else { ours = true; d.close(); } });
}
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
const pd = $('#pop'); let popLive = null; // a smaller window over a page: the page stays under it
function popup(html, label) { pd.className = 'in'; pd.setAttribute('aria-label', label); pd.innerHTML = `<div>${html}</div>`; if (!pd.open) pd.showModal(); return s => pd.querySelector(s); }
pd.onclick = e => { if (e.target === pd || e.target.closest('.x')) pd.close(); }; pd.onanimationend = e => { if (e.target === pd) pd.classList.remove('in'); }; pd.onclose = () => { if (pd.open) return; popLive = null; pd.innerHTML = ''; };
const sw = (id, on, n, sub = '') => `<button type="button" class="sw" role="switch" aria-checked="${!!on}" data-sw="${esc(id)}"><span>${n}${sub ? `<small style="display:block">${sub}</small>` : ''}</span><i></i></button>`;
const X = '<button class="x" aria-label="סגירה">✕</button>';

function editor(kind, it) { // one modal for rituals and bounties, new or existing
  const isT = kind === 't', sp = it && isT ? split(it.title, '📝') : null; let e = it ? (isT ? sp.e : it.emoji) : '', own = !!(it && (!isT || sp.own)), lvl = it ? (isT ? level(it) : lvlH(it)) : null;
  const cy = isT ? null : { p: it ? cyc(it).p : '' }, rem = it && isT ? remAt(it) : null, set = { due: it?.due || (rem ? ymd(rem.time) : null), time: rem ? hm(rem.time) : null, d: !!it, t: !!it, moved: false }; // d, t: chosen here, so the words in the name no longer decide
  const $$ = sheet(`<div class="hd"><h2>${it ? 'עריכת' : 'הוספת'} ${isT ? 'משימה' : 'טקס'}</h2>${X}</div><form><button type="button" class="eb" aria-label="החלפת האימוג׳י" aria-expanded="false"></button><div class="pick" hidden></div><div class="row"><input id="nm" aria-label="שם" autocomplete="off" enterkeyhint="done" placeholder="${isT ? 'להתקשר לרופא מחר ב־10:00' : 'למשל: מדיטציה'}" value="${esc(it ? (isT ? sp.n : it.name) : '')}"><button type="button" data-find aria-label="מציאת אימוג׳י לשם">✨</button></div>${isT ? `<div class="two"><button type="button" data-when></button><button type="button" data-ring></button></div><textarea id="nt" rows="1" aria-label="הערות" placeholder="הערות">${esc(it?.notes || '')}</textarea><p class="hint" aria-live="polite" hidden>השעה הזאת כבר עברה.</p>` : ''}<div class="seg" role="group" aria-label="רמת קושי"></div>${isT ? '' : `${sw('cyc', cy.p, 'טקס תקופתי', 'האריח מתמלא לאט עד הפעם הבאה')}<label class="cyc">כל כמה זמן<select>${Object.entries(CYCLES).map(([k, n]) => `<option value="${k}" ${k === (cy.p || 'month') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>`}<button class="big">${it ? 'שמירה' : 'הוספה'}</button>${it ? '<button type="button" class="del">מחיקה</button>' : ''}</form>`, it ? 'עריכה' : 'הוספה');
  const nm = $$('#nm'), read = () => { const v = nm.value.trim(); return isT && !it && v ? parseHebrew(v) : { title: v }; };
  const plan = () => { const r = read(), time = set.t ? set.time : r.time || null, real = ymd(new Date()); let d = set.d ? set.due : r.date || null, at = null; if (time) { at = clock(d && d > real ? d : real, time); if (at <= new Date() && !d) at = addDays(at, 1); if (!d && ymd(at) > real) d = ymd(at); } return { due: d, at, late: !!(at && at <= new Date() && (set.moved || !it)) }; };
  const draw = () => { const r = read(); if (!own) e = r.title ? split(r.title, isT ? '📝' : '⭐').e : isT ? '📝' : '⭐'; $$('.eb').textContent = e; const p = isT ? plan() : null; $$('.big').disabled = !r.title || !!p?.late;
    const l = lvl || (isT ? guess(r.title) : 'base'); if (isT) { const a = $$('[data-when]'), b = $$('[data-ring]'); a.className = p.due ? '' : 'no'; a.innerHTML = `${DATE}<span>${p.due ? relDayLabel(fromYmd(p.due), fromYmd(ymd(new Date()))) : 'תאריך'}</span>`; b.className = p.at ? '' : 'no'; b.innerHTML = `${BELL}<span>${p.at ? hm(p.at) : 'תזכורת'}</span>`; $$('.hint').hidden = !p.late; } else $$('.cyc').hidden = !cy.p; $$('.seg').innerHTML = Object.entries(LEVELS).map(([k, n]) => `<button type="button" data-l="${k}" aria-pressed="${k === l}">${n}<bdi>+${eco()[k]}</bdi></button>`).join(''); };
  const chips = () => { const m = matchEmojis(read().title || '', 5).filter(x => x !== e), l = (m.length ? m : ['✅', '⭐', '🎯', '💡', '🔁'].filter(x => x !== e)).slice(0, 4); $$('.pick').innerHTML = l.map(x => `<button type="button" data-em="${x}">${x}</button>`).join('') + '<button type="button" data-all aria-label="כל האימוג׳ים">+</button>'; }; // what fits the name; general ones when nothing does. The drawer is the +
  const choose = (o = $$('.pick').hidden) => { const p = $$('.pick'); p.hidden = !o; $$('.eb').setAttribute('aria-expanded', o); if (o) chips(); return o; };
  const drawer = async () => { const x = await pickEmoji(read().title || ''); if (x && nm.isConnected) pickE(x); };
  const pickE = x => { e = x; own = true; $$('.pick').hidden = true; $$('.eb').setAttribute('aria-expanded', false); draw(); };
  nm.oninput = () => { draw(); if (!own) choose(!!read().title); }; /* the guess follows the typing, with its other options right under it */ $$('.eb').onclick = () => choose(); $$('[data-find]').onclick = () => { own = false; draw(); choose(true); };
  $$('.pick').onclick = ev => { const b = ev.target.closest('[data-em]'); if (b) { usedEmoji(b.dataset.em); pickE(b.dataset.em); } else if (ev.target.closest('[data-all]')) drawer(); };
  $$('.seg').onclick = ev => { const b = ev.target.closest('[data-l]'); if (b) { lvl = b.dataset.l; draw(); } };
  if (isT) {
    $$('[data-when]').onclick = async () => { const v = await pickDate(plan().due); if (v === undefined || !nm.isConnected) return; if (v === null && plan().at) { set.t = true; set.time = null; } set.due = v; set.d = set.moved = true; draw(); };
    $$('[data-ring]').onclick = async () => { const p = plan(), v = await pickTime(p.at && hm(p.at)); if (v === undefined || !nm.isConnected) return; set.time = v; set.t = set.moved = true; draw(); };
  } else { $$('.sw').onclick = ev => { cy.p = cy.p ? '' : $$('select').value; ev.currentTarget.setAttribute('aria-checked', !!cy.p); play('tab'); draw(); }; $$('select').onchange = ev => { cy.p = ev.target.value; }; }
  if (it) $$('.del').onclick = () => { dlg.close(); if (isT) deleteTask(it.id); else deleteHabit(it.id); };
  $$('form').onsubmit = async ev => { ev.preventDefault(); const r = read(), p = isT ? plan() : null, notes = isT ? $$('#nt').value.trim() : ''; if (!r.title || p?.late) return; dlg.close(); play('tab');
    if (!isT) { const id = it?.id || uid(); if (lvl && lvl !== (it ? lvlH(it) : 'base')) setPref('lvl:h:' + id, lvl); if (cy.p !== (it ? cyc(it).p : '')) setPref('cyc:h:' + id, { p: cy.p, at: key() }); return saveHabit(it ? { ...it, name: r.title, emoji: e } : { id, name: r.title, emoji: e, kind: 'toggle', times: 1, period: 'day', group: '', show: { type: 'daily' }, remind: '', remindEv: '' }); }
    const title = own ? `${e} ${split(r.title, '').n}` : r.title; if (it) { const f = {}; if (title !== it.title) f.title = title; if (notes !== (it.notes || '').trim()) f.notes = notes; if (set.moved && p.due !== (it.due || null)) f.due = p.due; if (Object.keys(f).length) updateTask(it.id, f); if (set.moved && (p.at || rem)) setTaskReminder(it.id, p.at); if (lvl !== level(it)) setPref('lvl:' + it.id, lvl); return; }
    const t = await addTask({ title, notes, due: p.due }); if (String(t.id).startsWith('tmp-')) return; setPref('seen:' + t.id, key()); if (lvl) setPref('lvl:' + t.id, lvl); if (p.at) setTaskReminder(t.id, p.at); };
  draw(); if (!it) nm.focus();
}

const tone = r => (r.k === 5 ? 4 : r.k), TILE = COL.map(c => dots(c, .8)), mins = r => hm(new Date(r.t));
function daySheet(d) { // over the statistics page: closing it leaves the page where it was
  const raw = dayRows(d), l = []; for (const r of raw) { const p = l.at(-1); if (r.k === 3 && p?.k === 3 && r.n === p.one) { p.c += r.c; p.q++; p.n = `${p.q} פריטים בתלקיט`; } else l.push({ ...r, q: 1, one: r.n }); } // a reading session is one line
  const n = sum(raw), mx = Math.max(1, ...l.map(r => r.c)), by = SRC.map((s, k) => sum(raw.filter(r => tone(r) === k))), D = fromYmd(d);
  const $$ = popup(`<div class="hd"><div><small>${relDayLabel(D, day)}, ${dayName(D)} ${longDate(D)}</small><b>${n.toLocaleString('en-US')}</b></div><canvas></canvas>${X}</div>${l.length ? `<div class="run" tabindex="0" role="img" aria-label="מהלך היום">${l.filter(r => r.c).map(r => `<div><b>${r.c}</b><span>${esc(r.e)}</span><i style="height:${Math.round((16 + r.c / mx * 74) / 2) * 2}px;background-image:${TILE[tone(r)]};background-color:${COL[tone(r)]}55"></i><small>${mins(r)}</small></div>`).join('')}</div><div class="src">${SRC.map((s, k) => (by[k] ? `<span><i style="background:${COL[k]}"></i>${s} <bdi>${by[k]}</bdi></span>` : '')).join('')}</div><ol>${l.map(r => `<li><time>${mins(r)}</time><span>${esc(r.e)}</span><span>${esc(r.n)}</span><b style="color:${COL[tone(r)]}">${r.c ? '+' + r.c : ''}</b></li>`).join('')}</ol>` : `<p class="none">${d === key() ? 'עוד אין מטבעות היום. הקווסט הראשון שיסומן יופיע כאן.' : 'יום של מנוחה. לא נאספו מטבעות.'}</p>`}`, 'המטבעות של היום');
  const p = new QL.Pile($$('.hd canvas'), .65); p.set(n, now()); popLive = t => p.draw(t); if (n) play('pour'); $$('.hd canvas').onclick = () => boing(p);
}

function stats(back) { const again = !!(dlg.open && dlg.querySelector(':scope>.cbar')), $$ = sheet(statistics.html(''), 'סטטיסטיקה', 'full st', 'stats'), draw = statistics.mount($$('div'), { day, dig, look: LOOK, back, again, onDay: daySheet, onShop: () => { play('tab'); market(); }, onMiles: at => { play('tab'); gallery.page({ sheet, X, back: () => stats(at), draw: f => { live = f; } }); dlg.querySelector('#tomiles').onclick = () => { play('tab'); stats(at); }; }, env: env() }); live = t => draw(t, sky); }

/* ---------- the shop: only from the statistics page, or from its own toast ---------- */
const shopCtx = () => ({ day, key, sheet, X, rituals, back: () => stats(), say: (...a) => { say1(...a); $('#toast').classList.add('shop'); }, ready: () => ready, bought: (id, g) => { if (id?.startsWith('s|shield|')) guardian(); else if (g && !g.v) happen('treat', id, key(), g.n); tally(); }, worn: wear, draw: f => { live = t => f(t, sky); }, view: (k, v) => { const l = { ...LOOK, px: 1.5, sky: k === 'sky' ? (v === 'real' ? '' : v) : '' }; if (k === 'scheme') return { ...l, palette: QL.SCHEMES[v].pal, time: 'evening', weather: 'sun' }; return veil(l); } }), market = () => shop.page(shopCtx());
function wear() { if (!shop.dress(LOOK)) return; pile.sp = QL.flat(); light(); }
let told = null, waits = false; function tempt() { // a prize has just come within reach
  if (booting || waits) return; const r = shop.ripe().map(g => g.id); told ??= demo() ? r : local.get('told') || []; const save = () => { if (!demo()) local.set('told', told); };
  if (told.some(x => !r.includes(x))) { told = told.filter(x => r.includes(x)); save(); } if (!r.some(x => !told.includes(x))) return; waits = true;
  setTimeout(() => { waits = false; if (dlg.open || document.hidden || $('#toast').classList.contains('in')) return tempt(); const g = shop.ripe().filter(x => !told.includes(x.id)).at(-1); if (!g) return; told = shop.ripe().map(x => x.id); save(); play('stage'); pill(`<span class="te">${g.e}</span><span class="tx">אפשר לקנות!<small>${esc(g.n)} מחכה בחנות</small></span><button data-shop>לחנות</button>`, false, 6000); $('#toast').classList.add('shop'); }, 3800);
}

/* ---------- settings: one page in bands, like the statistics page; the coin values keep a page of their own ---------- */
const THEMES = [['', 'לפי הטלפון'], ['light', 'בהיר'], ['dark', 'כהה']], offCals = () => state.settings.hiddenCals;
const band = (k, e, n, v, body) => `<section class="bd bd-${k}"><div class="bh"><span class="ico" aria-hidden="true">${e}</span><h3>${n}</h3>${v ? `<small>${v}</small>` : ''}</div>${body}</section>`;
const yes = (id, on, n) => `<button type="button" class="tg" role="switch" aria-checked="${!!on}" data-sw="${esc(id)}"><span>${n}</span><i><b>${on ? 'כן' : 'לא'}</b></i></button>`;
const vols = () => { const n = Math.round(sound.v * 10); return [n, n ? n * 10 + '%' : 'מושתק']; };
const meter = () => { const [n, t] = vols(); return `<div class="vol"><button class="key sq" data-vol="-1" aria-label="שקט יותר">−</button><div class="mtr" role="slider" tabindex="0" aria-label="עוצמת הצליל" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n * 10}" aria-valuetext="${t}">${[...Array(10)].map((_, i) => `<i class="${i < n ? 'on' : ''}" style="--h:${34 + i * 7}%"></i>`).join('')}</div><button class="key sq" data-vol="1" aria-label="חזק יותר">+</button></div><p class="vv">${t}</p>`; };
const LINK = () => ({ live: { ok: ['ok', 'מחובר, הכול מגובה'], error: ['bad', 'מחובר, הגיבוי לא הצליח'] }[L.sync] || ['ok', 'מחובר'], away: ['bad', 'החיבור לגוגל פג'], demo: ['off', 'לא מחובר, מוצגים נתונים לדוגמה'] }[state.mode]);
const opens = (a, n, g) => `<button class="key row" ${a}><span>${n}</span><span class="go">${g}<i aria-hidden="true">‹</i></span></button>`;
const calsOn = () => `${state.cals.filter(c => !offCals().includes(c.id)).length} מתוך ${state.cals.length} דלוקים`;
function setPage() {
  const [st, said] = LINK(), th = local.get('theme') || '', stays = trips.stays(myEvents()).filter(e => trips.asked(e)), solo = matchMedia('(display-mode: standalone)').matches;
  return `<div class="hd sh"><h2>הגדרות</h2>${X}</div>`
    + band('link', '🔗', 'חיבור וגיבוי', '', `<p class="stt ${st}"><i aria-hidden="true"></i><span>${said}${state.mode === 'live' ? `<small><bdi>${esc(state.profile?.email || auth.email || '')}</bdi></small>` : ''}</span></p>${state.mode === 'live' ? '<button class="key big2" data-sync>סנכרון עכשיו</button>' : '<button class="key big2" data-c>חיבור לגוגל</button>'}<ul class="where"><li><span>📅</span>אירועים ב־Google Calendar</li><li><span>📊</span>טקסים בגיליון אחד, מטבעות ו־Bounties בשני</li>${state.mode === 'live' ? `<li><span>🧩</span>${(w => w?.errAt > (w.at || 0) ? `וידג׳טים: לא נשמר (${esc(w.err)})` : w?.at ? `וידג׳טים: ${w.n} טקסים, עודכנו ${relDayLabel(gday(new Date(w.at)), day) === 'היום' ? 'ב־' + hm(new Date(w.at)) : relDayLabel(gday(new Date(w.at)), day)}` : 'וידג׳טים: עוד לא עודכנו')(local.get('wsync'))}</li>` : ''}</ul>`)
    + band('coins', '🪙', 'כלכלת מטבעות', '', `<button class="key row coin" data-go="coins"><span class="chips">${[['קל', 'easy'], ['רגיל', 'base'], ['קשה', 'hard']].map(([n, k]) => `<span><small>${n}</small><b>${eco()[k]}</b></span>`).join('')}</span><span class="go">עריכה<i aria-hidden="true">‹</i></span></button>`)
    + band('cals', '📅', 'יומנים', calsOn(), `<p class="note">רק יומן דלוק מופיע ב־Journey ומביא מטבעות.</p><div class="grp">${state.cals.map(c => yes('cal:' + c.id, !offCals().includes(c.id), `<em style="--c:${esc(c.color || '#888')}"></em>${esc(c.name)}`)).join('')}</div>`)
    + band('sound', '🔊', 'צליל ורטט', '', meter() + `<div class="grp">${yes('hap', local.get('hap') !== 0, 'רטט בסימון קווסט')}</div>`)
    + band('look', '🎨', 'מראה', '', `<div class="thm" role="radiogroup" aria-label="בהיר או כהה">${THEMES.map(([k, n]) => `<button class="key tile t-${k || 'auto'}" role="radio" aria-checked="${k === th}" data-v="${k}"><i aria-hidden="true"></i><span>${n}</span></button>`).join('')}</div><div class="grp">${yes('splash', local.get('splash') !== 0, 'אנימציית פתיחה')}</div>${opens('data-peek', 'באנר ״קווסט דחוף״ לדוגמה', 'הצגה')}${solo ? '' : install ? opens('data-inst', 'התקנה על הטלפון', 'התקנה') : '<p class="note">להתקנה על הטלפון: בתפריט של Chrome (⋮), ״הוספה למסך הבית״.</p>'}`)
    + band('fun', '🎪', 'פרוע', '', `<p class="note">טוטם של אלילי מטבעות שמטפס מהעיר בסטטיסטיקה, וסוג חדש בו על כל אלף מטבעות.</p><div class="tri" role="radiogroup" aria-label="טוטם המטבעות">${[['off', 'כבוי'], ['calm', 'רגוע'], ['wild', 'פרוע']].map(([k, n]) => `<button role="radio" aria-checked="${wild.tot === k}" data-tot="${k}">${n}</button>`).join('')}</div><div class="grp">${yes('crit', wild.crit, 'אבני דרך כדמויות קטנות')}${yes('wow', wild.wow, 'מכה, רעידה ופתיח בוס')}</div>`)
    + band('trips', '🧳', 'רקעים לנסיעות', '', `${stays.map(e => opens(`data-trip="${esc(e.id)}"`, esc(trips.asked(e).c || trips.city(e)), QL.PLACES[trips.asked(e).k] || 'בלי רקע')).join('') || '<p class="note">כשיש טיול ביומן, בוחרים לו רקע כאן.</p>'}${opens('data-vista', 'כל המקומות', 'צפייה')}`)
    + `<p class="ver">QUEST LIFE ${APP_VERSION}</p>`;
}
function settings(at) {
  if (at === 'coins') {
    const $$ = sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה להגדרות">›</button><h2>כלכלת מטבעות</h2>${X}</div><div class="pg">${ECO_GROUPS.map(([n, l]) => `<h3>${n}</h3>${n === 'אירועים' ? `<p>אירוע מתחיל ב־${eco().base} וגדל עם האורך. התווית נקבעת לפי הסכום: עד ${eco().base} קל, מ־${eco().hard} קשה.</p>` : ''}<div class="f">${l.map(k => `<label for="e-${k}">${ECO_TEXT[k]}</label><input type="number" inputmode="numeric" min="0" max="5000" step="5" id="e-${k}" value="${eco()[k]}">`).join('')}</div>`).join('')}<p><small>שינוי כאן משפיע על סימונים חדשים. מה שכבר נאסף נשאר.</small></p><button class="del" data-r style="color:#8fe6f3">חזרה לערכים המקוריים</button></div>`, 'כלכלת מטבעות', 'sets'), pg = $$('.pg');
    $$('[data-back]').onclick = () => { play('tab'); settings(); };
    pg.onchange = e => { const v = Math.round(+e.target.value), k = e.target.id.slice(2); if (e.target.value === '' || !(v >= 0 && v <= 5000)) { e.target.value = eco()[k]; return; } setPref('eco', { ...pref('eco', {}), [k]: v }); };
    pg.onclick = e => { if (e.target.closest('[data-r]')) { setPref('eco', {}); settings('coins'); } };
    return;
  }
  const y = dlg.open && dlg.classList.contains('set1') ? dlg.scrollTop : 0, $$ = sheet(setPage(), 'הגדרות', 'sets set1'), pg = dlg.firstElementChild, den = statistics.den(pg); dlg.scrollTop = y; live = t => den(t);
  const vol = v => { sound.v = Math.max(0, Math.min(1, Math.round(v * 10) / 10)); local.set('vol', sound.v); const [n, t] = vols(), m = $$('.mtr'); [...m.children].forEach((i, k) => i.classList.toggle('on', k < n)); m.setAttribute('aria-valuenow', n * 10); m.setAttribute('aria-valuetext', t); $$('.vv').textContent = t; if (sound.v) play('clink'); };
  const at2 = e => { const r = $$('.mtr').getBoundingClientRect(); return Math.ceil(Math.max(0, Math.min(1, (r.right - e.clientX) / r.width)) * 10) / 10; }; /* quiet at the right-hand end, as Hebrew reads */
  pg.onpointerdown = e => { if (!e.target.closest('.mtr')) return; vol(at2(e)); const mv = ev => { const v = at2(ev); if (v !== sound.v) vol(v); }, up = () => { window.removeEventListener('pointermove', mv); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, { once: true }); };
  pg.onkeydown = e => { if (!e.target.closest('.mtr')) return; const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); vol(sound.v + d / 10); } };
  pg.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b || b.classList.contains('x')) return;
    if ('c' in d) { dlg.close(); connect(); } else if (d.go) { play('tab'); settings(d.go); } else if ('vista' in d) vista(); else if (d.trip) vista(trips.stays(myEvents()).find(e => e.id === d.trip)); else if ('inst' in d) { const p = install; install = null; p.prompt(); settings(); } else if ('peek' in d) { dlg.close(); sample(); } else if ('sync' in d) { b.disabled = true; b.textContent = 'מסתנכרן…'; refresh().then(load).finally(() => { if (dlg.open && b.isConnected) settings(); }); }
    else if (d.vol) vol(sound.v + d.vol / 10);
    else if (d.tot) { play('tab'); local.set('tot', d.tot); b.parentNode.querySelectorAll('[role=radio]').forEach(x => x.setAttribute('aria-checked', x === b)); }
    else if (d.v != null) { play('tab'); local.set('theme', d.v); theme(); b.parentNode.querySelectorAll('[role=radio]').forEach(x => x.setAttribute('aria-checked', x === b)); }
    else if (d.sw) { const on = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', on); b.querySelector('b').textContent = on ? 'כן' : 'לא'; play('tab'); if (d.sw.startsWith('cal:')) { const id = d.sw.slice(4); setPref('hideCals', on ? offCals().filter(x => x !== id) : [...offCals(), id]); calendars(); if (on) refresh(); emit(); $$('.bd-cals .bh small').textContent = calsOn(); } else { local.set(d.sw, on ? 1 : 0); if (d.sw === 'hap') haptic(20); if (d.sw === 'wow') opt.wow = on; } } };
}
function calendars() { const h = pref('hideCals'); if (h) state.settings.hiddenCals = h; } // kept with the coins, so the older app's own choice stays as it was

/* ---------- time ---------- */
let shown = 0, carry = 0; function land() { const v = sum(dayRows(key())) - flying() - pending(); if (v !== pile.amount) { const up = pile.set(Math.max(0, v), now(), booting); if (up && !booting) play('stage'); } }
let booting = true, prev = performance.now(), acc = 1, seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe($('#hero')); addEventListener('scroll', () => { if (still) return; const y = Math.round(Math.min(Math.max(scrollY, 0), $('#hero').offsetHeight) * .5), k = $('#sky').style; k.transform = y ? `translateY(${y}px)` : ''; k.clipPath = y ? `inset(0 0 ${y}px 0)` : ''; }, { passive: true }); /* parallax: the illustration scrolls at half speed, clipped to the header */
addEventListener('scroll', () => { $('.bar').classList.toggle('pin', scrollY > 8); }, { passive: true }); /* the top row stays; past the sky it gets a band of its own */
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000), t = now(); prev = ms; if (!still) { spin += dt * .55; sky += dt * 2; } acc += dt; const tick = acc >= 1 / 12; if (tick) acc = 0;
  if (splash(ms)) return; if (staging()) { if (tick) drawStage(t, LOOK, sky); return; } if (tick && medal && $('#toast canvas')) QL.badge($('#toast canvas'), medal, t); live?.(t); popLive?.(t); if (dlg.open && !flying()) return;
  if (tick && tab === 0 && !W.hid) { const o = $('#orb'); if (o && o.getBoundingClientRect().top < innerHeight) orb(o, t); const rd = $('.road'); if (rd) road(rd, t); } if (tick || t - W.at < .4) drawBar($('#tabs canvas'), tab, t);
  if (tick && seen && hotHtml) heat($('#urg canvas'), t, hotEnd > 0); if (seen) { const h = $('#hero'); if (tick) QL.drawScene($('#sky'), LOOK, sky, { cssW: h.clientWidth, cssH: h.clientHeight, ground: .8, calmTo: .5 }); if (tick && bar) topBar(); spinCoin($('#tc'), spin, 27); pile.draw(t); }
  drawFx(dt, land); const goal = pile.amount; if (shown !== goal) { const d = goal - shown; carry += Math.max(1, Math.abs(d) * dt * 2.2); const i = Math.floor(carry); carry -= i; shown += Math.sign(d) * Math.min(Math.abs(d), i); $('#cnt').style.transform = shown === goal ? '' : `translateY(${Math.floor(t * 16) % 2 ? -3 : 0}px)`; }
  if (tick || shown !== goal) { const a = shown.toLocaleString('en-US'), b = (total() - sum(dayRows(key())) + shown - sum(news.filter(x => has(x.r.id) && x.r.day !== key()).map(x => x.r))).toLocaleString('en-US'); if ($('#cnt').textContent !== a) $('#cnt').textContent = a; if ($('#total').textContent !== b) $('#total').textContent = b; }
}
let sp0 = 0, spEnd = 0; function splash(ms) { const c = $('#splash'); if (!c) return false; sp0 ||= ms; if (still) { c.remove(); return false; } const t = (ms - sp0) / 1000; if (t < 2.5) { QL.splash(c, t * 1.5, { look: 'dither', px: 2, dither: 'blue', check: true, more: true, gap: 8 }); return true; } if (!spEnd) { spEnd = ms; c.classList.add('out'); } if (ms - spEnd > 300) { c.remove(); emit(); } return false; }
if ($('#splash')) $('#splash').onclick = () => { if (sp0) sp0 = performance.now() - 2600; };

async function load() { ready = loadHabits().finally(() => { ready = null; }); await Promise.all([ready, sync()]); const c0 = String(offCals()); calendars(); if (String(offCals()) !== c0) await refresh(); reconcile(); guardian(); tally(demo() ? 45 : 0); digest().catch(() => {}); wSync(true); }
async function boot() {
  sound.v = local.get('vol') ?? .5; opt.wow = wild.wow; document.fonts?.load('700 8px Silkscreen', 'QUEST LIFE').catch(() => {}); document.fonts?.load("60px 'Jersey 10'", '+1').catch(() => {});
  let raf = 0; subscribe(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }); state.day = day; requestAnimationFrame(frame);
  if (back?.error && back.error !== 'state_mismatch') console.warn('google', back.error);
  weather().then(w => { wx = w; light(); }).catch(() => {});
  const first = init(); open(); calendars(); if (state.mode !== 'away' && state.mode !== 'demo' && !local.get('start')) local.set('start', key()); await first;
  if (demo()) { (await import('./sample.js')).fill(day, L, H); recount(); } await load(); render(); booting = false; shown = pile.amount; wPlay(); asked(); setTimeout(() => { if (!dlg.open) collect(); }, 2600); /* what ended while the app was closed counts once the splash is gone */
}
// a copy on the phone: opens at once, works without a network, and replaces itself when a new version is ready
if ('serviceWorker' in navigator && (!/^(localhost|127\.)/.test(location.hostname) || local.get('sw'))) {
  const had = !!navigator.serviceWorker.controller, born = performance.now(); let fresh = false; const swap = () => { if (dlg.open || staging() || flying()) return setTimeout(swap, 1500); again(); };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || fresh) return; fresh = true; if (performance.now() - born < 8000 && !dlg.open) return again(); document.addEventListener('visibilitychange', () => document.hidden && swap()); });
  navigator.serviceWorker.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(e => console.warn('sw', e));
}
let install = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; }); addEventListener('appinstalled', () => { install = null; });
addEventListener('offline', emit); addEventListener('online', () => { if (state.mode === 'demo' || booting) return emit(); if (auth.shouldSilentRefresh()) return auth.login({ silent: true }); refresh().then(load); });
let hiddenAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); sync(); return; } if (ago && Date.now() - hiddenAt > 60000) { ago = 0; emit(); } turn(); if (booting) return; digest().catch(() => {}); if (!went2 && Date.now() - hiddenAt < 60000) return; went2 = false; if (state.mode !== 'demo' && online() && auth.shouldSilentRefresh()) return auth.login({ silent: true }); refresh().then(load); weather().then(w => { wx = w; light(); }).catch(() => {}); });
function turn() { const d = gday(); if (ymd(d) !== key()) { ago = 0; day = d; state.day = d; shown = 0; pile.set(0, 0, true); refresh().then(load); } }
setInterval(() => { if (document.hidden || booting) return; turn(); if (!dlg.open) render(); if (!W.hid && !dlg.open) collect(); }, 30000);
