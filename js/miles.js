// Milestones: small bonuses for how the quests add up. Each one is a row in the coin ledger (kind 5), so it pays once and syncs.
// Those that follow from the marks are worked out again for the last three days, so undoing a mark takes back what it brought;
// those that happen at a moment remember the row that set them off, and go when it goes.
import { ymd, fromYmd, addDays } from './util.js';
import { L, put, drop, has, ever, pref, setPref, dayRows, sum, total } from './ledger.js';
import { shields, covers } from './shop.js';

export const GROUPS = { day: 'ביום אחד', run: 'רצף והתמדה', time: 'תזמון וחזרה', road: 'לאורך הדרך' };
// name, what it takes, how it shows (toast, or full / sky when it may take the whole screen), coins, medal, group
export const MILE = Object.fromEntries(Object.entries({
  light: ['First Light', 'הקווסט הראשון של היום', '', 10, 'round', 'sun', 'gold', 'day'],
  trick: ['Hat Trick', 'קווסט אחד מכל טאב באותו יום', '', 30, 'hex', 'trio', 'cyan', 'day'],
  combo: ['Combo', 'שלושה קווסטים תוך חצי שעה', '', 25, 'star', 'bolt', 'pink', 'day'],
  ten: ['Perfect Ten', 'עשרה טקסים ביום אחד', 'full', 75, 'star', 'ten', 'gold', 'day'],
  house: ['Full House', 'כל הטקסים סומנו היום, חוץ מהתקופתיים שעוד לא הגיע זמנם', 'full', 100, 'shield', 'house', 'gold', 'day'],
  bounty: ['Bounty Hunter', 'לא נשארה משימה פתוחה להיום, אחרי שלוש שנסגרו', 'full', 100, 'hex', 'target', 'cyan', 'day'],
  best: ['Personal Best', 'שיא יומי חדש', 'sky', 50, 'star', 'star', 'gold', 'day'],
  over: ['Bonus Stage', 'טקס אחד יותר ממה שתוכנן בבוקר', 'full', 75, 'star', 'arrow', 'gold', 'day'],
  legend: ['Legendary', 'אלף מטבעות מקווסטים ביום אחד', 'sky', 200, 'gem', 'crown', 'gold', 'day'],
  triple: ['Triple', 'אותו טקס בשלושה ימים באותו שבוע', '', 20, 'round', 'week', 'green', 'run'],
  roll: ['On a Roll', 'אותו טקס שלושה ימים ברצף', '', 50, 'shield', 'steps', 'bronze', 'run'],
  week: ['Week Warrior', 'אותו טקס שבעה ימים, ומותר לפספס אחד', 'full', 150, 'shield', 'flame', 'pink', 'run'],
  suns: ['Seven Suns', 'שבעה ימים שבכל אחד מהם קרה משהו, ומותר לפספס אחד', 'full', 70, 'round', 'seven', 'gold', 'run'],
  duo: ['Dynamic Duo', 'אותם שני טקסים יחד בחמישה ימים מתוך שבעה', '', 60, 'hex', 'rings', 'pink', 'run'],
  master: ['Mastery', 'אותו טקס ב־30, 100 או 365 ימים, והבונוס גדל ל־100 ול־300', 'full', 50, 'gem', 'laurel', 'violet', 'run'],
  dot: ['On the Dot', 'משימה שנסגרה עד חצי שעה מהתזכורת שלה', '', 20, 'round', 'clock', 'cyan', 'time'],
  timing: ['Perfect Timing', 'טקס תקופתי שסומן עד יומיים מהזמן שלו', '', 40, 'round', 'battery', 'green', 'time'],
  charged: ['All Charged', 'אף טקס תקופתי לא מחכה, כשיש לפחות שלושה', '', 50, 'hex', 'battery', 'gold', 'time'],
  back: ['Welcome Back', 'חזרה לטקס אחרי יותר משבועיים', '', 40, 'round', 'heart', 'green', 'time'],
  respawn: ['Respawn', 'שלושה קווסטים ביום אחד, אחרי יומיים ריקים או יותר', '', 40, 'shield', 'respawn', 'violet', 'time'],
  ghost: ['Ghostbuster', 'משימה שחיכתה שלושה שבועות או יותר', '', 60, 'round', 'ghost', 'silver', 'time'],
  arch: ['Archaeologist', 'משימה שחיכתה תשעה שבועות, עד שהפכה לחורבה, ונסגרה', 'full', 120, 'gem', 'dig', 'bronze', 'time'],
  storm: ['Storm Rider', 'אירוע עם מיקום ביום גשום', 'sky', 30, 'shield', 'storm', 'cyan', 'time'],
  boss: ['Boss Rush', 'שלושה קווסטים קשים באותו שבוע', 'full', 60, 'hex', 'boss', 'pink', 'road'],
  balance: ['Balance', 'שבוע שבו כל טאב הביא לפחות חמישית', '', 100, 'round', 'scale', 'green', 'road'],
  level: ['Level Up', 'השבוע הכי טוב עד עכשיו', 'sky', 80, 'star', 'arrow', 'cyan', 'road'],
  page: ['Page Turner', 'התלקיט השבועי נקרא עד הסוף', '', 0, 'hex', 'book', 'bronze', 'road'],
  vault: ['Vault', 'סכום כולל עגול: 10, 25, 50 או 100 אלף, ומעלה', 'full', 0, 'gem', 'vault', 'cyan', 'road'],
  guard: ['Guardian', 'מגן רצף שהציל שבוע', '', 0, 'shield', 'star', 'cyan', 'road'],
  treat: ['Treat Yourself', 'פרס מהמציאות שנקנה בחנות', '', 0, 'gem', 'bag', 'pink', 'road'],
}).map(([k, [n, d, how, c, frame, sym, ramp, g]]) => [k, { k, n, d, how, c, frame, sym, ramp, g }]));
const DERIVED = new Set(['light', 'trick', 'combo', 'ten', 'best', 'legend', 'triple', 'roll', 'week', 'suns', 'duo', 'respawn', 'boss']);
const MOMENT = new Set(['house', 'bounty', 'dot', 'timing', 'charged', 'back', 'ghost', 'arch', 'storm', 'page', 'guard', 'treat']);
export const VAULTS = [10000, 25000, 50000, 100000, 250000, 500000, 1e6], MASTER = { 30: 50, 100: 100, 365: 300 };
const id = (key, d, s = '') => `m|${key}|${d}|${s}`, part = r => { const [, key, d, ...s] = r.id.split('|'); return { key, d, s: s.join('|') }; };
export const keyOf = r => part(r).key, medals = () => Object.values(L.rows).filter(r => r.k === 5 && !r.x);
export const off = k => pref('mileOff', []).includes(k), flip = k => setPref('mileOff', off(k) ? pref('mileOff', []).filter(x => x !== k) : [...pref('mileOff', []), k]);

