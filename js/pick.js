// Choosing a date and an hour. Both open over whatever is on screen and answer with a value,
// null (cleared) or undefined (cancelled).
import { ymd, fromYmd, pad, DAYS, MONTHS, haptic } from './util.js';

const KEYS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20 5H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-9 3h2v2h-2zm0 3h2v2h-2zM8 8h2v2H8zm0 3h2v2H8zm-1 2H5v-2h2zm0-3H5V8h2zm9 7H8v-2h8zm0-4h-2v-2h2zm0-3h-2V8h2zm3 3h-2v-2h2zm0-3h-2V8h2z"/></svg>';
const FACE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>';

let box = null;
function ask(title, value, build) {
  if (!box) { box = document.createElement('dialog'); box.id = 'pick'; document.body.append(box); }
  return new Promise(done => {
    let out; box.setAttribute('aria-label', title);
    box.innerHTML = `<p class="pt" tabindex="-1" autofocus>${title}</p><div class="pb"></div><div class="pf"><button type="button" class="pk" hidden></button>${value ? '<button type="button" data-v="clear">הסרה</button>' : ''}<button type="button" data-v="no">ביטול</button><button type="button" data-v="ok">אישור</button></div>`;
    const get = build(box.querySelector('.pb'), box.querySelector('.pk'));
    box.onclick = e => { const v = e.target.closest('[data-v]')?.dataset.v; if (e.target === box || v === 'no') box.close(); else if (v === 'clear') { out = null; box.close(); } else if (v === 'ok') { out = get(); box.close(); } };
    box.onclose = () => { box.innerHTML = ''; done(out); };
    box.showModal();
  });
}

/* ---------- 24 hours on two rings: 0–11 outside, 12–23 inside ---------- */
export const pickTime = value => ask('בחירת שעה', value, (el, key) => {
  let [h, m] = value ? value.split(':').map(Number) : (() => { const d = new Date(Date.now() + 6e4), k = Math.ceil((d.getHours() * 60 + d.getMinutes()) / 5) * 5 % 1440; return [Math.floor(k / 60), k % 60]; })(), mode = 'h', typing = false; // a new reminder starts at the nearest five minutes still ahead: at 19:43 it offers 19:45
  el.innerHTML = '<div class="tb"></div><svg class="dial" viewBox="-128 -128 256 256" tabindex="0" role="slider"></svg>';
  const tb = el.querySelector('.tb'), dial = el.querySelector('.dial'), at = (i, n, r) => { const a = i / n * 2 * Math.PI; return [Math.sin(a) * r, -Math.cos(a) * r]; };
  key.hidden = false;
  const top = () => { tb.innerHTML = typing
    ? `<input id="th" inputmode="numeric" maxlength="2" aria-label="שעה" value="${pad(h)}"><i>:</i><input id="tm" inputmode="numeric" maxlength="2" aria-label="דקות" value="${pad(m)}">`
    : `<button type="button" data-m="h" aria-label="שעה ${h}" aria-pressed="${mode === 'h'}">${pad(h)}</button><i>:</i><button type="button" data-m="m" aria-label="דקות ${m}" aria-pressed="${mode === 'm'}">${pad(m)}</button>`; };
  const face = () => {
    const hr = mode === 'h', v = hr ? h : m, [x, y] = hr ? at(v % 12, 12, v < 12 ? 100 : 66) : at(v, 60, 100), num = (n, p, on) => `<text x="${p[0].toFixed(1)}" y="${p[1].toFixed(1)}"${on ? ' class="on"' : ''}>${n}</text>`;
    dial.innerHTML = `<circle r="128" class="df"/><path d="M0 0L${x} ${y}" class="dh"/><circle r="4" class="dk"/><circle cx="${x}" cy="${y}" r="24" class="dk"/>${!hr && v % 5 ? `<circle cx="${x}" cy="${y}" r="2" class="dt"/>` : ''}${Array.from({ length: 12 }, (_, i) => (hr ? num(i, at(i, 12, 100), v === i) + num(i + 12, at(i, 12, 66), v === i + 12) : num(i * 5, at(i, 12, 100), v === i * 5))).join('')}`;
    dial.setAttribute('aria-label', hr ? 'שעה' : 'דקות'); dial.setAttribute('aria-valuemin', 0); dial.setAttribute('aria-valuemax', hr ? 23 : 59); dial.setAttribute('aria-valuenow', v);
  };
  const draw = () => { top(); face(); key.innerHTML = typing ? FACE : KEYS; key.setAttribute('aria-label', typing ? 'בחירה בשעון' : 'הקלדת השעה'); dial.style.display = typing ? 'none' : ''; };
  const set = v => { if (mode === 'h' ? v === h : v === m) return; if (mode === 'h') h = v; else m = v; haptic(6); top(); face(); };
  const point = (e, fine) => { const r = dial.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width * 256, y = (e.clientY - r.top - r.height / 2) / r.height * 256, a = (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1; set(mode === 'h' ? Math.round(a * 12) % 12 + (Math.hypot(x, y) < 83 ? 12 : 0) : fine ? Math.round(a * 60) % 60 : Math.round(a * 12) % 12 * 5); };
  let down = null;
  dial.onpointerdown = e => { down = { x: e.clientX, y: e.clientY, far: false }; dial.setPointerCapture(e.pointerId); point(e); };
  dial.onpointermove = e => { if (!down) return; if (!down.far && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return; down.far = true; point(e, true); };
  dial.onpointerup = () => { if (!down) return; down = null; if (mode === 'h') setTimeout(() => { if (box.open && !down) { mode = 'm'; draw(); } }, 160); }; dial.onpointercancel = () => { down = null; };
  dial.onkeydown = e => { const s = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key], n = mode === 'h' ? 24 : 60; if (s) { e.preventDefault(); set(((mode === 'h' ? h : m) + s + n) % n); } };
  tb.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; draw(); } };
  const typed = () => { const a = parseInt(tb.querySelector('#th').value, 10), b = parseInt(tb.querySelector('#tm').value, 10); if (a >= 0 && a < 24) h = a; if (b >= 0 && b < 60) m = b; };
  tb.oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); if (e.target.id === 'th' && e.target.value.length === 2) tb.querySelector('#tm').select(); typed(); }; tb.addEventListener('focusin', e => e.target.select?.());
  key.onclick = () => { if (typing) typed(); typing = !typing; draw(); if (typing) tb.querySelector('#th').select(); };
  draw(); return () => { if (typing) typed(); return `${pad(h)}:${pad(m)}`; };
});

