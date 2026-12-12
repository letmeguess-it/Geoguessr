// World Meta Explorer: service worker for offline use (registered by shared/offline.js).
// - The site's own files: every file the page loads is kept in the "app" cache. Files with a ?v= stamp never change, so they
//   come from the cache first; the page itself and unstamped files come from the network first, the cache when offline.
// - Plonk It photos (https://www.plonkit.net/images/...): kept in the "photos" cache the first time they are shown, or when the
//   user saves a country's photos in About > Offline use. Plonk It sends no CORS headers, so they are stored as opaque responses,
//   which an <img> can show but no script can read. They stay © Plonk It contributors, CC BY-NC-SA 4.0, credited on every card,
//   and live only in this browser: nothing is uploaded or shared.
// - Not cached: map tiles (OpenFreeMap), terrain (AWS) and place search (Photon). Offline the map draws its own countries,
//   regions and land colours, as it already did without tiles.
// - The New Version site under /new/ shares this origin: its requests are left alone.
'use strict';
const APP = 'wme-app-v1', PHOTOS = 'wme-photos-v1';
const SCOPE = new URL(self.registration.scope);
const PK = 'https://www.plonkit.net/images/';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(['./', './index.html'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('wme-') && k !== APP && k !== PHOTOS) await caches.delete(k);
    await self.clients.claim();
  })());
});

const ours = (u) => u.origin === SCOPE.origin && u.pathname.startsWith(SCOPE.pathname) && !u.pathname.startsWith(SCOPE.pathname + 'new/') && !u.pathname.endsWith('/sw.js');

self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.href.startsWith(PK)) { e.respondWith(photo(r, u)); return; }
  if (!ours(u)) return;
  e.respondWith(r.mode === 'navigate' || !u.search ? networkFirst(r) : cacheFirst(r));
});

async function cacheFirst(r) {
  const hit = await caches.match(r, {cacheName: APP}); if (hit) return hit;
  const res = await fetch(r);
  if (res.ok) { const c = await caches.open(APP); c.put(r, res.clone()).catch(() => {}); }
  return res;
}
async function networkFirst(r) {
  try {
    const res = await fetch(r);
    if (res.ok) { const c = await caches.open(APP); c.put(r, res.clone()).catch(() => {}); }
    return res;
  } catch (err) {
    const hit = await caches.match(r, {cacheName: APP, ignoreSearch: r.mode === 'navigate'})
      || (r.mode === 'navigate' ? (await caches.match('./index.html', {cacheName: APP})) || (await caches.match('./', {cacheName: APP})) : null);
    if (hit) return hit;
    throw err;
  }
}
async function photo(r, u) {
  const c = await caches.open(PHOTOS);
  const hit = await c.match(u.href); if (hit) return hit;
  try {
    const res = await fetch(u.href, {mode: 'no-cors', credentials: 'omit'});
    if (res.type === 'opaque' || res.ok) c.put(u.href, res.clone()).catch(() => {});
    return res;
  } catch (err) { // offline: the other saved size of the same photo will do (the tooltip asks for 600 px, the grid for 450 px)
    const alt = u.href.replace(/\/resize\/(450|600)\//, (m, w) => `/resize/${w === '600' ? '450' : '600'}/`);
    const other = alt !== u.href && await c.match(alt); if (other) return other;
    return Response.error();
  }
}

/* ----- saving on request (About > Offline use): {type: 'save', id, urls} fetches every URL not saved yet, 4 at a time, and
   reports {id, done, total, failed} back to the page; {type: 'stop', id}; {type: 'stats'}; {type: 'clear-photos'} ----- */
const jobs = new Map();
self.addEventListener('message', (e) => {
  const m = e.data || {}, src = e.source;
  const say = (x) => { try { src.postMessage(x); } catch (err) { /* the tab closed */ } };
  if (m.type === 'save') e.waitUntil(save(m.id, m.urls || [], say));
  else if (m.type === 'stop') { const j = jobs.get(m.id); if (j) j.stop = true; }
  else if (m.type === 'stats') e.waitUntil(stats().then((s) => say(Object.assign({type: 'stats'}, s))));
  else if (m.type === 'clear-photos') e.waitUntil(caches.delete(PHOTOS).then(() => stats()).then((s) => say(Object.assign({type: 'stats'}, s))));
});
async function save(id, urls, say) {
  const job = {stop: false}; jobs.set(id, job);
  const app = await caches.open(APP), ph = await caches.open(PHOTOS);
  let i = 0, done = 0, failed = 0, quota = false; const total = urls.length;
  const one = async (url) => {
    const isPk = url.startsWith(PK), c = isPk ? ph : app;
    if (await c.match(url)) return;
    const res = await fetch(url, isPk ? {mode: 'no-cors', credentials: 'omit'} : {});
    if (!(res.ok || res.type === 'opaque')) throw new Error(String(res.status));
    await c.put(url, res);
  };
  const worker = async () => {
    while (!job.stop && !quota && i < total) {
      const url = urls[i++];
      try { await one(url); } catch (err) { failed++; if (err && err.name === 'QuotaExceededError') quota = true; }
      done++;
      if (done % 10 === 0 || done === total) say({type: 'progress', id, done, total, failed});
      if (url.startsWith(PK)) await new Promise((ok) => setTimeout(ok, 60)); // gentle on plonkit.net
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  jobs.delete(id);
  const s = await stats();
  say(Object.assign({type: 'progress', id, done, total, failed, end: true, stopped: job.stop, quota}, s));
}
async function stats() {
  const n = async (name) => (await caches.has(name)) ? (await (await caches.open(name)).keys()).length : 0;
  return {app: await n(APP), photos: await n(PHOTOS)};
}
