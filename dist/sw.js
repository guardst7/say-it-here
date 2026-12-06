const RELEASE = "29f9fb5fe437de16";
const ASSETS = ["./app.js","./audio/au-female/ask-me.mp3","./audio/au-female/bathroom.mp3","./audio/au-female/breathing.mp3","./audio/au-female/correction.mp3","./audio/au-female/dizzy.mp3","./audio/au-female/explain.mp3","./audio/au-female/help-me.mp3","./audio/au-female/help.mp3","./audio/au-female/interpreter.mp3","./audio/au-female/no.mp3","./audio/au-female/not-sure.mp3","./audio/au-female/pain.mp3","./audio/au-female/position.mp3","./audio/au-female/question.mp3","./audio/au-female/quiet.mp3","./audio/au-female/repeat.mp3","./audio/au-female/sample.mp3","./audio/au-female/sick.mp3","./audio/au-female/stop.mp3","./audio/au-female/thanks.mp3","./audio/au-female/wait.mp3","./audio/au-female/yes.mp3","./audio/au-male/ask-me.mp3","./audio/au-male/bathroom.mp3","./audio/au-male/breathing.mp3","./audio/au-male/correction.mp3","./audio/au-male/dizzy.mp3","./audio/au-male/explain.mp3","./audio/au-male/help-me.mp3","./audio/au-male/help.mp3","./audio/au-male/interpreter.mp3","./audio/au-male/no.mp3","./audio/au-male/not-sure.mp3","./audio/au-male/pain.mp3","./audio/au-male/position.mp3","./audio/au-male/question.mp3","./audio/au-male/quiet.mp3","./audio/au-male/repeat.mp3","./audio/au-male/sample.mp3","./audio/au-male/sick.mp3","./audio/au-male/stop.mp3","./audio/au-male/thanks.mp3","./audio/au-male/wait.mp3","./audio/au-male/yes.mp3","./audio/breathing.wav","./audio/gb-female/ask-me.mp3","./audio/gb-female/bathroom.mp3","./audio/gb-female/breathing.mp3","./audio/gb-female/correction.mp3","./audio/gb-female/dizzy.mp3","./audio/gb-female/explain.mp3","./audio/gb-female/help-me.mp3","./audio/gb-female/help.mp3","./audio/gb-female/interpreter.mp3","./audio/gb-female/no.mp3","./audio/gb-female/not-sure.mp3","./audio/gb-female/pain.mp3","./audio/gb-female/position.mp3","./audio/gb-female/question.mp3","./audio/gb-female/quiet.mp3","./audio/gb-female/repeat.mp3","./audio/gb-female/sample.mp3","./audio/gb-female/sick.mp3","./audio/gb-female/stop.mp3","./audio/gb-female/thanks.mp3","./audio/gb-female/wait.mp3","./audio/gb-female/yes.mp3","./audio/gb-male/ask-me.mp3","./audio/gb-male/bathroom.mp3","./audio/gb-male/breathing.mp3","./audio/gb-male/correction.mp3","./audio/gb-male/dizzy.mp3","./audio/gb-male/explain.mp3","./audio/gb-male/help-me.mp3","./audio/gb-male/help.mp3","./audio/gb-male/interpreter.mp3","./audio/gb-male/no.mp3","./audio/gb-male/not-sure.mp3","./audio/gb-male/pain.mp3","./audio/gb-male/position.mp3","./audio/gb-male/question.mp3","./audio/gb-male/quiet.mp3","./audio/gb-male/repeat.mp3","./audio/gb-male/sample.mp3","./audio/gb-male/sick.mp3","./audio/gb-male/stop.mp3","./audio/gb-male/thanks.mp3","./audio/gb-male/wait.mp3","./audio/gb-male/yes.mp3","./audio/help-me.wav","./audio/help.wav","./audio/no.wav","./audio/not-sure.wav","./audio/stop.wav","./audio/thanks.wav","./audio/us-female/ask-me.mp3","./audio/us-female/bathroom.mp3","./audio/us-female/breathing.mp3","./audio/us-female/correction.mp3","./audio/us-female/dizzy.mp3","./audio/us-female/explain.mp3","./audio/us-female/help-me.mp3","./audio/us-female/help.mp3","./audio/us-female/interpreter.mp3","./audio/us-female/no.mp3","./audio/us-female/not-sure.mp3","./audio/us-female/pain.mp3","./audio/us-female/position.mp3","./audio/us-female/question.mp3","./audio/us-female/quiet.mp3","./audio/us-female/repeat.mp3","./audio/us-female/sample.mp3","./audio/us-female/sick.mp3","./audio/us-female/stop.mp3","./audio/us-female/thanks.mp3","./audio/us-female/wait.mp3","./audio/us-female/yes.mp3","./audio/us-male/ask-me.mp3","./audio/us-male/bathroom.mp3","./audio/us-male/breathing.mp3","./audio/us-male/correction.mp3","./audio/us-male/dizzy.mp3","./audio/us-male/explain.mp3","./audio/us-male/help-me.mp3","./audio/us-male/help.mp3","./audio/us-male/interpreter.mp3","./audio/us-male/no.mp3","./audio/us-male/not-sure.mp3","./audio/us-male/pain.mp3","./audio/us-male/position.mp3","./audio/us-male/question.mp3","./audio/us-male/quiet.mp3","./audio/us-male/repeat.mp3","./audio/us-male/sample.mp3","./audio/us-male/sick.mp3","./audio/us-male/stop.mp3","./audio/us-male/thanks.mp3","./audio/us-male/wait.mp3","./audio/us-male/yes.mp3","./audio/wait.wav","./audio/yes.wav","./icons/apple-touch.png","./icons/icon-192.png","./icons/icon-512.png","./icons/mark.png","./icons/maskable-512.png","./index.html","./manifest.webmanifest","./model.js","./output.js","./style.css","./update.js","./voices.js"];
const scope = self.registration.scope;
const prefix = 'say-it-here-shell:' + scope + ':';
const cacheName = prefix + RELEASE;
const shellURL = new URL('./index.html', scope).href;
const startURL = new URL('./', scope).href;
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

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const navigation = request.mode === 'navigate' && (url.href === startURL || url.href === shellURL);
  if (!navigation && !urls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(navigation ? shellURL : url.href);
    if (!cached) return fetch(request);
    const range = request.headers.get('Range');
    if (range && /\.(?:wav|mp3)$/i.test(url.pathname)) return audioRange(cached, range);
    return cached;
  })());
});
