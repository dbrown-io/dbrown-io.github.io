// Keeps the site on the device, so a second visit opens at once and works with
// no signal. GitHub Pages lets a browser keep files for ten minutes only.
// pages.js says what to keep and in what order. The version is the ?v= that
// every page uses, so a new one starts a new store.
const V = new URL(location).searchParams.get('v'), STORE = 'site-' + V;
const HOME = new URL('./', location).pathname, OURS = /^([^/]*|(3d|images|fonts)\/.+)$/;
let behind = false; // a newer page has arrived and this store is out of date

const isPage = (u) => /(^|\/)([^/.]*|[^/]*\.html)$/.test(u.pathname);
const key = (url) => { const u = new URL(url, location); u.hash = ''; if (isPage(u)) { u.search = ''; if (u.pathname.endsWith('/')) u.pathname += 'index.html'; } return u.href; };
const good = (r) => r && r.status === 200 && r.type === 'basic';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));

// Pages come from the network, so news shows at once, and from the store when
// that is slow or there is no signal.
async function page(req) {
  const store = await caches.open(STORE), saved = await store.match(key(req.url));
  // no-cache asks if it has changed, and costs next to nothing if it has not.
  const net = fetch(req.url, { cache: 'no-cache' }).then(async (r) => {
    if (r.redirected) return fetch(req);
    if (!good(r)) return r;
    const v = ((await r.clone().text()).match(/site\.js\?v=(\d+)/) || [])[1];
    if (v === V) await store.put(key(req.url), r.clone()); else if (v) behind = true;
    return r;
  });
  if (!saved) return net;
  const slow = new Promise((done) => setTimeout(done, 1200, saved));
  return Promise.race([net.catch(() => saved), slow]);
}
// Everything else comes from the store first.
async function file(req) {
  const store = await caches.open(STORE), saved = !behind && await store.match(key(req.url));
  if (saved) return saved;
  // Asked for afresh: the browser's own copy may be from before an update.
  const r = await fetch(req.url, { cache: 'no-cache' });
  if (good(r) && !behind) store.put(key(req.url), r.clone()).catch(() => {});
  return r;
}
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(HOME) || !OURS.test(u.pathname.slice(HOME.length)) || e.request.headers.has('range')) return;
  if (u.pathname.endsWith('/sw.js')) return;
  e.respondWith(isPage(u) ? page(e.request) : file(e.request));
});

// Put one file in the store. If the last version had it and it has not
// changed, it is moved over and not downloaded again.
async function keep(url) {
  const store = await caches.open(STORE), k = key(url);
  if (await store.match(k)) return;
  const old = await caches.match(k), tag = old && old.headers.get('etag');
  let r = await fetch(k, tag ? { cache: 'no-store', headers: { 'If-None-Match': tag } } : { cache: 'no-cache' });
  if (r.status === 304 && old) r = old;
  if (r.status !== 200) return;
  if (isPage(new URL(k)) && !(await r.clone().text()).includes('site.js?v=' + V + '"')) return;
  await store.put(k, r);
}
let line = Promise.resolve();
self.addEventListener('message', (e) => {
  const { files = [], done } = e.data || {};
  line = line.then(async () => {
    const todo = [...files];
    await Promise.all([1, 2, 3, 4].map(async () => { while (todo.length) await keep(todo.shift()).catch(() => {}); }));
    if (done) for (const n of await caches.keys()) if (n.startsWith('site-') && n !== STORE) await caches.delete(n);
  });
  e.waitUntil(line);
});
