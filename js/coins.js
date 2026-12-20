// What things are worth. Pure rules, no storage and no screen.
import { startOfDay, ymd, addDays, fromYmd } from './util.js';
import { suggestEmojis } from './emoji.js';

export const ECO = { easy: 10, base: 25, hard: 60, evHalf: 10, evMax: 150, month: 50, week: 100, day: 200, rep: 100, repMax: 300, dig: 5, digEnd: 250 };
export const ECO_GROUPS = [['רמות קושי', ['easy', 'base', 'hard']], ['אירועים', ['evHalf', 'evMax']], ['בונוסים לטקסים', ['month', 'week', 'day', 'rep', 'repMax']], ['תלקיט', ['dig', 'digEnd']]];
export const ECO_TEXT = {
  easy: 'קווסט קל', base: 'קווסט רגיל', hard: 'קווסט קשה', evHalf: 'לכל חצי שעה נוספת', evMax: 'תקרה לאירוע אחד',
  month: 'שוב באותו חודש, %', week: 'שוב באותו שבוע, %', day: 'גם אתמול, %', rep: 'כל חזרה באותו יום, %', repMax: 'תקרת בונוס חזרות, %', dig: 'פריט בתלקיט', digEnd: 'סיום תלקיט',
};

// a new day starts at 03:00, so a late night still belongs to the day before
export const gday = (now = new Date()) => startOfDay(new Date(now.getTime() - 3 * 36e5));

// how close the previous mark was: yesterday, this week (from Sunday), this month
export function tier(last, d) {
  if (!last) return 'none';
  if (ymd(last) === ymd(addDays(d, -1))) return 'day';
  if (last >= addDays(d, -d.getDay())) return 'week';
  return last.getMonth() === d.getMonth() && last.getFullYear() === d.getFullYear() ? 'month' : 'none';
}
export const habitCoins = (eco, t, n, lvl = 'base') => Math.round(eco[lvl] * (1 + (t === 'none' ? 0 : eco[t]) / 100 + Math.min(eco.repMax, eco.rep * (n - 1)) / 100));
export const eventCoins = (eco, ev) => Math.min(eco.evMax, eco.base + eco.evHalf * Math.max(0, Math.round((ev.end - ev.start) / 18e5) - 1));
// the calendar has no difficulty field: length decides, through the same coins
export const eventLevel = (eco, ev) => { const c = eventCoins(eco, ev); return c >= eco.hard ? 'hard' : c > eco.base ? 'base' : 'easy'; };
// how many times a streak of R days was completed, day len-1 first; ok: one miss in the middle is forgiven
export function runs(done, len, R, ok) { let c = 0, q = 0, miss = 0; for (let i = len - 1; i >= 0; i--) { if (done(i)) q++; else if (ok && !miss && q) { miss = 1; q++; } else { q = 0; miss = 0; } if (q === R) { c++; q = 0; miss = 0; } } return c; }
export const LEVELS = { easy: 'קל', base: 'רגיל', hard: 'קשה' };
export const lastMark = (log, id, before) => {
  const b = ymd(before); let best = null;
  for (const k in log) if (log[k] && k.endsWith('|' + id)) { const d = k.slice(0, 10); if (d < b && (!best || d > best)) best = d; }
  return best && fromYmd(best);
};

// a first guess at how hard a task is, from its name; the person can always change it
const HARD = /דרכון|ביטוח|משכנתא|מס הכנסה|ביטוח לאומי|מע["״]?מ|דו["״]?ח|להגיש|הגשה|חוזה|פורטפוליו|מצגת|הצעת מחיר|לכתוב|לתקן|להרכיב|לצבוע|רשיון|רישיון|בנק|עורך דין|רואה חשבון|רופא|טסט|לעצב|לבנות|להכין שיעור|לארגן|לסיים/;
const EASY = /לשלוח|להתקשר|לחזור ל|לקנות|להשקות|לזרוק|להחזיר|לשאול|לאשר|להדפיס|לאסוף|להזמין|לענות|הודעה|וואטסאפ|לשלם|להטעין/;
export const guess = title => (HARD.test(title) ? 'hard' : EASY.test(title) ? 'easy' : 'base');

// "🎬 סרט" → its own emoji and the rest; otherwise a fitting one
const LEAD = /^\s*(\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\uFE0F|\u200D\p{Extended_Pictographic})*)\s*/u;
export function split(title, fallback) {
  const m = String(title).match(LEAD);
  if (m) return { e: m[1], n: title.slice(m[0].length) || title, own: true };
  const s = suggestEmojis(title, 1)[0];
  return { e: s === '✅' ? fallback : s, n: title, own: false };
}