/* ---------- reading the days ---------- */
const quests = d => dayRows(d).filter(r => r.k < 4), subOf = r => (r.id.startsWith('h|') ? r.id.split('|')[2] : r.n), back = (d, i) => ymd(addDays(d, -i));
const did = (s, k) => dayRows(k).some(r => r.k === 1 && subOf(r) === s);
const within = (key, s, d) => { const a = back(d, 6), b = ymd(d); return medals().some(r => { const p = part(r); return p.key === key && (s == null || p.s === s) && r.day >= a && r.day < b; }); }; // got it in the six days before
const warrior = (s, d, c) => { const ok = i => did(s, back(d, i)) || c?.has(back(d, i)); let miss = 0; for (let i = 1; i < 6; i++) if (!ok(i)) miss++; return did(s, ymd(d)) && ok(6) && miss < 2; };

// a shield is spent only when the day it covers really completes a week
export function guard(day) {
  const out = [], today = ymd(day);
  for (const { r, s } of shields()) { if (!s.h || (s.d && s.at !== today)) continue; const c = new Set(shields().filter(x => x.r.id !== r.id && x.s.h === s.h && x.s.d).map(x => x.s.d)); let d = '';
    for (let j = 0; j < 3 && !d; j++) { const e = addDays(day, -j); if (!did(s.h, ymd(e)) || warrior(s.h, e, c) || within('week', s.h, e)) continue; for (let i = 1; i < 6 && !d; i++) { const k = back(e, i); if (!did(s.h, k) && !c.has(k) && warrior(s.h, e, new Set([...c, k]))) d = k; } }
    if (d === (s.d || '')) continue; setPref('sh:' + r.id, { ...s, d, at: d ? today : '' }); if (d && !s.d) out.push({ id: r.id, n: s.n, d }); }
  return out;
}

