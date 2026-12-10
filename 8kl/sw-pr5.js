/* Офлайн-режим для практичної № 5 (8 клас).
   Зберігає на телефоні сторінку, інтерпретатор Python (Skulpt) і шрифти,
   щоб робота відкривалася й без інтернету. Запити до Google Таблиці не чіпає. */
const CACHE = 'pr5-8kl-v1';
const PAGE = new URL('praktychna-5-rozgaluzhennia.html', self.registration.scope).href;
const PRECACHE = [
  PAGE,
  'https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt.min.js',
  'https://cdn.jsdelivr.net/npm/skulpt@1.2.0/dist/skulpt-stdlib.js',
  'https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700;800&family=IBM+Plex+Sans:wght@400;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRECACHE.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('pr5-8kl-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const isPage = u => u.split('#')[0].split('?')[0] === PAGE;
const isAsset = u => u.startsWith('https://cdn.jsdelivr.net/npm/skulpt@1.2.0/') ||
  u.startsWith('https://fonts.googleapis.com/') || u.startsWith('https://fonts.gstatic.com/');

self.addEventListener('fetch', e => {
  const r = e.request, u = r.url;
  if (r.method !== 'GET') return;
  if (isPage(u)) {
    /* сторінка: спершу мережа (щоб бачити оновлення), без інтернету — збережена копія */
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      try {
        const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 5000);
        const res = await fetch(r, { signal: ctl.signal });
        clearTimeout(t);
        if (res.ok) c.put(PAGE, res.clone());
        return res;
      } catch (err) {
        return (await c.match(PAGE)) || Response.error();
      }
    })());
  } else if (isAsset(u)) {
    /* Python і шрифти: спершу збережена копія */
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const hit = await c.match(r);
      if (hit) return hit;
      try {
        const res = await fetch(r);
        if (res.ok || res.type === 'opaque') c.put(r, res.clone());
        return res;
      } catch (err) {
        return Response.error();
      }
    })());
  }
});
