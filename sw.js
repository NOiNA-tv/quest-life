// Keeps a whole copy of one version on the phone, so the app opens at once and without a network.
// A new version is downloaded completely before it replaces the old one; files of two versions never mix.
const V = '0.9.36', NAME = 'quest-life-' + V, FONTS = 'quest-life-fonts';
const FILES = ['./', 'css/app.css', 'manifest.webmanifest', 'icons/192.png', 'icons/512.png', 'icons/mask.png', ...['engine', 'daymap', 'insights', 'app', 'auth', 'bounties', 'coins', 'config', 'data', 'demo', 'emobank', 'emoji', 'emojipick', 'emojis', 'extras', 'fx', 'gallery', 'google', 'habits', 'ledger', 'miles', 'pick', 'sample', 'shop', 'mystery', 'holidays', 'stage', 'stats', 'stats2', 'px', 'trips', 'util', 'voice', 'wear', 'wild'].map(f => `js/${f}.js`)];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME);
  await Promise.all(FILES.map(async f => { const r = await fetch(`${f}?v=${V}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r); }));
  if (!(await (await c.match('js/config.js')).text()).includes(`'${V}'`)) { await caches.delete(NAME); throw new Error('the site is still updating'); }
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('quest-life-') && k !== NAME && k !== FONTS) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), root = new URL('./', self.location); if (e.request.method !== 'GET') return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith((async () => { const c = await caches.open(FONTS), m = await c.match(e.request.url); if (m) return m; const r = await fetch(e.request.url, { mode: 'cors', credentials: 'omit' }); if (r.ok) c.put(e.request.url, r.clone()); return r; })().catch(() => fetch(e.request)));
  if (u.origin !== root.origin || !u.pathname.startsWith(root.pathname)) return; // Google, the weather and the digest always come from the network
  const path = u.pathname.slice(root.pathname.length), f = path === '' || path === 'index.html' ? './' : path; if (!FILES.includes(f)) return;
  e.respondWith((async () => (await (await caches.open(NAME)).match(f)) || fetch(e.request))());
});
