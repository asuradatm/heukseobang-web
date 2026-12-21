// 흑서방사주 웹앱 - 오프라인에서도 열리도록 앱 파일을 저장해 둠
// 인터넷이 되면 항상 최신 파일을 먼저 받아요 (Claude API·글꼴 요청은 건드리지 않음)
const CACHE = 'heukseobang-v1';
const FILES = [
  './', './index.html', './result.html', './popup.css', './popup.js', './result.css', './result.js', './app.css',
  './lib/platform.js', './lib/ref.js', './lib/engine.js', './lib/api.js', './lib/prompts.js', './lib/local.js', './lib/charts.js',
  './icons/icon48.png', './icons/icon32.png', './icons/apple-touch-icon.png', './icons/icon192.png', './manifest.webmanifest'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // API·글꼴은 그대로 통과
  e.respondWith(
    fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
  );
});
