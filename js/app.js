// Quest Life: the main screen.
/* global QL */
import { auth } from './auth.js';
import { APP_VERSION, DIGEST_URL } from './config.js';
import { state, init, refresh, subscribe, emit, toasts, undoToast, toast as plain, eventsOn, allTaskRoots, toggleTask, addTask, updateTask, deleteTask, setTaskReminder, reminderOf, nextUp } from './data.js';
import { H, loadHabits, habitsOn, sorted, valueOn, setValue, saveHabit, deleteHabit, habitById } from './habits.js';
import { weather, wmo, weatherLink, outfit, digestIndex } from './extras.js';
import { parseHebrew } from './voice.js';
import { suggestEmojis } from './emoji.js';
import { esc, ymd, fromYmd, addDays, hm, dayName, longDate, shortDate, relDayLabel, countdown, uid, daysBetween, haptic } from './util.js';
import { ECO, ECO_TEXT, gday, tier, habitCoins, eventCoins, lastMark, guess, split } from './coins.js';
import { L, local, open, put, drop, has, ever, pref, setPref, dayRows, sum, total, sync } from './ledger.js';
import { $, still, cap, now, COL, SRC, sound, play, burst, flying, ground, drawFx, drawBar, tabFrom, wipe, W, dots, spinCoin } from './fx.js';

const back = auth.handleRedirect(), NAMES = ['Journey', 'Rituals', 'Bounties'];
let day = gday(), tab = 1, editing = false, moreH = false, moreT = false, sky = 0, spin = 0, wx = null, dig = null, pane = '', popped = null, ready = null;
const eco = () => ({ ...ECO, ...pref('eco', {}) }), demo = () => state.mode === 'demo', key = () => ymd(day);
const pile = new QL.Pile($('#pile'), .65); pile.set(0, 0, true);

// signed in before, but the sign-in ran out: hop to Google quietly
if (auth.shouldSilentRefresh()) auth.login({ silent: true }); else boot();

/* ---------- what there is to do today ---------- */
const neg = h => h.kind === 'count' && h.sign === 'neg';
const went = ev => !ev.guests?.some(g => g.self && g.status === 'declined');
const evs = (d = day) => eventsOn(d).filter(e => ymd(new Date(Math.max(e.start, d))) === ymd(d) && went(e));
const evId = e => `e|${e.calId}|${e.id}`, evDay = e => ymd(gday(e.start));
const paying = e => !e.allDay && !e.birthday;
const waiting = () => [...evs(addDays(day, -1)), ...evs()].filter(e => paying(e) && e.end <= new Date() && evDay(e) >= (local.get('start') || key()) && !ever(evId(e)));
const added = t => { const s = pref('seen:' + t.id) || (t.updated && ymd(new Date(t.updated))); return s || key(); }; // Google keeps no creation date, so: first seen here, or last changed
const doneAt = t => t.status === 'completed';
const bounties = () => { const r = allTaskRoots().filter(t => t.title), late = t => !doneAt(t) && t.due && t.due > key(), by = (a, b) => added(b).localeCompare(added(a)) || String(a.position).localeCompare(String(b.position)); return { now: r.filter(t => !late(t)).sort(by), later: r.filter(late).sort((a, b) => a.due.localeCompare(b.due)) }; };
const level = t => pref('lvl:' + t.id) || guess(t.title), tId = t => `t|${t.id}`, hId = (h, n, d = key()) => `h|${d}|${h.id}|${n}`;

/* ---------- earning and giving back ---------- */
const SAY = { none: 'קווסט הושלם!', month: 'פעם נוספת החודש!', week: 'שוב השבוע!', day: 'יומיים ברצף!' };
function award(row, el, say, delay = 0) { put({ day: key(), ...row }); if (el) { burst(row.id, row.c, el, delay); if (!delay) popped = el.dataset.id; } if (say) say1(row.e, say, row.n, row.c); haptic(12); }
function refund(id, e, text, name) { ground(id); const c = drop(id); play('undo'); say1(e, text, name, -c, true); }
async function can() { // marks wait for the first sync, so they never land on an old copy of the habits
  if (state.mode === 'away') { plain('צריך להתחבר שוב לגוגל כדי לסמן'); return false; }
  if (ready) await ready;
  if (state.mode === 'live' && !H.known) { plain('הטקסים עוד לא נטענו מגוגל. כדאי לנסות שוב בעוד רגע'); return false; }
  return state.mode !== 'away';
}
async function markHabit(h, el) {
  if (!await can()) return; const n = valueOn(h, day) + 1; if (neg(h)) return setValue(h.id, day, n);
  const t = tier(lastMark(H.log, h.id, day), day); setValue(h.id, day, n);
  award({ id: hId(h, n), k: 1, e: h.emoji, n: h.name, c: habitCoins(eco(), t, n) }, el, n > 1 ? `פעם ${n} היום!` : SAY[t]);
}
async function unmarkHabit(h) { if (!await can()) return; const n = valueOn(h, day); if (!n) return; setValue(h.id, day, n - 1); if (!neg(h)) refund(hId(h, n), '↩', 'הסימון בוטל', h.name); }
const kept = {}; // a reminder that went away with the mark comes back with the undo
async function markTask(t, el) {
  if (!await can() || String(t.id).startsWith('tmp-')) return; const s = split(t.title, '📝'), r = reminderOf(t.id);
  if (doneAt(t)) { toggleTask(t.id, { silent: true }); if (kept[t.id] > new Date()) setTaskReminder(t.id, kept[t.id]); return refund(tId(t), '↩', 'הסימון בוטל', s.n); }
  if (r) kept[t.id] = r.time; toggleTask(t.id, { silent: true }); award({ id: tId(t), k: 2, e: s.e, n: s.n, c: eco()[level(t)] }, el, 'קווסט הושלם!');
}
function collect() { // events that ended pay when the tab opens
  if (state.mode === 'away') return; const l = waiting(); if (!l.length) return; let n = 0;
  l.forEach((e, i) => { const s = split(e.title, '📅'), c = eventCoins(eco(), e), el = document.querySelector(`[data-id="${CSS.escape(evId(e))}"]`); n += c; award({ id: evId(e), day: evDay(e), t: +e.end, k: 0, e: s.e, n: s.n, c }, el, '', i * .35); });
  const s = split(l[0].title, '📅'); say1(l.length > 1 ? '📅' : s.e, l.length > 1 ? `${l.length} אירועים נאספו!` : 'האירוע נאסף!', l.length > 1 ? 'לא היית באחד? אפשר לבטל בכרטיס' : s.n, n);
}
function skipEvent(e) { const s = split(e.title, '📅'), id = evId(e); if (has(id)) refund(id, '↩', 'לא הייתי', s.n); else award({ id, day: evDay(e), t: +e.end, k: 0, e: s.e, n: s.n, c: eventCoins(eco(), e) }, document.querySelector(`[data-id="${CSS.escape(id)}"]`), 'בכל זאת הייתי!'); }

