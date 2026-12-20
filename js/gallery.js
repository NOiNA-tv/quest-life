// Every milestone in one place: what it takes, what it pays, how many times it was reached, and which ones to leave out.
/* global QL */
import { esc } from './util.js';
import { MILE, GROUPS, counts, off, flip } from './miles.js';
import { still, play } from './fx.js';

export function page(ctx, picking = false, top = 0) {
  const n = counts(), all = Object.values(MILE), got = all.filter(m => n.get(m.k)).length;
  const row = m => { const c = n.get(m.k) || 0, no = off(m.k), body = `<canvas data-m="${m.k}"></canvas><span><b><bdi>${m.n}</bdi></b><small>${esc(m.d)}</small></span><em>${picking ? '<i></i>' : `${m.c ? `<bdi>+${m.c}</bdi>` : ''}${c ? `<small>×${c}</small>` : ''}`}</em>`; return picking ? `<button class="mi sw${no ? ' no' : ''}" role="switch" aria-checked="${!no}" data-f="${m.k}">${body}</button>` : no ? '' : `<div class="mi${c ? '' : ' un'}">${body}</div>`; };
  const $$ = ctx.sheet(`<div class="hd"><button class="x2" data-back aria-label="חזרה לסטטיסטיקה">›</button><h2>אבני דרך</h2>${ctx.X}</div><p>${picking ? 'מה שכבוי לא יופיע ולא יביא מטבעות. מה שכבר נאסף נשאר.' : `הגעת ל־${got} מתוך ${all.length}. אחת גדולה ביום מקבלת חגיגה על כל המסך, והשאר מגיעות בהודעה קטנה.`}</p>
${Object.entries(GROUPS).map(([g, t]) => { const l = all.filter(m => m.g === g).map(row).join(''); return l ? `<h3>${t}</h3>${l}` : ''; }).join('')}<button class="more" data-pick>${picking ? 'סיום' : 'בחירה מה להציג'}</button>`, 'אבני דרך', 'full miles');
  const root = $$('div'), dlg = root.parentElement, cs = [...root.querySelectorAll('canvas')]; dlg.scrollTop = top;
  root.onclick = e => { const b = e.target.closest('button'), d = b?.dataset; if (!b) return; if ('back' in d) return ctx.back(); if ('pick' in d) return page(ctx, !picking); if (d.f) { flip(d.f); play('tab'); b.setAttribute('aria-checked', !off(d.f)); b.classList.toggle('no', off(d.f)); } };
  cs.forEach(c => { if (!n.get(c.dataset.m)) QL.locked(c, MILE[c.dataset.m]); }); let last = -1;
  ctx.draw(t => { if (t - last < 1 / 12) return; last = t; cs.forEach((c, i) => { if (!n.get(c.dataset.m)) return; const r = c.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) QL.badge(c, MILE[c.dataset.m], still ? 0 : t + i * .7); }); });
}
