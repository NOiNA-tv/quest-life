// The major Jewish holidays, as in Israel, worked out from the Hebrew calendar: no calendar of other faiths, and no fast but Yom Kippur.
// Each is an all-day event of Journey's own, outside every Google calendar.
export const HOLIDAYS = [ // [Hebrew month, first day, days, title]
  [['Tishri'], 1, 2, '🍎 ראש השנה'], [['Tishri'], 10, 1, '🕊️ יום כיפור'], [['Tishri'], 15, 7, '🌿 סוכות'], [['Tishri'], 22, 1, '📜 שמחת תורה'],
  [['Kislev'], 25, 8, '🕎 חנוכה'], [['Adar', 'Adar II'], 14, 1, '🎭 פורים'], [['Nisan'], 15, 7, '🍷 פסח'], [['Sivan'], 6, 1, '🌾 שבועות'],
];
let F; const heb = d => { try { F = F || new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric' }); const p = {}; for (const x of F.formatToParts(d)) p[x.type] = x.value; return p; } catch { return {}; } };

export function holidays(from, to) {
  const out = [], d = new Date(from.getFullYear(), from.getMonth(), from.getDate() - 8, 12); // from a week before, for one that is under way
  for (; d < to; d.setDate(d.getDate() + 1)) {
    const p = heb(d), h = HOLIDAYS.find(([m, n]) => m.includes(p.month) && +p.day === n); if (!h) continue;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate()), end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + h[2]);
    if (end <= from) continue;
    out.push({ id: 'hol-' + start.getFullYear() + '-' + (start.getMonth() + 1) + '-' + start.getDate(), calId: 'ql:holidays', title: h[3], start, end, allDay: true,
      location: '', description: '', htmlLink: '', reminder: null, reminders: [], reminderIsDefault: false, snoozeFor: null, contactRef: null, taskRef: null, habitRef: null,
      attachments: [], guests: [], canEdit: false, birthday: false, holiday: true, meet: '' });
  }
  return out;
}