// marks made elsewhere (the older app, Google Tasks) get their coins too, quietly
function reconcile() {
  if (state.mode !== 'live' || !H.known) return; let n = 0; const start = local.get('start') || key();
  for (let i = 2; i >= 0; i--) { const d = addDays(day, -i), k = ymd(d); if (k < start) continue;
    for (const h of H.list) { if (neg(h)) continue; const v = valueOn(h, d), t = tier(lastMark(H.log, h.id, d), d);
      for (let j = 1; j <= v; j++) if (!has(hId(h, j, k))) n += put({ id: hId(h, j, k), day: k, t: i ? +d + 12 * 36e5 : Date.now(), k: 1, e: h.emoji, n: h.name, c: habitCoins(eco(), t, j) }).c;
      for (let j = v + 1; has(hId(h, j, k)); j++) n -= drop(hId(h, j, k)); } }
  for (const t of allTaskRoots()) { if (doneAt(t) && t.completed && ymd(gday(new Date(t.completed))) === key() && !has(tId(t))) { const s = split(t.title, '📝'); n += put({ id: tId(t), day: key(), t: Date.parse(t.completed), k: 2, e: s.e, n: s.n, c: eco()[level(t)] }).c; } else if (!doneAt(t) && has(tId(t))) n -= drop(tId(t)); }
  if (n > 0) say1('🐧', 'נאסף גם מה שסומן בחוץ', 'סימונים מהאפליקציה הקודמת ומגוגל', n);
}

/* ---------- the weekly digest: read on its own page, counted here ---------- */
async function digest() {
  if (demo()) { dig = { id: '', n: 40, r: 15 }; return emit(); }
  const id = (await digestIndex())[0]?.id; if (!id) return; if (dig?.id !== id) { const j = await fetch(`${DIGEST_URL}data/${id}.json`).then(r => r.json()).catch(() => null); if (!j) return; dig = { id, ids: (j.items || []).map(x => x.id) }; }
  let read = []; try { read = JSON.parse(localStorage.getItem('dd-read-' + id)) || []; } catch { /* nothing read */ } read = dig.ids.filter(x => read.includes(x)); dig.n = dig.ids.length; dig.r = read.length;
  if (state.mode === 'live') { if (!pref('digStart')) setPref('digStart', { id, had: read }); // what was read before the game began doesn't pay
    const had = pref('digStart'), fresh = read.filter(x => !(had.id === id && had.had.includes(x)) && !ever(`g|${id}|${x}`)); fresh.forEach(x => put({ id: `g|${id}|${x}`, day: key(), k: 3, e: '📰', n: 'פריט בתלקיט', c: eco().dig })); let n = fresh.length * eco().dig;
    if (dig.n && dig.r === dig.n && !(had.id === id && had.had.length === dig.n) && !ever(`g|${id}|end`)) { n += eco().digEnd; put({ id: `g|${id}|end`, day: key(), k: 3, e: '🏆', n: 'התלקיט הושלם', c: eco().digEnd }); } if (n) say1('📰', dig.r === dig.n ? 'התלקיט הושלם!' : 'קראת בתלקיט', fresh.length === 1 ? 'פריט אחד' : `${fresh.length} פריטים`, n); }
  emit();
}

