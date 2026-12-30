// 语文大冒险 Service Worker：缓存 app shell，支持离线打开。
const CACHE = 'chinese-v5';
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
  // 其他跨域请求（如 Google Fonts 字体）不拦截：离线时字体加载失败自动回退系统字体，不影响页面
  if (new URL(event.request.url).origin !== self.location.origin) return;
  // 网络优先：有网时永远拿最新版，避免旧缓存让修复迟迟不生效；离线才用缓存
  event.respondWith(
    fetch(event.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return res;
    }).catch(() => caches.match(event.request))
  );
});
