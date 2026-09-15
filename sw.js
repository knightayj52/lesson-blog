/* 수업 기록 블로그 도우미 · 영쌤클래스 — 서비스 워커
   © 2026 영쌤클래스 · 교육용으로 제작 · 무단 복제·재배포 금지 */
var VERSION = 'v3';
var SHELL = 'shell-' + VERSION;   // 앱 자체 파일
var ASSET = 'asset-' + VERSION;   // 외부 라이브러리·모델·교육과정 데이터

var SHELL_FILES = ['./', './index.html', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

// 캐시해 두면 재실행이 빨라지는 외부 자원 (얼굴 모델, 폰트, 라이브러리, 성취기준 데이터)
var ASSET_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'knightayj52.github.io', 'raw.githubusercontent.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) { return c.addAll(SHELL_FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== SHELL && k !== ASSET) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;                          // API 호출(POST)은 건드리지 않음
  var url = new URL(req.url);
  if (/generativelanguage\.googleapis\.com|googleapis\.com|accounts\.google\.com|docs\.google\.com/.test(url.hostname)) return;   // Gemini·구글 로그인·시트 호출은 항상 네트워크

  // 앱 화면: 네트워크 우선 → 실패 시 캐시 (새 버전이 바로 반영되도록)
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(SHELL).then(function (c) { c.put('./index.html', copy); }); return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }

  var sameOrigin = url.origin === self.location.origin;
  var cacheable = sameOrigin || ASSET_HOSTS.indexOf(url.hostname) >= 0;
  if (!cacheable) return;

  // 그 외 자원: 캐시 우선 → 없으면 네트워크 후 저장
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(sameOrigin ? SHELL : ASSET).then(function (c) { c.put(req, copy); });
      }
      return res;
    });
  }).catch(function () { return caches.match(req); }));
});