/* ---------- toasts ---------- */
let tt; function pill(html, bad, ms) { const el = $('#toast'); el.className = bad ? 'bad' : ''; el.innerHTML = `<div>${html}</div>`; void el.offsetWidth; el.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => el.classList.replace('in', 'out') || 0, ms); }
const say1 = (e, a, b, n, bad) => pill(`<span class="te">${esc(e)}</span><span class="tx">${esc(a)}<small>${esc(b)}</small></span><span class="tn">${n > 0 ? '+' : ''}${n}</span>`, bad, 3400);
toasts.listeners.add(t => { if (t) pill(`<span class="te">${t.undo ? '🗑️' : '🐧'}</span><span class="tx" style="white-space:normal">${esc(t.text)}</span>${t.undo ? '<button data-undo>ביטול</button>' : '<span></span>'}`, true, 6000); else if ($('#toast [data-undo]')) $('#toast').classList.replace('in', 'out'); });
$('#toast').onclick = e => { if (e.target.closest('[data-undo]')) { undoToast(); play('undo'); } };

/* ---------- drawing the page ---------- */
const PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/></svg>';
const tile = (h, dim) => { const v = valueOn(h, day), on = v > 0; return `<div class="q ${on && !neg(h) ? 'on' : ''} ${neg(h) ? 'neg' : ''}" data-id="${esc(h.id)}"><button data-h="${esc(h.id)}" ${dim ? 'style="opacity:.75"' : ''}><span class="e">${esc(h.emoji)}</span><span class="nm">${esc(h.name)}</span></button>${on && !editing ? `<span class="pm"><button data-hm="${esc(h.id)}" data-s="−" aria-label="פחות ${esc(h.name)}"></button>${v}<button data-h="${esc(h.id)}" data-s="+" aria-label="עוד ${esc(h.name)}"></button></span>` : ''}</div>`; };
const when = t => { const r = reminderOf(t.id); if (r && !doneAt(t)) return '⏰ ' + (ymd(r.time) === key() ? '' : relDayLabel(r.time, day) + ' ') + hm(r.time); if (t.due && t.due > key()) return relDayLabel(fromYmd(t.due), day); const d = fromYmd(added(t)), n = daysBetween(d, day); return n <= 0 ? 'היום' : n === 1 ? 'אתמול' : `${d.getDate()}.${d.getMonth() + 1}`; };
const bounty = t => { const s = split(t.title, '📝'); return `<div class="q ${doneAt(t) ? 'on' : ''} ${t.notes ? 'has' : ''}" data-id="${esc(t.id)}"><button data-t="${esc(t.id)}"><small>${when(t)}</small><span class="e">${esc(s.e)}</span><span class="nm">${esc(s.n)}</span></button>${t.notes ? `<button class="nt" data-n="${esc(t.id)}" aria-label="ההערות של ${esc(s.n)}">🗒️</button>` : ''}</div>`; };
function panes() {
  if (tab === 0) { const l = evs(); if (!l.length) return `<p class="none">${state.loading ? 'היומן נטען…' : 'אין אירועים היום. יום פנוי להרפתקאות צד.'}</p>`;
    return l.map(e => { const s = split(e.title, '📅'), id = evId(e), over = e.end <= new Date(), got = has(id), off = over && ever(id) && !got; return `<div class="ev ${got ? 'on' : ''} ${off ? 'off' : ''}" data-id="${esc(id)}"><a href="${esc(e.htmlLink || 'https://calendar.google.com/')}" target="_blank" rel="noopener"><span class="emo">${esc(s.e)}</span><span><b>${esc(s.n)}</b><small>${e.allDay ? 'כל היום' : `<bdi>${hm(e.start)}–${hm(e.end)}</bdi>`}${e.location ? ' · ' + esc(e.location) : ''}</small></span></a>${paying(e) ? `<span class="r">${off ? '' : `${got ? '✓ ' : ''}+${eventCoins(eco(), e)}`}${over && ever(id) ? `<button data-e="${esc(id)}">${got ? 'לא הייתי' : 'הייתי'}</button>` : ''}</span>` : ''}</div>`; }).join(''); }
  if (tab === 1) { const a = habitsOn(day), b = sorted().filter(h => !a.includes(h)), all = editing ? sorted() : a;
    return `<div class="tools"><button data-add="h" aria-label="טקס חדש">+</button><button data-edit aria-label="עריכת טקסים" aria-pressed="${editing}">${PEN}</button></div><div class="grid ${editing ? 'ed' : ''}">${all.map(h => tile(h)).join('')}</div>${!a.length && !editing ? '<p class="none">אין טקסים להיום.</p>' : ''}${b.length && !editing ? `<button class="more" data-mh aria-expanded="${moreH}">${moreH ? 'פחות' : `עוד ${b.length} טקסים שלא מתוכננים להיום`}</button>${moreH ? `<div class="grid">${b.map(h => tile(h, 1)).join('')}</div>` : ''}` : ''}`; }
  const { now: a, later: b } = bounties(); return `<div class="grid t3">${a.map(bounty).join('')}<button class="q add" data-add="t" aria-label="משימה חדשה" style="place-items:center;justify-content:center;align-items:center">+</button></div>${b.length ? `<button class="more" data-mt aria-expanded="${moreT}">${moreT ? 'פחות' : `עוד ${b.length} בימים הבאים`}</button>${moreT ? `<div class="grid t3">${b.map(bounty).join('')}</div>` : ''}` : ''}`;
}
$('#tabs').insertAdjacentHTML('beforeend', NAMES.map((n, i) => `<button role="tab" data-i="${i}">${n}<small></small></button>`).join(''));
function render() {
  const e = evs().filter(paying), h = habitsOn(day).filter(x => !neg(x)), b = bounties().now, cnt = [[e.filter(x => x.end <= new Date()).length, e.length], [h.filter(x => valueOn(x, day)).length, h.length], [b.filter(doneAt).length, b.length]], w = state.mode === 'away' ? 0 : waiting().length;
  document.querySelectorAll('#tabs button').forEach((x, i) => { x.innerHTML = `${NAMES[i]}<small>${cnt[i].join('/')}</small>${i === 0 && w && tab ? `<em aria-label="${w === 1 ? 'אירוע אחד מחכה' : `${w} אירועים מחכים`} לאיסוף">${w}</em>` : ''}`; x.setAttribute('aria-selected', i === tab); });
  const html = panes(); if (html !== pane && !W.hid) { pane = html; const f = document.activeElement?.closest?.('#pane [data-h],#pane [data-t]')?.parentElement.dataset.id; $('#pane').innerHTML = html; if (popped) { document.querySelector(`#pane [data-id="${CSS.escape(popped)}"]`)?.classList.add('pop'); popped = null; } if (f) document.querySelector(`#pane [data-id="${CSS.escape(f)}"] button`)?.focus({ preventScroll: true }); }
  $('#dn').textContent = dayName(day); $('#dd').textContent = longDate(day); next(); light();
  const p = dig?.n ? Math.round(dig.r / dig.n * 100) : 0; $('#digb i').style.width = p + '%'; $('#digb').setAttribute('aria-valuenow', p); $('#digl').textContent = p === 100 ? '✓' : '¶'; if (!demo()) $('#digl').href = DIGEST_URL;
  const n = $('#note'); n.hidden = state.mode === 'live' && !state.error; if (!n.hidden) n.innerHTML = state.mode === 'live' ? '<span>גוגל לא ענה. מוצג מה שנשמר במכשיר.</span><button data-retry>שוב</button>' : `<span>${demo() ? 'אלה נתונים לדוגמה.' : 'החיבור לגוגל פג.'}</span><button data-login>חיבור לגוגל</button>`;
  land();
}
function next() {
  const ev = nextUp(), el = $('#next'), t = bounties().now.find(x => !doneAt(x)); let s = { e: '🌴', n: 'אין קווסטים קרובים' }, sub = 'זמן טוב לנוח', href = '';
  if (ev && daysBetween(day, ev.start) < 2) { s = split(ev.title, '📅'); const on = ev.start <= new Date(); sub = [on ? `עכשיו, עד ${hm(ev.end)}` : countdown(ev.start - new Date()), ev.location || ev.description.replace(/<[^>]*>/g, ' ').trim()].filter(Boolean).join(' · '); href = ev.htmlLink; } else if (t) { s = split(t.title, '📝'); sub = 'מחכה ב־Bounties'; }
  el.innerHTML = `<span class="emo">${esc(s.e)}</span><span><b>${esc(s.n)}</b><small>${esc(sub)}</small></span>`; if (href) el.href = href; else el.removeAttribute('href');
}
const LOOK = { dither: 'blue', palette: 'arcade', px: 2, colors: 6, strength: 1, contrast: 1.2, calm: .25, place: 'givatayim' };
function light() { // the sky follows the real sun and weather
  const m = s => { const [a, b] = s.split(':'); return a * 60 + +b; }, d = new Date(), t = d.getHours() * 60 + d.getMinutes(), up = m(wx?.today?.sunrise || '06:20'), dn = m(wx?.today?.sunset || '17:30'), c = wx?.code ?? 0;
  LOOK.time = t < up - 25 || t > dn + 25 ? 'night' : t < 11 * 60 ? 'morning' : t < dn - 100 ? 'noon' : 'evening'; LOOK.weather = c >= 95 ? 'storm' : (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow' : c >= 51 ? 'rain' : c >= 3 ? 'cloud' : wx?.now >= 33 ? 'heat' : 'sun';
  $('#hero').classList.toggle('lt', !!QL.TIMES[LOOK.time].ink); $('#wx').innerHTML = wx ? `${wmo(wx.code, wx.isDay).icon} <bdi>${wx.now}°</bdi>` : ''; $('#wx').setAttribute('aria-label', wx ? `${wx.now} מעלות, ${wmo(wx.code).label}. פרטים` : 'מזג האוויר');
}
$('#wx').onclick = () => { const el = $('#wxt'), show = el.hidden && wx; if (show) { const o = outfit(wx.today), al = (o?.tips || []).filter(t => t[2] === 'alert' || t[2] === 'warn').slice(0, 3); el.href = weatherLink(); el.innerHTML = `<b>${esc(wx.city || 'מזג האוויר')}</b> · <bdi>${wx.min}°–${wx.max}°</bdi> · ${wmo(wx.code).label}${al.map(t => `<p>${t[0]} ${esc(t[1])}</p>`).join('')}${o ? `<p>👕 ${esc(o.wear)}${o.shoes ? '. ' + esc(o.shoes) : ''}</p>` : ''}`; } el.hidden = !show; $('#wx').setAttribute('aria-expanded', !!show); };

/* ---------- taps ---------- */
const go = i => { if (i === tab || W.hid) return; const d = i > tab ? 1 : -1; tabFrom(); tab = i; editing = false; document.querySelectorAll('#tabs button').forEach((b, j) => b.setAttribute('aria-selected', j === i)); wipe(d, () => { W.hid = 0; render(); if (i === 0) collect(); }); };
$('#tabs').onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(+b.dataset.i); };
$('#tabs').onkeydown = e => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key]; if (d && NAMES[tab + d]) { go(tab + d); document.querySelectorAll('#tabs button')[tab].focus(); } };
let held = 0, hold; const task = id => allTaskRoots().find(t => t.id === id);
$('#pane').addEventListener('pointerdown', e => { held = 0; clearTimeout(hold); const b = e.target.closest('[data-t]'); if (b) { const x = e.clientX, y = e.clientY, off = () => { clearTimeout(hold); removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }, mv = m => Math.hypot(m.clientX - x, m.clientY - y) > 10 && off(); addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); hold = setTimeout(() => { held = 1; haptic(20); const t = task(b.dataset.t); if (t) editor('t', t); }, 480); } });
$('#pane').addEventListener('contextmenu', e => { const b = e.target.closest('[data-t]'); if (!b) return; e.preventDefault(); if (!$('#sheet').open) { clearTimeout(hold); editor('t', task(b.dataset.t)); } });
$('#pane').onclick = e => {
  if (held) { held = 0; return; } const b = e.target.closest('button'); if (!b || W.hid) return; const d = b.dataset, box = b.closest('[data-id]');
  if (d.h) { const h = habitById(d.h); if (editing) editor('h', h); else markHabit(h, box); } else if (d.hm) unmarkHabit(habitById(d.hm)); else if (d.t) markTask(task(d.t), box);
  else if (d.e) { const ev = evs().find(x => evId(x) === d.e); if (ev) can().then(ok => ok && skipEvent(ev)); } else if (d.n) notes(task(d.n)); else if (d.add) { can().then(ok => ok && editor(d.add)); }
  else if ('edit' in d) { editing = !editing; render(); } else if ('mh' in d) { moreH = !moreH; render(); } else if ('mt' in d) { moreT = !moreT; render(); }
};
$('#note').onclick = e => { if (e.target.closest('[data-login]')) connect(); else if (e.target.closest('[data-retry]')) load(); };
$('#today').onclick = () => daySheet(key()); $('#bank').onclick = () => stats(); $('#set').onclick = () => settings();
const connect = () => (/^(localhost|127\.)/.test(location.hostname) ? plain('החיבור לגוגל יעבוד כשהאפליקציה תעלה לכתובת שלה') : auth.login({ silent: false }));

