const CACHE = 'scempyy-pwa-v26';
const AUDIO_CACHE = 'scempyy-audio-v1';
const LYRICS_CACHE = 'scempyy-lyrics-v1';
const STATIC = [
  '/',
  '/about/',
  '/music/',
  '/music/party/',
  '/browser/',
  '/admin/',
  '/style.css',
  '/script.js',
  '/manifest.json',
  '/radio/tracks.json',
  '/radio/clean_punjabi.json',
  '/radio/maa_emotional.json',
  '/assets/fonts/fonts.css',
  '/assets/fa/all.min.css',
  '/assets/build-badge.js',
  '/assets/site-hud.js'
];

const cachingInFlight = new Set();

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE && k !== AUDIO_CACHE && k !== LYRICS_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

async function serveRangeFromCached(cachedRes, rangeHeader) {
  const buf = await cachedRes.arrayBuffer();
  const total = buf.byteLength;
  const contentType = cachedRes.headers.get('Content-Type') || 'audio/mpeg';
  if (!rangeHeader) {
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': String(total),
        'Accept-Ranges': 'bytes'
      }
    });
  }
  const m = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  const start = m ? parseInt(m[1], 10) : 0;
  const end = m && m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
  const slice = buf.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    headers: {
      'Content-Type': contentType,
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(slice.byteLength),
      'Accept-Ranges': 'bytes'
    }
  });
}

async function handleAudioStream(request) {
  const cacheKey = request.url;
  const audioCache = await caches.open(AUDIO_CACHE);
  const cached = await audioCache.match(cacheKey);
  if (cached) {
    return serveRangeFromCached(cached, request.headers.get('Range'));
  }

  try {
    const res = await fetch(request);
    if (res.status === 200) {
      audioCache.put(cacheKey, res.clone()).catch(() => {});
    } else if (res.status === 206 && !cachingInFlight.has(cacheKey)) {
      cachingInFlight.add(cacheKey);
      fetch(cacheKey, { mode: 'cors' })
        .then((fullRes) => {
          if (fullRes.ok && fullRes.status === 200) {
            return audioCache.put(cacheKey, fullRes);
          }
        })
        .catch(() => {})
        .finally(() => cachingInFlight.delete(cacheKey));
    }
    return res;
  } catch (err) {
    const fallback = await audioCache.match(cacheKey);
    if (fallback) return serveRangeFromCached(fallback, request.headers.get('Range'));
    throw err;
  }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);

  // Let browser/WebView handle /api/music/stream Range requests & 302 redirects natively

  // Lyrics caching for offline playback
  if (u.pathname === '/api/music/lyrics') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(LYRICS_CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.open(LYRICS_CACHE).then((c) => c.match(e.request)))
    );
    return;
  }

  if (u.origin !== location.origin || u.pathname.startsWith('/api/')) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((m) => m || caches.match(u.pathname)))
  );
});