/* ---------- what a day has earned ---------- */
function derive(d, env) { // → [[key, subject, label]]
  const k = ymd(d), q = quests(k), out = []; if (!q.length) return out; const add = (key, s = '', label = '') => { if (!off(key)) out.push([key, s, label]); };
  const rit = new Map(); q.forEach(r => { if (r.k === 1) rit.set(subOf(r), r.n); }); const first = key => [...rit].sort((a, b) => has(id(key, k, b[0])) - has(id(key, k, a[0]))), noon = +fromYmd(k) + 12 * 36e5; // one already given stays the one
  add('light'); if (new Set(q.map(r => r.k).filter(x => x < 3)).size === 3) add('trick'); if (rit.size >= 10) add('ten');
  const ts = q.filter(r => (r.k === 1 || r.k === 2) && r.t !== noon).map(r => r.t).sort((a, b) => a - b); if (ts.some((t, i) => ts[i + 2] - t <= 18e5)) add('combo');
  const roll = first('roll').find(([s]) => did(s, back(d, 1)) && did(s, back(d, 2)) && !within('roll', s, d)); if (roll) add('roll', ...roll);
  const cov = covers(), week = first('week').find(([s]) => warrior(s, d, cov.get(s)) && !within('week', s, d)); if (week) add('week', ...week);
  const sunday = ymd(addDays(d, -d.getDay())), inWeek = key => medals().some(r => keyOf(r) === key && r.day >= sunday && r.day < k), wk = Array.from({ length: d.getDay() + 1 }, (_, i) => back(d, i));
  const tri = first('triple').find(([s]) => s !== roll?.[0] && wk.filter(x => did(s, x)).length >= 3 && !medals().some(r => keyOf(r) === 'triple' && part(r).s === s && r.day >= sunday && r.day < k)); if (tri) add('triple', ...tri);
  if (!within('duo', null, d)) { const l = [...rit], at = l.map(([s]) => Array.from({ length: 7 }, (_, i) => did(s, back(d, i)))); let hit = null; for (let a = 0; a < l.length && !hit; a++) for (let b = a + 1; b < l.length && !hit; b++) if (at[a].filter((v, i) => v && at[b][i]).length >= 5) hit = [a, b]; if (hit) add('duo', '', `${l[hit[0]][1]} + ${l[hit[1]][1]}`); }
  const mine = sum(q), before = new Map(); for (const r of Object.values(L.rows)) if (!r.x && r.k < 4 && r.day < k) before.set(r.day, (before.get(r.day) || 0) + r.c);
  if (before.size >= 7 && mine > Math.max(...before.values())) add('best'); if (mine >= 1000) add('legend');
  if (before.has(back(d, 6)) && [1, 2, 3, 4, 5].filter(i => !before.has(back(d, i))).length < 2 && !within('suns', null, d)) add('suns');
  if (before.size && !before.has(back(d, 1)) && !before.has(back(d, 2)) && q.length >= 3) add('respawn');
  if (q.some(env.hard) && wk.flatMap(quests).filter(env.hard).length >= 3 && !inWeek('boss')) add('boss');
  return out;
}
const give = (key, d, s, label, c = MILE[key].c, at = d) => ({ m: MILE[key], label, r: put({ id: id(key, at, s), day: d, k: 5, e: '🏅', n: label ? `${MILE[key].n} · ${label}` : MILE[key].n, c, ...(d === ymd(new Date(Date.now() - 108e5)) ? {} : { t: +fromYmd(d) + 20 * 36e5 }) }) });

