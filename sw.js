// 모먼트리듬 오프라인 저장
// 인터넷이 되면 항상 새 화면을 받고, 안 되면 마지막으로 저장한 화면을 보여줘요.
const CACHE = 'moment-rhythm-v2';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  // 예전 이름의 저장소는 지워요
  for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !font) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // 우리 화면은 휴대폰에 저장된 예전 것을 쓰지 말고 항상 GitHub에 새것이 있는지 확인해요
      const res = await fetch(req, same ? { cache: 'no-cache' } : undefined);
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      // 화면 주소로 들어왔으면 저장해 둔 index.html을 보여줘요
      if (req.mode === 'navigate') {
        const page = (await cache.match('./')) || (await cache.match('./index.html'));
        if (page) return page;
      }
      throw err;
    }
  })());
});
