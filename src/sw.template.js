const RELEASE = __RELEASE__;
const ASSETS = __ASSETS__;
const scope = self.registration.scope;
const prefix = 'say-it-here-shell:' + scope + ':';
const cacheName = prefix + RELEASE;
const shellURL = new URL('./index.html', scope);
const startURL = new URL('./', scope);
const urls = new Set(ASSETS.map((name) => new URL(name, scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    try {
      // Cache.addAll commits a complete asset set or fails the install.
      await cache.addAll(Array.from(urls, (url) => new Request(url, { cache: 'reload', redirect: 'error' })));
      await self.skipWaiting();
    } catch (error) {
      await caches.delete(cacheName);
      throw error;
    }
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key.startsWith(prefix) && key !== cacheName).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

// Mobile media players can request a small portion of an audio file to start playback.
async function audioRange(response, header) {
  const bytes = await response.arrayBuffer();
  const length = bytes.byteLength;
  const range = /^bytes=(\d*)-(\d*)$/.exec(header);
  const suffix = range && !range[1] && range[2] ? Number(range[2]) : null;
  const start = range?.[1] ? Number(range[1]) : suffix ? Math.max(0, length - suffix) : -1;
  const end = range?.[1] && range[2] ? Math.min(length - 1, Number(range[2])) : length - 1;
  if (start < 0 || start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + length } });
  }
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/wav',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(end - start + 1),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + length,
    },
  });
}

async function openApp(request) {
  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), 3000);
  try {
    const response = await fetch(request, { cache: 'reload', signal: controller.signal });
    if (response.ok && !response.redirected) return response;
  } catch {
    // A complete cached release stays usable when the network is unavailable.
  } finally {
    clearTimeout(deadline);
  }
  return (await caches.match(shellURL.href, { cacheName })) ?? Response.error();
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== startURL.origin) return;
  if (request.mode === 'navigate' && (url.pathname === startURL.pathname || url.pathname === shellURL.pathname)) {
    event.respondWith(openApp(request));
    return;
  }
  if (!urls.has(url.href)) return;
  event.respondWith((async () => {
    // A different release's asset URL must go to the network, not this cache.
    const cached = await caches.match(url.href, { cacheName });
    if (!cached) return fetch(request);
    const range = request.headers.get('Range');
    if (range && /\.(?:wav|mp3)$/i.test(url.pathname)) return audioRange(cached, range);
    return cached;
  })());
});