/* ---------- sheets ---------- */
const dlg = $('#sheet'); let live = null; // live: what the open sheet draws each frame
function sheet(html, label, full) { live = null; dlg.className = full ? 'full in' : 'in'; dlg.setAttribute('aria-label', label); dlg.innerHTML = `<div>${html}</div>`; dlg.scrollTop = 0; if (!dlg.open) dlg.showModal(); return s => dlg.querySelector(s); }
dlg.onanimationend = e => { if (e.target === dlg) dlg.classList.remove('in'); }; dlg.onclose = () => { live = null; dlg.innerHTML = ''; };
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
const X = '<button class="x" aria-label="סגירה">✕</button>';
function notes(t) { const s = split(t.title, '📝'); sheet(`<div class="hd"><h2>${esc(s.e)} ${esc(s.n)}</h2>${X}</div><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(t.notes)}</p>`, 'הערות'); }

function editor(kind, it) { // one modal for rituals and bounties, new or existing
  const isT = kind === 't', sp = it && isT ? split(it.title, '📝') : null; let e = it ? (isT ? sp.e : it.emoji) : '', own = !!(it && (!isT || sp.own)), lvl = it && isT ? level(it) : null;
  const $$ = sheet(`<div class="hd"><h2>${it ? 'עריכת' : 'הוספת'} ${isT ? 'משימה' : 'טקס'}</h2>${X}</div><form><button type="button" class="eb" aria-label="החלפת האימוג׳י" aria-expanded="false"></button><div class="pick" hidden></div><div class="row"><input id="nm" aria-label="שם" autocomplete="off" enterkeyhint="done" placeholder="${isT ? 'למשל: להתקשר לרופא מחר ב־10:00' : 'למשל: מדיטציה'}" value="${esc(it ? (isT ? sp.n : it.name) : '')}"><button type="button" data-find aria-label="מציאת אימוג׳י לשם">✨</button></div>${isT ? '<p class="hint" aria-live="polite"></p><div class="seg" role="group" aria-label="רמת קושי"></div>' : ''}<button class="big">${it ? 'שמירה' : 'הוספה'}</button>${it ? '<button type="button" class="del">מחיקה</button>' : ''}</form>`, it ? 'עריכה' : 'הוספה');
  const nm = $$('#nm'), read = () => { const v = nm.value.trim(); return isT && !it && v ? parseHebrew(v) : { title: v }; };
  const draw = () => { const r = read(); if (!own) e = r.title ? split(r.title, isT ? '📝' : '⭐').e : isT ? '📝' : '⭐'; $$('.eb').textContent = e; $$('.big').disabled = !r.title;
    if (isT) { const l = lvl || guess(r.title); $$('.hint').textContent = r.date || r.time ? `${relDayLabel(fromYmd(r.date || key()), day)}${r.time ? ` ב־${r.time}, עם תזכורת` : ''}` : ''; $$('.seg').innerHTML = [['easy', 'קל'], ['base', 'רגיל'], ['hard', 'קשה']].map(([k, n]) => `<button type="button" data-l="${k}" aria-pressed="${k === l}">${n}<bdi>+${eco()[k]}</bdi></button>`).join(''); } };
  const choose = () => { const p = $$('.pick'), o = p.hidden; p.hidden = !o; $$('.eb').setAttribute('aria-expanded', o); if (o) p.innerHTML = suggestEmojis(read().title || '', 4).filter(x => x !== e).slice(0, 3).map(x => `<button type="button" data-em="${x}">${x}</button>`).join('') + '<input aria-label="אימוג׳י אחר" placeholder="＋">'; };
  const pickE = x => { e = x; own = true; $$('.pick').hidden = true; $$('.eb').setAttribute('aria-expanded', false); draw(); };
  nm.oninput = draw; $$('.eb').onclick = choose; $$('[data-find]').onclick = () => { own = false; draw(); if ($$('.pick').hidden) choose(); };
  $$('.pick').onclick = ev => { const b = ev.target.closest('[data-em]'); if (b) pickE(b.dataset.em); }; $$('.pick').oninput = ev => { const m = split(ev.target.value.trim() + ' x', ''); if (m.own) pickE(m.e); };
  if (isT) $$('.seg').onclick = ev => { const b = ev.target.closest('[data-l]'); if (b) { lvl = b.dataset.l; draw(); } };
  if (it) $$('.del').onclick = () => { dlg.close(); if (isT) deleteTask(it.id); else deleteHabit(it.id); };
  $$('form').onsubmit = async ev => { ev.preventDefault(); const r = read(); if (!r.title) return; dlg.close(); play('tab');
    if (!isT) return saveHabit(it ? { ...it, name: r.title, emoji: e } : { id: uid(), name: r.title, emoji: e, kind: 'toggle', times: 1, period: 'day', group: '', show: { type: 'daily' }, remind: '', remindEv: '' });
    const title = own ? `${e} ${split(r.title, '').n}` : r.title; if (it) { if (title !== it.title) updateTask(it.id, { title }); if (lvl) setPref('lvl:' + it.id, lvl); return; }
    const t = await addTask({ title, due: r.date || null }); if (String(t.id).startsWith('tmp-')) return; setPref('seen:' + t.id, key()); if (lvl) setPref('lvl:' + t.id, lvl); if (r.time) { const [h, m] = r.time.split(':'), at = fromYmd(r.date || key()); at.setHours(h, m); setTaskReminder(t.id, at); } };
  draw(); if (!it) nm.focus();
}

