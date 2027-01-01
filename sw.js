'use strict';

/* Tam Quoc Lang Chien PWA.
   Network-first for the game document and game code so a new deploy is
   picked up immediately; static art/icons use stale-while-revalidate.
   This worker never touches localStorage, so existing saves are preserved. */
var CACHE_NAME = 'tqlc-pwa-v1';
var PRECACHE_URLS = [
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function (cache) { return cache.addAll(PRECACHE_URLS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key.indexOf('tqlc-pwa-') === 0 && key !== CACHE_NAME
            ? caches.delete(key)
            : Promise.resolve(false);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

function putInCache(request, response, event) {
  if (!response || !response.ok || response.type !== 'basic') {
    return response;
  }
  /* Buffer the clone before Cache.put: streaming a 16 MB index.html into
     Cache Storage fails in Chromium, while a buffered Response succeeds.
     The original response is returned immediately; caching runs in the
     background so it never delays opening the game. */
  var copy = response.clone();
  var headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  var task = copy.arrayBuffer()
    .then(function (body) {
      return caches.open(CACHE_NAME).then(function (cache) {
        return cache.put(request, new Response(body, {
          status: response.status,
          statusText: response.statusText,
          headers: headers
        }));
      });
    })
    .catch(function () {});
  if (event) event.waitUntil(task);
  return response;
}

function networkFirst(request, event) {
  return fetch(request)
    .then(function (response) { return putInCache(request, response, event); })
    .catch(function () {
      return caches.match(request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return caches.match('./index.html', { ignoreSearch: true });
        }
        throw new Error('Offline and no cached response for ' + request.url);
      });
    });
}

function staleWhileRevalidate(request, event) {
  return caches.match(request, { ignoreSearch: true }).then(function (cached) {
    var network = fetch(request)
      .then(function (response) { return putInCache(request, response, event); })
      .catch(function () { return cached; });
    if (cached) {
      event.waitUntil(network.catch(function () {}));
      return cached;
    }
    return network;
  });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  /* Leave analytics and every cross-origin request to the browser. */
  if (url.origin !== self.location.origin) return;

  /* Leave media/range requests to the browser and HTTP cache. Intercepting
     intro video range requests can break playback on mobile Safari. */
  if (request.headers.has('range') ||
      /\.(?:mp4|webm|mov|mp3|wav|ogg|m4a)$/i.test(url.pathname)) {
    return;
  }

  var isGameCode =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    /\/(?:index\.html|sw\.js|manifest\.webmanifest)$/.test(url.pathname) ||
    /\.html$/i.test(url.pathname) ||
    /\.js$/i.test(url.pathname);

  event.respondWith(
    isGameCode ? networkFirst(request, event) : staleWhileRevalidate(request, event)
  );
});
