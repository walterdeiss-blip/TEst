/* Angeln Bayern – Service Worker: installierbar und offline nutzbar (Kartenkacheln brauchen Internet). */
'use strict';

const VERSION = 'angeln-v1';
const CORE = [
  './', 'index.html', 'style.css', 'app.js', 'logic.js',
  'data/fische.js', 'data/knoten.js', 'data/ausruestung.js', 'data/gewaesser.js',
  'vendor/leaflet.js', 'vendor/leaflet.css',
  'manifest.webmanifest', 'icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Nur eigene alte Versionen löschen – andere Apps liegen auf derselben Seite
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('angeln-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  // Netz zuerst (immer aktuell), ohne Netz oder nach 4 s aus dem Speicher
  e.respondWith(caches.open(VERSION).then(cache => {
    const network = fetch(req, { cache: 'no-cache' }).then(res => { if (res.ok) cache.put(req, res.clone()); return res; });
    network.catch(() => {});
    const fallback = () => cache.match(req, { ignoreSearch: true });
    const timeout = new Promise(r => setTimeout(r, 4000)).then(fallback);
    return Promise.race([network, timeout]).then(res => res || network).catch(() => fallback().then(r => r || cache.match('index.html')));
  }));
});
