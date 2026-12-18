// Hai Duong Maritime - Service Worker (hdmaritime.com.vn)
// File THẬT, đặt cùng thư mục với index.html. Trình duyệt chỉ nhận bản SW mới
// khi nội dung file này đổi: mỗi lần thay ảnh hoặc font (cùng tên file) thì tăng
// VERSION bên dưới để xóa cache cũ.
//
// - Trang HTML: network-first (luôn lấy bản mới nhất, cache chỉ dùng khi mất mạng).
// - open-tonnage.json, fleet-data.pdf: luôn lấy từ server, không cache.
// - Ảnh, font, file tĩnh khác: cache-first (tải nhanh, lưu dần theo lúc dùng).
// - Request sang domain khác (Cloudflare Analytics...): không can thiệp.

const VERSION = 'V1.6.0';
const CACHE = 'hd-maritime-' + VERSION;
const NO_CACHE = ['/open-tonnage.json', '/fleet-data.pdf'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(['./', './open-tonnage.html']); })
      .catch(function () {})
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NO_CACHE.indexOf(url.pathname) !== -1) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (r) {
        if (r && r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }));
        }
        return r;
      }).catch(function () {
        return caches.match(req, { ignoreSearch: true }).then(function (r) {
          return r || caches.match('./');
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;
      return fetch(req).then(function (r) {
        if (r && r.ok) {
          const copy = r.clone();
          e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(req, copy); }));
        }
        return r;
      });
    })
  );
});