export function check(d, env) { // brings one day's medals in line with its marks; → what is new
  const k = ymd(d), want = derive(d, env), ids = new Set(want.map(([key, s]) => id(key, k, s))), out = [];
  for (const r of medals()) { if (r.day !== k) continue; const p = part(r); if (off(p.key)) continue; if (DERIVED.has(p.key) ? !ids.has(r.id) : MOMENT.has(p.key) ? !has(p.s) || (p.key === 'guard' && !pref('sh:' + p.s, {}).d) : p.key === 'master' ? env.days(p.s.split('|')[0]) < +p.s.split('|')[1] : p.key === 'vault' ? total() < +p.s : false) drop(r.id); }
  for (const [key, s, label] of want) if (!has(id(key, k, s))) out.push(give(key, k, s, label));
  return out;
}
const seen = s => medals().concat(Object.values(L.rows).filter(r => r.k === 5 && r.x && r.c === 0)).some(r => { const p = part(r); return p.key === 'master' && p.s === s; });
export function long(day, env, begin) { // the ones that look further back, once each
  const k = ymd(day), out = [];
  if (!off('master')) for (const h of env.rituals()) { const n = env.days(h.id); for (const m in MASTER) { const s = `${h.id}|${m}`; if (n >= m && !seen(s)) { const g = give('master', k, s, `${h.name}, ${m} ימים`, begin ? 0 : MASTER[m]); if (begin) drop(g.r.id); else out.push(g); } } } // what was reached before the game began is noted, not paid
  if (!off('vault')) for (const v of VAULTS) if (total() >= v && !medals().some(r => keyOf(r) === 'vault' && part(r).s === String(v))) out.push(give('vault', k, String(v), v.toLocaleString('en-US')));
  const ws = addDays(day, -day.getDay() - 7), w = ymd(ws), of = a => Array.from({ length: 7 }, (_, i) => quests(ymd(addDays(a, i)))).flat(), l = of(ws), n = sum(l); if (w < env.start || !n) return out;
  if (!off('balance') && !ever(id('balance', w)) && n >= 200 && [0, 1, 2].every(x => sum(l.filter(r => r.k === x)) >= n / 5)) out.push(give('balance', k, '', '', undefined, w));
  if (!off('level') && !ever(id('level', w))) { const old = []; for (let i = 1; i < 60; i++) { const v = sum(of(addDays(ws, -7 * i))); if (v) old.push(v); } if (old.length >= 2 && n > Math.max(...old)) out.push(give('level', k, '', '', undefined, w)); }
  return out;
}
export function moment(key, trigger, d, label = '') { // something that just happened, and the row behind it
  if (off(key) || has(id(key, d, trigger)) || !has(trigger)) return []; const daily = ['house', 'bounty', 'storm', 'over'].includes(key); if (daily && medals().some(r => keyOf(r) === key && r.day === d)) return [];
  if (key === 'charged' && within('charged', null, addDays(fromYmd(d), 1))) return []; return [give(key, d, trigger, label)];
}
export const revoke = (key, d) => medals().reduce((n, r) => n + (keyOf(r) === key && r.day === d ? drop(r.id) : 0), 0); // it no longer holds; → its coins
export const counts = () => { const m = new Map(); medals().forEach(r => { const k = keyOf(r); m.set(k, (m.get(k) || 0) + 1); }); return m; };
export const nextMaster = env => { let best = null; for (const h of env.rituals()) { const n = env.days(h.id), m = Object.keys(MASTER).map(Number).find(x => x > n); if (m && (!best || n / m > best.n / best.m)) best = { h, n, m }; } return best; };
