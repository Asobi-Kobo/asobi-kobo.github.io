/* 旧 /yojijukugo/ キャッシュファースト SW (yoji-b0df076f) 用の最小退役 Service Worker
   目的:
   - 旧キャッシュ（yoji-*）のみ削除し、同一オリジンの他キャッシュ（genai-quiz-* 等）は一切触れない
   - clients.claim() の後に同一スコープの既存ウィンドウを再読み込みして新版ページへ切り替える
   - 自分自身を解除（unregister）し、以後は通常の HTTP 取得にする */
self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  var scope = self.registration.scope;
  e.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (k) { return k.indexOf('yoji-') === 0; })
            .map(function (k) { return caches.delete(k); })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
      .then(function () {
        return self.clients.matchAll({ type: 'window', includeUncontrolled: false });
      })
      .then(function (clients) {
        return self.registration.unregister().then(function () {
          clients.forEach(function (c) {
            if (c && c.url.indexOf(scope) === 0 && typeof c.navigate === 'function') {
              c.navigate(c.url).catch(function () {});
            }
          });
        });
      })
  );
});
