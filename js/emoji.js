import { GROUPS } from './emojis.js';

import { BANK } from './emobank.js';

// Picks fitting emojis for a quest name (Hebrew + a little English). First match is the default.
// a key counts at the start of a word (one or two Hebrew prefix letters are fine); very short keys, and keys ending in =, must be the whole word
const words = new Map(), word = k => { if (!words.has(k)) { const w = k.endsWith('=') || k.length < 4; words.set(k, new RegExp(`(^|[\\s־-])[ולהבמשכ]{0,2}${k.replace(/=$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${w ? '(?=$|[\\s־,.-])' : ''}`)); } return words.get(k); };
const norm = s => String(s || '').normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\u00a0]/g, c => c === '\u00a0' ? ' ' : '').toLowerCase().replace(/["'״׳]/g, '').trim();

// Hebrew words compared without their small letters in front (ו, ה, ב, ל, מ, ש, כ) and their endings
const clean = w => w.replace(/[ךםןףץ]/g, c => 'כמנפצ'['ךםןףץ'.indexOf(c)]);
const toks = s => norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1).map(clean);
const KNOWN = new Set(GROUPS.flatMap(g => g[2]).flatMap(x => toks(x[1]))); // a word the list knows is whole: the כ of כלב is not a small letter
const forms = new Map(), formsOf = w => { if (!forms.has(w)) { const f = new Set([w]); if (!KNOWN.has(w)) for (const m of [1, 2]) if (w.length - m > 1 && /^[והבלמשכ]+$/.test(w.slice(0, m))) f.add(w.slice(m)); for (const x of [...f]) { const t = x.replace(/(יימ|ימ|ות|ית|ה|ת|י)$/, ''); if (t.length > 2) f.add(t); } forms.set(w, f); } return forms.get(w); };
const bones = w => w.replace(/[וי]/g, ''); // לצלם and צילום share צלמ
const ALL = GROUPS.flatMap(g => g[2]).map(([e, k]) => [e, toks(k)]);
const near = (a, k) => { if (a === k) return 4; const A = formsOf(a), K = formsOf(k); for (const x of A) if (K.has(x)) return 3; for (const x of A) if (bones(x).length > 2) for (const y of K) if (bones(x) === bones(y)) return 2; return 0; };
const STOP = new Set(toks('את של על עם אל זה לא כל עוד יש אין או גם אני לי מה לעשות להכין חדש חדשה היום מחר הערב בוקר ערב אחד בית'));

// only emojis that really fit the name, best first
const seen = new Map();
export function matchEmojis(name, n = 8) {
  const key = norm(name); let l = seen.get(key);
  if (!l) {
    const pts = new Map(), add = (e, p) => pts.set(e, (pts.get(e) || 0) + p), t = toks(name).filter(w => !STOP.has(w));
    for (const [keys, emojis] of BANK) { let best = 0; for (const k of keys) { const kk = norm(k); if (kk && word(kk).test(key)) best = Math.max(best, kk.length); } if (best) emojis.forEach((e, i) => add(e, 5 + best / 10 - i * 1.5)); }
    const bar = pts.size ? 2.9 : 1.9; // once the word bank knows the name, only close words from the drawer join in
    for (const [e, ks] of ALL) { let p = 0; for (const w of t) { let m = 0; ks.forEach((k, i) => { m = Math.max(m, near(w, k) - i * .1); }); p += m; } if (p > bar) add(e, p); }
    l = [...pts].sort((a, b) => b[1] - a[1]).map(x => x[0]); if (seen.size > 600) seen.clear(); seen.set(key, l);
  }
  return l.slice(0, n);
}
// the drawer's search: also finds by the beginning of a word
export function findEmojis(q) {
  const t = toks(q); if (!t.length) return [];
  return ALL.map(([e, ks]) => [e, Math.min(...t.map(w => Math.max(0, ...ks.map(k => near(w, k) || ([...formsOf(w)].some(f => f.length > 1 && k.startsWith(f)) ? 1 : 0)))))]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
// up to `n` suggestions, filled up with general ones
export const suggestEmojis = (name, n = 3) => [...new Set([...matchEmojis(name, n), '✅', '⭐', '🔁', '🎯', '💡'])].slice(0, n);

// compare emojis loosely (with/without the variation selector, skin tones)
export const emojiKey = e => String(e || '').replace(/[︎️]|\u{1F3FB}|\u{1F3FC}|\u{1F3FD}|\u{1F3FE}|\u{1F3FF}/gu, '');
export const textHasEmoji = (text, e) => !!e && emojiKey(text).includes(emojiKey(e));
