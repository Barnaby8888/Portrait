const CACHE = 'portrait-shell-v2';
const root = self.registration.scope;
const url = name => new URL(name, root).href;
const page = url('index.html?v=2');
const shell = [page, ...['manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(name => url(name+'?v=2'))];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(shell.map(u => new Request(u,{cache:'reload'})));
  if (!(await (await cache.match(page)).text()).includes('id="viewer"')) throw Error('Waiting for Portrait update');
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const upgrading = await caches.has('portrait-shell-v1');
  await self.clients.claim();
  if (upgrading) {
    await caches.delete('portrait-shell-v1');
    // A v1 window still displays the old fixed-width page. Reload it once.
    const windows = await self.clients.matchAll({type:'window'});
    windows.filter(w => w.url.startsWith(root) && w.visibilityState === 'visible')
      .forEach(w => w.navigate(w.url).catch(() => {}));
  }
})()));
self.addEventListener('fetch', event => {
  const r = event.request;
  if (r.method !== 'GET' || !r.url.startsWith(root)) return;
  const key = r.mode === 'navigate' ? page : r.url;
  if (!shell.includes(key)) return;
  event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(key)) || fetch(r)));
});