/* ---------- a month at a time ---------- */
export const pickDate = value => ask('בחירת תאריך', value, el => {
  const today = ymd(new Date()); let sel = value || today, y = fromYmd(sel).getFullYear(), mo = fromYmd(sel).getMonth();
  const draw = () => {
    const first = new Date(y, mo, 1), n = new Date(y, mo + 1, 0).getDate(), s = fromYmd(sel), min = today.slice(0, 7), cur = `${y}-${pad(mo + 1)}`;
    el.innerHTML = `<b class="dd">יום ${DAYS[s.getDay()]}, ${s.getDate()} ב${MONTHS[s.getMonth()]}</b><div class="mh"><button type="button" data-go="-1" aria-label="החודש הקודם" ${cur <= min ? 'disabled' : ''}>›</button><span aria-live="polite">${MONTHS[mo]} ${y}</span><button type="button" data-go="1" aria-label="החודש הבא">‹</button></div><div class="mg">${[...'אבגדהוש'].map(d => `<i>${d}</i>`).join('')}${'<span></span>'.repeat(first.getDay())}${Array.from({ length: n }, (_, i) => { const d = `${cur}-${pad(i + 1)}`; return `<button type="button" data-d="${d}" ${d < today ? 'disabled' : ''} aria-pressed="${d === sel}"${d === today ? ' class="now" aria-current="date"' : ''}>${i + 1}</button>`; }).join('')}</div>`;
  };
  el.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) { sel = b.dataset.d; haptic(6); } else { const d = new Date(y, mo + +b.dataset.go, 1); y = d.getFullYear(); mo = d.getMonth(); } const k = b.dataset.d ? `[data-d="${b.dataset.d}"]` : `[data-go="${b.dataset.go}"]`; draw(); el.querySelector(k)?.focus(); };
  draw(); return () => sel;
});
