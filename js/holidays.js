// Jewish and Israeli days, as in Israel (and Valentine's), worked out from the Hebrew calendar: no calendar of other faiths, and no fast but Yom Kippur.
// Each is an all-day event of Journey's own, outside every Google calendar.
export const HOLIDAYS = [ // [Hebrew month, first day, days, title]
  [['Tishri'], 1, 2, '🍎 ראש השנה'], [['Tishri'], 10, 1, '🕊️ יום כיפור'], [['Tishri'], 15, 7, '🌿 סוכות'], [['Tishri'], 22, 1, '📜 שמחת תורה'],
  [['Kislev'], 25, 8, '🕎 חנוכה'], [['Shevat'], 15, 1, '🌳 ט״ו בשבט'], [['Adar', 'Adar II'], 14, 1, '🎭 פורים'], [['Nisan'], 15, 7, '🍷 פסח'],
  [['Iyar'], 18, 1, '🔥 ל״ג בעומר'], [['Sivan'], 6, 1, '🌾 שבועות'], [['Av'], 15, 1, '💞 ט״ו באב'],
];
let F; const heb = d => { try { F = F || new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }); const p = {}; for (const x of F.formatToParts(d)) p[x.type] = x.value; return p; } catch { return {}; } };

export function holidays(from, to) {
  const out = [], d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - 8, 12); // from a week before, for one that is under way
  const add = (start, n, title) => { const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + n); if (end <= from || start >= to) return;
    out.push({ id: 'hol-' + start.getFullYear() + '-' + (start.getMonth() + 1) + '-' + start.getDate() + '-' + title.length, calId: 'ql:holidays', title, start, end, allDay: true,
      location: '', description: '', htmlLink: '', reminder: null, reminders: [], reminderIsDefault: false, snoozeFor: null, contactRef: null, taskRef: null, habitRef: null,
      attachments: [], guests: [], canEdit: false, birthday: false, holiday: true, meet: '' }); };
  for (; d < to; d.setDate(d.getDate() + 1)) {
    const p = heb(d), n = +p.day, w = d.getDay(), h = HOLIDAYS.find(([m, k]) => m.includes(p.month) && n === k), at = k => new Date(d.getFullYear(), d.getMonth(), d.getDate() + k);
    if (h) add(at(0), h[2], h[3]);
    if (p.month === 'Nisan' && n === 27) add(at(w === 5 ? -1 : w === 0 ? 1 : 0), 1, '🕯️ יום השואה'); /* kept off Friday and Saturday night */
    if (p.month === 'Iyar' && n === 4) { const k = w === 5 ? -2 : w === 4 ? -1 : w === 0 ? 1 : 0; add(at(k), 1, '🌺 יום הזיכרון'); add(at(k + 1), 1, '🇮🇱 יום העצמאות'); }
    if (d.getMonth() === 1 && d.getDate() === 14) add(at(0), 1, '💘 ולנטיינס');
  }
  return out;
}
