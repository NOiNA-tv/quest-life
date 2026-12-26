// The emoji drawer: what fits the name, what was used lately, and everything else by group.
// Answers with an emoji, or undefined when closed. A page cannot open the phone's own emoji keyboard,
// so an emoji typed or pasted into the search box is offered too.
import { px } from './px.js';
import { GROUPS } from './emojis.js';
import { matchEmojis, findEmojis } from './emoji.js';
import { store } from './util.js';

const ANY = /\p{RI}{2}|\p{Extended_Pictographic}(?:\p{Emoji_Modifier}|\uFE0F|\u200D\p{Extended_Pictographic})*/gu;
const recent = () => store.get('ql-emojis', []);
export const usedEmoji = e => store.set('ql-emojis', [e, ...recent().filter(x => x !== e)].slice(0, 12));
let box = null;
export function pickEmoji(name) {
  if (!box) { box = document.createElement('dialog'); box.id = 'emo'; box.setAttribute('aria-label', 'בחירת אימוג׳י'); document.body.append(box); }
  const cells = l => l.map(e => `<button type="button" data-e="${e}">${e}</button>`).join(''), part = (n, l, i = '') => (l.length ? `<h3${i === '' ? '' : ` data-g="${i}"`}>${n}</h3><div class="eg">${cells(l)}</div>` : '');
  const all = part('מתאימים לשם', matchEmojis(name, 12)) + part('אחרונים', recent()) + GROUPS.map(([, n, l], i) => part(n, l.map(x => x[0]), i)).join('');
  return new Promise(done => {
    let out;
    box.innerHTML = `<div class="eh"><input type="search" aria-label="חיפוש אימוג׳י" placeholder="חיפוש" autocomplete="off" enterkeyhint="search"><button type="button" class="x" aria-label="סגירה">${px('close')}</button></div><nav>${GROUPS.map(([e, n], i) => `<button type="button" data-j="${i}" aria-label="${n}">${e}</button>`).join('')}</nav><div class="el" tabindex="-1" autofocus>${all}</div>`;
    const el = box.querySelector('.el'), nav = box.querySelector('nav'), inp = box.querySelector('input');
    inp.oninput = () => { const q = inp.value.trim(); nav.hidden = !!q; el.scrollTop = 0; const l = q ? [...new Set([...(q.match(ANY) || []), ...findEmojis(q)])] : []; el.innerHTML = !q ? all : l.length ? `<div class="eg">${cells(l)}</div>` : '<p>לא נמצא. אפשר גם להקליד כאן אימוג׳י מהמקלדת.</p>'; };
    box.onclick = e => { const b = e.target.closest('button'); if (e.target === box || b?.classList.contains('x')) box.close(); else if (b?.dataset.e) { out = b.dataset.e; box.close(); } else if (b?.dataset.j) el.scrollTop = el.querySelector(`[data-g="${b.dataset.j}"]`).offsetTop - el.offsetTop; };
    box.onclose = () => { box.innerHTML = ''; if (out) usedEmoji(out); done(out); };
    box.showModal();
  });
}
