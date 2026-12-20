// Sample days for someone who hasn't connected yet. In memory only, never saved.
import { addDays, ymd } from './util.js';
export function fill(day, L, H) {
  let q = 77; const R = () => (q = q * 16807 % 2147483647) / 2147483647;
  const T = [['🧾', 'חשבונית ללקוח'], ['📦', 'לאסוף חבילה'], ['🪴', 'להשקות עציצים'], ['🎁', 'מתנה לאמא']], E = [['🎓', 'שיעור מושן'], ['🏃', 'ריצה בפארק'], ['🎬', 'סקירת סטוריבורד']], hs = H.list.filter(h => h.sign !== 'neg').slice(0, 7);
  H.log = {}; for (let i = 45; i > 0; i--) { const d = addDays(day, -i), k = ymd(d), v = .2 + R() * .8, put = (kind, e, n, c, h) => { const t = new Date(d); t.setHours(h, R() * 60); const id = `s${i}-${Object.keys(L.rows).length}`; L.rows[id] = { id, day: k, t: +t, k: kind, e, n, c, x: 0, u: 1 }; };
    if (i % 11 === 5) continue; hs.forEach((h, j) => { if (R() < v * (1 - j * .1)) { H.log[`${k}|${h.id}`] = 1; put(1, h.emoji, h.name, [25, 38, 50, 75][R() * 4 | 0], 7 + j * 2); } });
    E.forEach(([e, n]) => R() < v * .5 && put(0, e, n, 45, 12 + R() * 8)); T.forEach(([e, n]) => R() < v * .6 && put(2, e, n, R() > .8 ? 60 : 25, 9 + R() * 9)); if (R() > .6) put(3, '📰', 'פריט בתלקיט', 60, 21); }
}
