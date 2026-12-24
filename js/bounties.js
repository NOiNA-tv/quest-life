// Bounties live here, not in Google Tasks: a 'בונטיז' tab in the coins sheet, with a copy on the device for offline use.
// For each id the row changed last wins, so two phones and the home-screen widget can all write to it.
// The open tasks of the Google Tasks list "Quest Life" are copied in once; Google Tasks is never written to.
import { google, AuthError } from './google.js';
import { sync as ledgerSync } from './ledger.js';
const local = { get(k) { try { return JSON.parse(localStorage.getItem('ql:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('ql:' + k, JSON.stringify(v)); } catch { /* full */ } } }; /* its own, so the modules can load in any order */

export const TAB = 'בונטיז', LIST = { id: 'ql', title: 'Quest Life' };
const HEAD = ['מזהה', 'משימה', 'הערות', 'תאריך', 'תזכורת', 'מצב', 'וידג׳ט', 'מטבעות', 'נוסף', 'מקור', 'עודכן', 'אימוג׳י'];
const DONE = 'בוצע', GONE = 'נמחק', SRC = { app: 'אפליקציה', widget: 'וידג׳ט', tasks: 'Google Tasks' };
/* a row: { id, title, notes, due, status: '' | DONE | GONE, w: the day the widget ticked it, added, src, u } */
const S = local.get('bty') || { rows: {}, imported: false };
const keep = () => local.set('bty', S);
export const hooks = { coins: () => '', remind: () => '', emoji: () => '', changed: () => {}, took: () => {} }; /* set by the app: what the widget shows, and a call after news from the sheet */

const now = () => Date.now(), ymd = d => new Date(d - 3 * 36e5).toLocaleDateString('en-CA');
const uid = () => 'q' + now().toString(36) + Math.random().toString(36).slice(2, 6);
const asTask = r => ({ id: r.id, listId: LIST.id, listTitle: LIST.title, title: r.title, notes: r.notes || '', due: r.due || null, status: r.status === DONE ? 'completed' : 'needsAction', completed: r.status === DONE ? new Date(r.done || r.u).toISOString() : null, parent: null, position: r.added + r.id, webLink: '', links: [], updated: new Date(r.at || r.u).toISOString(), subtasks: [], w: r.w || '' });

/* what the app shows: open bounties, and those done since the day turned (03:00) */
export const list = () => { const d0 = new Date(); d0.setHours(3, 0, 0, 0); if (new Date().getHours() < 3) d0.setDate(d0.getDate() - 1); return Object.values(S.rows).filter(r => r.status !== GONE && (r.status !== DONE || (r.done || r.u) >= +d0)).map(asTask); };
/* bounties ticked on the widget that the app hasn't played yet */
export const rows = () => Object.values(S.rows); /* every bounty this device knows, for the statistics */
export const moved = () => S.imported;
export const ticks = () => Object.values(S.rows).filter(r => !r.status && r.w).map(r => r.id);

function edit(id, f) { const r = S.rows[id]; if (!r) return; Object.assign(r, f, { u: Math.max(now(), r.u + 1) }); /* always newer than what it changes */ keep(); soon(); }
let timer = 0; const soon = () => { clearTimeout(timer); timer = setTimeout(() => sync().catch(e => console.warn('bounties', e)), 2500); };

/* the same calls the Google Tasks API had, so the rest of the app is unchanged */
export const store = {
  async taskLists() { return [LIST]; },
  async createList() { return LIST; },
  async tasks() { try { await sync(); } catch (e) { if (e instanceof AuthError) throw e; console.warn('bounties', e); } return list(); },
  async createTask({ title, notes, due }) { const id = uid(), t = now(); S.rows[id] = { id, title, notes: notes || '', due: due || null, status: '', w: '', added: ymd(t), at: t, src: SRC.app, u: t }; keep(); soon(); return id; },
  async patchTask(task, f) { const p = {}; if ('title' in f) p.title = f.title; if ('notes' in f) p.notes = f.notes || ''; if ('due' in f) p.due = f.due || null; if ('status' in f) { p.status = f.status === 'completed' ? DONE : ''; p.done = f.status === 'completed' ? now() : 0; p.w = ''; } edit(task.id, p); },
  async deleteTask(task) { edit(task.id, { status: GONE, w: '' }); },
  async moveTask(task) { return task.id; },
};

const toRows = () => [HEAD, ...Object.values(S.rows).filter(r => !r.status || now() - r.u < 30 * 864e5).sort((a, b) => (a.at || 0) - (b.at || 0)).map(r => { const t = asTask(r); return [r.id, r.title, r.notes || '', r.due || '', r.status ? '' : hooks.remind(t) || '', r.status, r.w || '', r.status ? '' : String(hooks.coins(t) || ''), r.added || '', r.src || '', new Date(r.u).toISOString(), hooks.emoji(t) || '']; })]; /* done and deleted rows stay a month, so another phone learns of it, then leave the sheet (the coins stay in the ledger) */

function merge(t) { /* → true when this device knows something the sheet doesn't */
  let mine = false, news = false; const seen = new Set(), took = [];
  for (const row of (t || []).slice(1)) {
    const [id, title, notes, due, remind, status, w, coins, added, src, up] = row.map(v => String(v ?? '').trim()); if (!id || !title) continue;
    const u = Date.parse(up) || 0, m = S.rows[id]; seen.add(id);
    if (!m || u > m.u) { S.rows[id] = { ...m, id, title, notes, due: /^\d{4}-\d\d-\d\d$/.test(due) ? due : null, status: [DONE, GONE].includes(status) ? status : '', w: /^\d{4}-\d\d-\d\d$/.test(w) ? w : '', added: added || m?.added || ymd(u || now()), at: m?.at || u || now(), src: src || m?.src || SRC.widget, u: u || now(), done: status === DONE ? m?.done || u : 0 }; news = true; if (!u) { mine = true; if (!m && !status) took.push([id, title, remind, coins]); } } /* a row the widget wrote without a time still counts as new */
    else if (u < m.u) mine = true;
  }
  return { mine: mine || Object.keys(S.rows).some(id => !seen.has(id)), news, took };
}

async function copyTasks() { /* once: the open tasks of the "Quest Life" list come over, with their ids, so reminders and coins stay linked */
  const l = (await google.taskLists()).find(x => /^quest\s*life$/i.test(String(x.title).trim())); if (!l) return;
  for (const t of await google.tasks([l])) if (!t.parent && t.status !== 'completed' && !S.rows[t.id]) { const u = Date.parse(t.updated) || now(); S.rows[t.id] = { id: t.id, title: t.title, notes: t.notes, due: t.due, status: '', w: '', added: ymd(u), at: u, src: SRC.tasks, u: now() }; }
}

let busy = null, last = '';
export function sync() {
  if (busy) return busy;
  busy = (async () => {
    let sh = local.get('sheet'); if (!sh) { await ledgerSync(); sh = local.get('sheet'); } if (!sh) return;
    if (!S.tab) { await google.ensureTabs(sh.id, [TAB]); S.tab = 1; }
    const t = (await google.readSheet(sh.id, [TAB]))[TAB] || [], had = t.length > 1;
    const { mine, news, took } = merge(t);
    if (!S.imported) { if (!had) await copyTasks(); S.imported = true; }
    keep(); const rows = toRows(), s = JSON.stringify(rows);
    if (mine || s !== last) { await google.writeSheet(sh.id, { [TAB]: rows }); last = s; }
    if (news) hooks.changed(); for (const x of took) try { hooks.took(...x); } catch (e) { console.warn('bounties', e); } /* a new row from the widget: its coins and reminder */
  })().finally(() => { busy = null; });
  return busy;
}
