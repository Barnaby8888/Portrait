const CACHE = 'portrait-shell-v6';
const root = self.registration.scope;
const url = name => new URL(name, root).href;
const page = url('index.html?v=6');
const shell = [page, url('manifest.webmanifest?v=3'), ...['icon-180.png','icon-192.png','icon-512.png'].map(name => url(name+'?v=2'))];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(shell.map(u => new Request(u,{cache:'reload'})));
  if (!(await (await cache.match(page)).text()).includes('draggable="false"')) throw Error('Waiting for The Answer update');
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k === 'portrait-shell-v1' || k === 'portrait-shell-v2' || k === 'portrait-shell-v3' || k === 'portrait-shell-v4' || k === 'portrait-shell-v5');
  await self.clients.claim();
  if (old.length) {
    await Promise.all(old.map(k => caches.delete(k)));
    // Reload existing windows once to apply the new sizing.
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
