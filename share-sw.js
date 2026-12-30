/*
 * 柏捷工地：接「分享」進來的檔案（使用者 2026-12-30「不能再LINE點開然後上傳嗎?」；Android 從主畫面圖示打開的網頁版）
 * LINE 裡的檔案按「分享」→「柏捷工地」：手機把檔案丟到 ./share/，這裡先放在這支手機（IndexedDB），再打開 ./?share=1，
 * 由網頁問放哪個工地、哪個資料夾，傳好就刪掉。檔案只在這支手機，不會自己傳出去。
 * 只管 ./share/ 這一個網址，其他網頁請求都不碰（不影響網頁更新；通知是另一支 firebase-messaging-sw.js）。
 * 只有開發者、老闆的手機會登記這一支（index.html 的 shrSetup）。
 */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

function put(v) {
  return new Promise(function (ok, bad) {
    var q = indexedDB.open('bojieShare', 1);
    q.onupgradeneeded = function () { q.result.createObjectStore('s'); };
    q.onerror = function () { bad(q.error); };
    q.onsuccess = function () {
      var db = q.result, tx = db.transaction('s', 'readwrite');
      tx.objectStore('s').put(v, 'in');
      tx.oncomplete = function () { db.close(); ok(); };
      tx.onerror = tx.onabort = function () { db.close(); bad(tx.error); };
    };
  });
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'POST' || new URL(e.request.url).origin !== self.location.origin) return;
  var home = new URL('../', self.registration.scope).href;
  e.respondWith(e.request.formData().then(function (fd) {
    var fs = fd.getAll('files').filter(function (f) { return f && typeof f !== 'string' && f.size > 0; });
    if (!fs.length) return Response.redirect(home + '?share=0', 303);
    return put({ at: Date.now(), files: fs.slice(0, 10).map(function (f) { return { name: f.name || '', type: f.type || '', blob: f }; }), more: Math.max(0, fs.length - 10) })
      .then(function () { return Response.redirect(home + '?share=1', 303); });
  }).catch(function () { return Response.redirect(home + '?share=0', 303); }));
});
