// Rotate only AQL's asset cache so returning devices receive the new entry style.
const CACHE = 'vesa-aql-2026-12-12-examples-r4';
const VIVID_FILES = ['/css/vesa-app-vivid.css','/js/vesa-app-vivid.js','/assets/app-icons-3d/aql.webp'];
const ASSETS = [
  './',
  './index.html',
  './service-worker.js',
  '../../js/auth.js?v=20261010-uniform',
  '../../js/preferences.js?v=20261010-uniform',
  '../../js/vesa-workspace-shell.js?v=20261013-platform-g09',
  '../../css/vesa-workspace.css?v=20261013-platform-g09',
  '../../css/vesa-app-vivid.css?v=1',
  '../../js/vesa-app-vivid.js?v=1',
  '../../assets/app-icons-3d/aql.webp'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(ASSETS.map(asset=>(asset==='./'||asset==='./index.html'||asset.startsWith('../../css/vesa-workspace.css')||asset.startsWith('../../css/vesa-app-vivid.css')) ? new Request(asset,{cache:'reload'}) : asset)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.map(key => key.startsWith('vesa-aql-') && key !== CACHE ? caches.delete(key) : null)))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const shared = ['/js/auth.js','/js/preferences.js','/js/vesa-workspace-shell.js','/css/vesa-workspace.css'].includes(url.pathname) || VIVID_FILES.includes(url.pathname);
  if (!url.pathname.startsWith('/apps/aql/') && !shared) return;
  // An online navigation should not remain on a previous home document. The
  // installed exact bundle still provides the offline fallback; no app records are read.
  if (event.request.mode === 'navigate' && ['/apps/aql/','/apps/aql/index.html'].includes(url.pathname)) {
    event.respondWith(fetch(event.request,{cache:'no-cache'}).then(response => {
      if (!response.ok) throw new Error('AQL page unavailable');
      return response;
    }).catch(() => caches.open(CACHE).then(cache => cache.match('./index.html'))));
    return;
  }
  event.respondWith(
    caches.open(CACHE).then(cache=>cache.match(event.request)).then(cached => cached || fetch(event.request).then(response => {
      if (response.ok && url.origin === self.location.origin) {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.open(CACHE).then(cache=>cache.match(shared ? event.request : './index.html'))))
  );
});
