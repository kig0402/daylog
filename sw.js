/* 데이로그(DayLog) v1.1.1 (asset r2) — 오프라인 PWA 서비스워커
 * 앱 셸 + 로컬 샘플 사진 + r2-client.js를 캐시해서 인터넷 없이도 100% 열린다.
 * (Firebase SDK·Worker 통신은 외부 출처이므로 캐시하지 않는다 — 오프라인에서도 앱은 로컬/샘플 모드로 열린다.)
 */
const CACHE = "daylog-v1.1.2";
const CORE = [
  "./",
  "./index.html",
  "./styles.css?v=1.1.2",
  "./sample-data.js",
  "./samples/dayone-sample.js",
  "./r2-client.js?v=1.1.2",
  "./app.js?v=1.1.2",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./assets/p01.jpg", "./assets/p02.jpg", "./assets/p03.jpg", "./assets/p04.jpg", "./assets/p05.jpg",
  "./assets/p06.jpg", "./assets/p07.jpg", "./assets/p08.jpg", "./assets/p09.jpg", "./assets/p10.jpg",
  "./assets/p11.jpg", "./assets/p12.jpg", "./assets/p13.jpg", "./assets/p14.jpg", "./assets/p15.jpg",
  "./assets/p16.jpg", "./assets/p17.jpg", "./assets/p18.jpg", "./assets/p19.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match("./index.html"));
    })
  );
});