const TILE = COL.map(c => dots(c, .8)), mins = r => hm(new Date(r.t));
function daySheet(d, from) {
  const raw = dayRows(d), l = []; for (const r of raw) { const p = l.at(-1); if (r.k === 3 && p?.k === 3 && r.c === eco().dig && r.n === p.one) { p.c += r.c; p.q++; p.n = `${p.q} פריטים בתלקיט`; } else l.push({ ...r, q: 1, one: r.n }); } // a reading session is one line
  const n = sum(raw), mx = Math.max(1, ...l.map(r => r.c)), by = [0, 1, 2, 3].map(k => sum(raw.filter(r => r.k === k))), D = fromYmd(d);
  const $$ = sheet(`<div class="hd"><div><small>${relDayLabel(D, day)}, ${dayName(D)} ${longDate(D)}</small><b>${n.toLocaleString('en-US')}</b></div><canvas></canvas>${X}</div>${l.length ? `<div class="run" tabindex="0" role="img" aria-label="מהלך היום">${l.map(r => `<div><b>${r.c}</b><span>${esc(r.e)}</span><i style="height:${Math.round((16 + r.c / mx * 74) / 2) * 2}px;background-image:${TILE[r.k]};background-color:${COL[r.k]}55"></i><small>${mins(r)}</small></div>`).join('')}</div><div class="src">${SRC.map((s, k) => (by[k] ? `<span><i style="background:${COL[k]}"></i>${s} <bdi>${by[k]}</bdi></span>` : '')).join('')}</div><ol>${l.map(r => `<li><time>${mins(r)}</time><span>${esc(r.e)}</span><span>${esc(r.n)}</span><b style="color:${COL[r.k]}">+${r.c}</b></li>`).join('')}</ol>` : `<p class="none">${d === key() ? 'עוד אין מטבעות היום. הקווסט הראשון שיסומן יופיע כאן.' : 'יום של מנוחה. לא נאספו מטבעות.'}</p>`}${from ? '<button class="del" data-b style="color:#8fe6f3">חזרה לסטטיסטיקה</button>' : ''}`, 'המטבעות של היום');
  const p = new QL.Pile($$('.hd canvas'), .65); p.set(n, now()); live = t => p.draw(t); if (n) play('pour'); if (from) $$('[data-b]').onclick = () => stats(d);
}

