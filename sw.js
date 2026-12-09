/* Offline start: network first (always fresh online), cached copy when offline. Map tiles and search are not cached. */
var CACHE = 'itinera-v26';
var ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
  'lib/leaflet-1.9.4.js', 'lib/leaflet-1.9.4.css', 'fonts/barlow-condensed-500.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/barlow-condensed-700.woff2'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  /* own files (Leaflet and the fonts are served from this site); cdnjs is kept for pages cached by older versions */
  var mine = u.origin === location.origin, lib = u.hostname === 'cdnjs.cloudflare.com';
  if (e.request.method !== 'GET' || !(mine || lib)) return;
  e.respondWith(
    fetch(e.request, mine ? { cache: 'no-cache' } : undefined).then(function (res) {
      if (res && (res.ok || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: mine }).then(function (hit) {
        return hit || (mine && e.request.mode === 'navigate' ? caches.match('index.html') : undefined);
      });
    })
  );
});
