/* 露營日記 service worker：快取所有檔案，加到主畫面後可以離線玩 */
const CACHE = 'campday-v2';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/style.css',
  'js/catalog.js',
  'js/core.js',
  'js/gear.js',
  'js/hub.js',
  'js/world.js',
  'js/games/bbq.js',
  'js/games/coffee.js',
  'js/games/fire.js',
  'js/games/leave.js',
  'js/games/marsh.js',
  'js/games/party.js',
  'js/games/site.js',
  'js/games/stars.js',
  'js/games/tarp.js',
  'js/games/tent.js',
  'js/games/tinder.js',
  'js/games/wood.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 先用網路（拿到最新版），失敗就用快取
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