function stats(sel = key()) {
  const $$ = sheet(`<div class="hd"><div><small>בסך הכול</small><b>${total().toLocaleString('en-US')}</b></div>${X}</div><div class="hh"><h3>הימים שלך</h3><button id="mixb" role="switch" aria-label="סידור הצבעים בשכבות"><canvas width="17" height="17"></canvas><canvas width="17" height="17"></canvas></button></div><div class="wk">${[...'אבגדהוש'].map(x => `<span>${x}</span>`).join('')}</div><canvas id="heat" role="img" aria-label="מפת הימים: צבע לפי סוג הקווסט, צפיפות לפי כמות המטבעות"></canvas><div id="hcap" aria-live="polite"></div><div class="src">${SRC.map((s, k) => `<span><i style="background:${COL[k]}"></i>${s}</span>`).join('')}</div><h3>מה הפינגווין מצא</h3><div class="ins"></div>`, 'סטטיסטיקה', true);
  const pal = COL.map(QL.RGB), c = $$('#heat'), first = addDays(day, -day.getDay() - 28), S = Math.max(18, Math.floor((c.clientWidth / 2 - 18) / 7)), cw = S * 7 + 18, ch = S * 5 + 12, cells = []; c.width = cw; c.height = ch; c.style.aspectRatio = `${cw}/${ch}`;
  for (let i = 0; i < 35; i++) { const d = addDays(first, i); if (d > day) break; const k = ymd(d), l = dayRows(k), n = sum(l), z = { d: k, x: (6 - i % 7) * (S + 3), y: (i / 7 | 0) * (S + 3), w: S, h: S, n }; z.g = QL.sand(z.x, z.y, S, S, n, [0, 1, 2, 3].map(q => sum(l.filter(r => r.k === q)))); cells.push(z); }
  let mix = local.get('mix') || 0, at = -9, t0 = now(), drawn = 0; const x = c.getContext('2d');
  live = t => { const fast = t - at < 1.2 || t - t0 < .8; if (!fast && t - drawn < 1 / 12) return; drawn = t; const im = x.createImageData(cw, ch); cells.forEach(z => QL.drawSand(im, cw, z, pal, { to: mix, q: still ? 1 : cap((t - at - (1 - z.x / cw) * .15) / .95, 0, 1), grow: still ? 1 : cap((t - t0 - (1 - z.x / cw) * .25) / .35, 0, 1), ring: z.d === sel, full: z.n >= 1000, shine: still ? -99 : (t * 16) % 90 - 8 })); x.putImageData(im, 0, 0); };
  const capt = () => { const D = fromYmd(sel), n = sum(dayRows(sel)); $$('#hcap').innerHTML = `<span>${dayName(D)}, ${shortDate(D)}</span><button>לפי שעות</button><b>${n.toLocaleString('en-US')}</b>`; $$('#hcap button').onclick = () => daySheet(sel, true); };
  c.onclick = e => { const r = c.getBoundingClientRect(), X0 = (e.clientX - r.left) / r.width * cw, Y = (e.clientY - r.top) / r.height * ch, z = cells.find(q => X0 >= q.x && X0 <= q.x + S + 2 && Y >= q.y && Y <= q.y + S + 2); if (z) { sel = z.d; drawn = 0; capt(); } };
  const b = $$('#mixb'), ui = () => b.setAttribute('aria-checked', !!mix); b.querySelectorAll('canvas').forEach((k, i) => { const g = k.getContext('2d'), im = g.createImageData(17, 17); QL.drawSand(im, 17, { x: 0, y: 0, w: 17, h: 17, g: QL.sand(0, 0, 17, 17, 900, [250, 250, 250, 150]) }, pal, { to: i, q: 1 }); g.putImageData(im, 0, 0); }); b.onclick = () => { mix = mix ? 0 : 1; at = now(); local.set('mix', mix); play('sand'); ui(); }; ui(); capt();
  const r = QL.insights(Array.from({ length: 100 }, (_, i) => dayRows(ymd(addDays(day, -i))).map(q => { const d = new Date(q.t); return { k: q.k, e: q.e, n: q.n, c: q.c, m: d.getHours() * 60 + d.getMinutes() }; })), i => addDays(day, -i).getDay()), A = dots('#ffd84d', .85), B = dots('#5b8def', .55);
  $$('.ins').innerHTML = r.need ? `<p style="margin:0">${r.need === 1 ? 'עוד יום אחד' : `עוד ${r.need} ימים`} של שימוש, ויהיה כאן משהו שאפשר לסמוך עליו.</p>` : r.list.slice(0, 3).map(i => { const m = Math.max(...i.bars, .001); return `<div class="in1"><span class="ie">${esc(i.e)}</span><div><b>${esc(i.t)}</b><p>${esc(i.tip)}</p></div><div class="ib" aria-hidden="true">${i.bars.map((v, j) => `<span><i style="height:${Math.max(4, Math.round(v / m * 22) * 2)}px;background-image:${i.hi.includes(j) ? A : B}"></i>${i.lab[j]}</span>`).join('')}</div></div>`; }).join('') || '<p style="margin:0">הכול יציב. כשמשהו ישתנה, זה יופיע כאן.</p>';
}

