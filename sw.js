// 超級大支旅遊 離線快取（版本 202612281657，node 產生GitHub版.js 自動更新）
const V = 'dazhi-202612281657';
const SHELL = ['./', 'index.html', 'logo.jpg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'office1.jpg', 'office2.jpg'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== 'dazhi-data' && k !== 'dazhi-ext').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 後台資料：先抓新的（新增的店馬上看得到）；6 秒還沒回來、後台出錯或沒網路才先給上次的，新的抓到了存起來下次用
  // （原本「先給上次的、背景更新」在 iPhone 常常背景沒抓完就被收掉，一直卡在舊資料，2026-12-22 改）
  if (url.hostname === 'script.google.com') {
    e.respondWith(caches.open('dazhi-data').then(c => c.match(req.url).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) c.put(req.url, r.clone()); return r; });
      if (!hit) return net;
      e.waitUntil(net.catch(() => {}));
      return Promise.race([net.then(r => r.ok ? r : hit, () => hit), new Promise(ok => setTimeout(() => ok(hit), 6000))]);
    })));
    return;
  }
  // 自己的網頁：先抓新的，沒網路才用快取
  if (url.origin === location.origin) {
    e.respondWith(fetch(req, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('index.html'))));
    return;
  }
  // 地圖程式、字型、店家照片：用過就留著
  if (/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com|drive\.google\.com|googleusercontent\.com|unpkg\.com|openfreemap\.org/.test(url.hostname)) {
    e.respondWith(caches.open('dazhi-ext').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }))));
  }
});
