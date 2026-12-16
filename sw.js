// Trade alerts (OneSignal) run in this same worker.
try { importScripts('https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.sw.js'); } catch (e) {}

// Keeps the app shell (this page and its icons) so the app opens instantly. The Cap Center itself always loads live from Google.
var CACHE = 'bizarro-shell-v5', BADGE = 'bizarro-badge';
var SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE && k !== BADGE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;   // never touch Google's pages
  e.respondWith(fetch(e.request).then(function (r) {                          // newest copy first, saved copy if offline
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (m) { return m || caches.match('index.html'); }); }));
});

// App icon badge: each alert adds 1 to the number on the icon; the app clears it when the owner opens My alerts or Lineup.
function badgeCount(add) {
  return caches.open(BADGE).then(function (c) {
    return c.match('count').then(function (r) { return r ? r.text() : '0'; }).then(function (t) {
      var n = add === null ? 0 : (parseInt(t, 10) || 0) + add;
      return c.put('count', new Response(String(n))).then(function () {
        if (!self.navigator || !self.navigator.setAppBadge) return;
        return n > 0 ? self.navigator.setAppBadge(n) : self.navigator.clearAppBadge();
      });
    });
  }).catch(function () {});
}
self.addEventListener('push', function (e) { e.waitUntil(badgeCount(1)); });
self.addEventListener('message', function (e) { if (e.data === 'clearBadge') e.waitUntil(badgeCount(null)); });