function settings() {
  const E = eco(), where = { live: `מחובר: ${esc(state.profile?.email || auth.email || '')}`, away: 'החיבור לגוגל פג', demo: 'נתונים לדוגמה, בלי חיבור לגוגל' }[state.mode];
  const $$ = sheet(`<div class="hd"><h2>הגדרות</h2>${X}</div><p>${where}</p>${state.mode === 'live' ? '' : '<button class="big" data-c>חיבור לגוגל</button>'}<h3>צליל</h3><input type="range" min="0" max="1" step=".05" value="${sound.v}" aria-label="עוצמת הצליל"><h3>כמה מטבעות</h3><div class="f">${Object.entries(ECO_TEXT).map(([k, n]) => `<label for="e-${k}">${n}</label><input type="number" inputmode="numeric" min="0" max="5000" step="5" id="e-${k}" value="${E[k]}">`).join('')}</div><p><small>שינוי כאן משפיע על סימונים חדשים. מה שכבר נאסף נשאר.</small></p><button class="del" data-r style="color:#8fe6f3">חזרה לערכים שבחרת במעבדה</button><p><small>גרסה ${APP_VERSION}${{ ok: ' · המטבעות מגובים בגיליון', error: ' · הגיבוי לגיליון לא הצליח, ננסה שוב' }[L.sync] || ''}</small></p>`, 'הגדרות');
  if ($$('[data-c]')) $$('[data-c]').onclick = () => { dlg.close(); connect(); }; $$('[type=range]').oninput = e => { sound.v = +e.target.value; local.set('vol', sound.v); }; $$('[type=range]').onchange = () => play('clink');
  $$('.f').onchange = e => { const v = Math.round(+e.target.value), k = e.target.id.slice(2); if (e.target.value === '' || !(v >= 0 && v <= 5000)) { e.target.value = eco()[k]; return; } setPref('eco', { ...pref('eco', {}), [k]: v }); }; $$('[data-r]').onclick = () => { setPref('eco', {}); settings(); };
}

