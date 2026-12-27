// 语文大冒险 Service Worker：缓存 app shell，支持离线打开。
const CACHE = 'chinese-v2';
const AUDIO_CACHE = 'chinese-audio-v1';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/questions.js',
  './js/pinyin.js',
  './js/visuals.js',
  './js/stories.js',
  './js/animals.js',
  './js/store.js',
  './icons/icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== AUDIO_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // 真人拼音音频：cache-first 运行时缓存（含跨域 opaque），听过的音节离线可再播
  if (event.request.url.includes('raw.githubusercontent.com/hugolpz/audio-cmn/')) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const res = await fetch(event.request);
        if (res.ok || res.type === 'opaque') cache.put(event.request, res.clone());
        return res;
      })
    );
    return;
  }
  // 其他跨域请求（如 Google Fonts 字体）不拦截
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const network = fetch(event.request).then((res) => {
        if (res.ok && new URL(event.request.url).origin === self.location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }).catch(() => cached);
      // 先用缓存快速打开，后台更新
      return cached || network;
    })
  );
});
