// The coin ledger: one row per award, with an id that says what it was for, so nothing can pay twice.
// Rows are never removed, only voided, which lets two devices merge: for each id the newer row wins.
// It lives on the device and in its own Google Sheet. The habits sheet of the older app is never touched from here.
import { state, api, emit } from './data.js';
import { AuthError } from './google.js';

const SHEET = 'Quest Life – מטבעות', TABS = ['מטבעות', 'הגדרות'];
const HEAD = ['id', 'יום', 'שעה', 'סוג', 'אימוג׳י', 'שם', 'מטבעות', 'מצב', 'עודכן'], KINDS = ['Journey', 'Rituals', 'Bounties', 'תלקיט', 'חנות', 'אבני דרך'];
const ls = { get(k) { try { return JSON.parse(localStorage.getItem('ql:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ql:' + k, JSON.stringify(v)); } catch { /* full or blocked */ } }, del(k) { try { localStorage.removeItem('ql:' + k); } catch { /* ignore */ } } };
export const local = ls;

export const L = { rows: {}, prefs: {}, sync: 'local' }; // row: {id, day, t, k, e, n, c, x, u}; pref: {v, u}
export function open() { if (state.mode === 'demo') return; const s = ls.get('ledger'); if (s) { L.rows = s.rows || {}; L.prefs = s.prefs || {}; } }

let timer = 0;
const keep = () => { if (state.mode !== 'demo') ls.set('ledger', { rows: L.rows, prefs: L.prefs }); };
function changed() { keep(); index = null; emit(); if (state.mode === 'live') { clearTimeout(timer); timer = setTimeout(sync, 2500); } }

export const has = id => !!L.rows[id] && !L.rows[id].x;
export const ever = id => !!L.rows[id]; // paid or turned down
export function put(r) { const u = Date.now(); L.rows[r.id] = { t: u, ...r, x: 0, u }; changed(); return L.rows[r.id]; }
export function drop(id) { const r = L.rows[id]; if (!r || r.x) return 0; r.x = 1; r.u = Date.now(); changed(); return r.c; }
export const pref = (k, d) => (L.prefs[k] ? L.prefs[k].v : d);
export function setPref(k, v) { L.prefs[k] = { v, u: Date.now() }; changed(); }

let index = null, shop = []; // day → rows, rebuilt after a change
export const recount = () => { index = null; };
const byDay = () => { if (index) return index; index = new Map(); shop = []; for (const r of Object.values(L.rows)) if (!r.x && r.k === 4) shop.push(r); else if (!r.x) (index.get(r.day) || index.set(r.day, []).get(r.day)).push(r); index.forEach(l => l.sort((a, b) => a.t - b.t)); return index; };
export const dayRows = d => byDay().get(d) || [];
export const sum = l => l.reduce((a, r) => a + r.c, 0);
export const total = () => { let n = 0; byDay().forEach(l => { n += sum(l); }); return n; };

export const bought = () => { byDay(); return shop; }; // purchases live in the same sheet and never touch a day or the total
export const spent = () => sum(bought());

const iso = t => new Date(t).toISOString();
const toRows = () => ({
  [TABS[0]]: [HEAD, ...Object.values(L.rows).sort((a, b) => a.t - b.t).map(r => [r.id, r.day, iso(r.t), KINDS[r.k], r.e, r.n, r.c, r.x ? 'בוטל' : '', iso(r.u)])],
  [TABS[1]]: [['מפתח', 'ערך', 'עודכן'], ...Object.entries(L.prefs).map(([k, p]) => [k, JSON.stringify(p.v), iso(p.u)])],
});
export function merge(t) { // → true when this device knows something the sheet doesn't
  let mine = false; const seen = new Set(), seenP = new Set();
  for (const [id, day, at, kind, e, n, c, x, up] of (t[TABS[0]] || []).slice(1)) {
    const u = Date.parse(up), r = { id, day, t: Date.parse(at), k: KINDS.indexOf(kind), e, n, c: Number(c), x: x ? 1 : 0, u };
    if (!id || !u || !r.t || r.k < 0 || !Number.isFinite(r.c)) continue;
    seen.add(id); const m = L.rows[id]; if (!m || m.u < u) L.rows[id] = r; else if (m.u > u) mine = true;
  }
  for (const [k, v, up] of (t[TABS[1]] || []).slice(1)) { const u = Date.parse(up); if (!k || !u) continue; seenP.add(k); const m = L.prefs[k]; try { if (!m || m.u < u) L.prefs[k] = { v: JSON.parse(v), u }; else if (m.u > u) mine = true; } catch { /* edited by hand */ } }
  return mine || Object.keys(L.rows).some(id => !seen.has(id)) || Object.keys(L.prefs).some(k => !seenP.has(k));
}

let busy = null, again = false;
export function sync() {
  if (state.mode !== 'live') return Promise.resolve();
  if (busy) { again = true; return busy; }
  busy = (async () => {
    try {
      const a = api(); let sh = ls.get('sheet');
      if (!sh) { sh = await a.findSheet(SHEET) || await a.createSheet(SHEET, TABS); ls.set('sheet', sh); }
      let t; try { t = await a.readSheet(sh.id, TABS); } catch (e) { if (/^404|not found/i.test(e.message)) { ls.del('sheet'); again = true; return; } throw e; }
      const mine = merge(t); index = null; keep();
      if (mine) await a.writeSheet(sh.id, toRows()); // always what we just read plus what's new here
      L.sync = 'ok';
    } catch (e) { L.sync = 'error'; if (e instanceof AuthError) state.mode = 'away'; console.warn('ledger', e); }
    finally { busy = null; emit(); if (again && L.sync !== 'error') { again = false; clearTimeout(timer); timer = setTimeout(sync, 2500); } }
  })();
  return busy;
}