/* ---------- time ---------- */
let shown = 0, carry = 0; function land() { const v = sum(dayRows(key())) - flying(); if (v !== pile.amount) { const up = pile.set(Math.max(0, v), now(), booting); if (up && !booting) play('stage'); } }
let booting = true, prev = performance.now(), acc = 1, seen = true; new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe($('#hero'));
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000), t = now(); prev = ms; if (!still) { spin += dt * .55; sky += dt * 2; } acc += dt; const tick = acc >= 1 / 12; if (tick) acc = 0;
  if (splash(ms)) return; live?.(t); if (dlg.open && !flying()) return;
  if (tick || t - W.at < .4) drawBar($('#tabs canvas'), tab, t);
  if (seen) { const h = $('#hero'); if (tick) QL.drawScene($('#sky'), LOOK, sky, { cssW: h.clientWidth, cssH: h.clientHeight, ground: .8, calmTo: .5 }); spinCoin($('#tc'), spin, 27); pile.draw(t); }
  drawFx(dt, land); const goal = pile.amount; if (shown !== goal) { const d = goal - shown; carry += Math.max(1, Math.abs(d) * dt * 2.2); const i = Math.floor(carry); carry -= i; shown += Math.sign(d) * Math.min(Math.abs(d), i); $('#cnt').style.transform = shown === goal ? '' : `translateY(${Math.floor(t * 16) % 2 ? -3 : 0}px)`; }
  if (tick || shown !== goal) { const a = shown.toLocaleString('en-US'), b = (total() - sum(dayRows(key())) + shown).toLocaleString('en-US'); if ($('#cnt').textContent !== a) $('#cnt').textContent = a; if ($('#total').textContent !== b) $('#total').textContent = b; }
}
let sp0 = 0, spEnd = 0; function splash(ms) { const c = $('#splash'); if (!c) return false; sp0 ||= ms; if (still) { c.remove(); return false; } const t = (ms - sp0) / 1000; if (t < 2.5) { QL.splash(c, t * 1.5, { look: 'dither', px: 2, dither: 'blue', check: true, more: true, gap: 8 }); return true; } if (!spEnd) { spEnd = ms; c.classList.add('out'); } if (ms - spEnd > 300) c.remove(); return false; }
$('#splash').onclick = () => { if (sp0) sp0 = performance.now() - 2600; };

async function load() { ready = loadHabits().finally(() => { ready = null; }); await Promise.all([ready, sync()]); reconcile(); digest().catch(() => {}); }
async function boot() {
  sound.v = local.get('vol') ?? .5; document.fonts?.load('700 8px Silkscreen', 'QUEST LIFE').catch(() => {}); document.fonts?.load("60px 'Jersey 10'", '+1').catch(() => {});
  let raf = 0; subscribe(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }); state.day = day; requestAnimationFrame(frame);
  if (back?.error && back.error !== 'state_mismatch') console.warn('google', back.error);
  weather().then(w => { wx = w; light(); }).catch(() => {});
  const first = init(); open(); if (state.mode !== 'away' && state.mode !== 'demo' && !local.get('start')) local.set('start', key()); await first;
  if (demo()) (await import('./sample.js')).fill(day, L, H); await load(); render(); booting = false; shown = pile.amount;
}
let hiddenAt = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); sync(); return; } turn(); if (booting) return; digest().catch(() => {}); if (Date.now() - hiddenAt < 60000) return; if (state.mode !== 'demo' && auth.shouldSilentRefresh()) return auth.login({ silent: true }); refresh().then(load); weather().then(w => { wx = w; light(); }).catch(() => {}); });
function turn() { const d = gday(); if (ymd(d) !== key()) { day = d; state.day = d; shown = 0; pile.set(0, 0, true); refresh().then(load); } }
setInterval(() => { if (document.hidden || booting) return; turn(); if (!dlg.open) render(); if (tab === 0 && !W.hid) collect(); }, 30000);
