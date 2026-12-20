// A long stay elsewhere gets its own skyline, drawn from the kind of place and the city's name.
// Where the phone is comes from the weather's position; nothing about the event leaves the device.
/* global QL */
import { esc, daysBetween, ymd, fromYmd } from './util.js';
import { pref, setPref } from './ledger.js';
import { play } from './fx.js';

const HOME = [32.07, 34.81], NEAR = /גבעתיים|תל[ -]אביב|רמת[ -]גן|givatayim|tel[ -]aviv|ramat[ -]gan/i, WORDS = /חופשה|טיול|נסיעה|טיסה|מלון|✈|🧳|🏖|vacation|holiday in|trip|flight|hotel/iu;
const KINDS = Object.entries(QL.PLACES).filter(([k]) => k !== 'givatayim');
const LIKE = [['desert', /אילת|ערבה|מדבר|רמון|נגב|ים המלח|desert|eilat|dubai|דובאי/i], ['mountain', /הר |הרי|גולן|אלפים|סקי|חרמון|alps|mount|ski/i], ['coast', /חוף|אי |יוון|כרתים|קפריסין|ליסבון|ברצלונה|beach|island|lisbo|barcelona|crete|cyprus/i], ['village', /כפר|מושב|קיבוץ|צימר|טוסקנה|village|tuscany/i]];
const guess = e => LIKE.find(([, r]) => r.test(`${e.title} ${e.location} `))?.[0] || 'metro', key = e => `trip:${e.calId}|${e.id}`;
const seed = s => [...s.trim()].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 99991, 7) + 1;

export function city(e) { // the town in an address, or the event's own name
  const l = e.location.split(',').map(x => x.replace(/[\d-]{3,}/g, '').trim()).filter(Boolean), t = e.title.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').trim();
  return l.length > 2 ? l.at(-2) : l[0] || t.replace(/^(חופשה|טיול|נסיעה|טיסה)\s+(משפחתית\s+)?[בל]?־?(?=\S{3,})/, '') || t;
}
export const nights = e => Math.max(1, daysBetween(fromYmd(ymd(e.start)), fromYmd(ymd(e.end))) - (e.allDay ? 1 : 0));
export const stays = events => events.filter(e => e.end - e.start > 864e5 && e.end > new Date() && !e.birthday && (e.location || WORDS.test(e.title)) && !/https?:/.test(e.location) && !NEAR.test(`${e.location} ${e.title}`)).sort((a, b) => a.start - b.start);
export const asked = e => pref(key(e)); // undefined until there is an answer; k is empty for "no"
export const refuse = e => setPref(key(e), { k: '' });

const away = w => { if (w?.lat == null) return false; const y = (w.lat - HOME[0]) * 111, x = (w.lon - HOME[1]) * 94; return Math.hypot(x, y) > 40; };
export function dress(look, events, w) { // the place above the day: home, unless a stay is on and the phone is really away
  const now = new Date(), e = away(w) && stays(events).find(x => x.start <= now && asked(x)?.k), p = e && asked(e);
  look.place = p ? p.k : 'givatayim'; look.seed = p ? seed(p.c) : 1; return p ? p.c : '';
}

export function page(ctx, e) { // choosing the kind of place; without an event, only a look around
  const old = e && asked(e); let k = old?.k || (e ? guess(e) : 'coast'), c = old?.c || (e ? city(e) : 'ליסבון');
  const $$ = ctx.sheet(`<div class="hd"><h2>${e ? 'רקע לנסיעה' : 'מקומות אחרים'}</h2>${ctx.X}</div><canvas class="vista"></canvas><label class="cityl">עיר<input id="cityn" maxlength="40" autocomplete="off" enterkeyhint="done" value="${esc(c)}"></label><div class="seg kinds">${KINDS.map(([v, n]) => `<button type="button" data-v="${v}">${n}</button>`).join('')}</div>
<p>${e ? 'הרקע יחליף את גבעתיים בתאריכי הנסיעה, ורק כשהטלפון באמת רחוק מהבית.' : 'לכל שם של עיר יוצא קו רקיע משלו. כשיופיע ביומן אירוע של יותר מ־24 שעות במקום אחר, תגיע הצעה להכין לו רקע.'}</p>${e ? `<button class="big" data-ok>לשמור</button>${old?.k ? '<button class="del" data-no>להישאר עם גבעתיים</button>' : ''}` : ''}`, 'רקע לנסיעה');
  const mark = () => $$('.kinds').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)), cv = $$('.vista'); mark(); let last = -1;
  $$('.kinds').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { k = b.dataset.v; play('sand'); mark(); } }; $$('#cityn').oninput = ev => { c = ev.target.value; };
  if (e) { $$('[data-ok]').onclick = () => { setPref(key(e), { k, c: c.trim() || city(e) }); play('stage'); ctx.done(); }; const no = $$('[data-no]'); if (no) no.onclick = () => { refuse(e); ctx.done(); }; }
  ctx.draw((t, sky) => { if (t - last < 1 / 12) return; last = t; QL.drawScene(cv, { ...ctx.look(), place: k, seed: seed(c || '-') }, sky, { cssW: cv.clientWidth, cssH: cv.clientHeight, ground: .84, calmTo: 0 }); });
}
