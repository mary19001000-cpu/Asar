const CACHE_NAME = 'asaar-syria-v9';

const CORE_ASSETS = ['./', './index.html', './manifest.json'];
const OPTIONAL_ASSETS = ['./icon.svg', './icon-192.png', './icon-512.png'];

const CACHE_FIRST_HOSTS = new Set([
    'tile.openstreetmap.org',
    'server.arcgisonline.com',
    'tile.opentopomap.org',
    'basemaps.cartocdn.com',
    'dh.gu.se',
    'cawm.lib.uiowa.edu',
    'cdnjs.cloudflare.com',
    'unpkg.com',
    'fonts.googleapis.com',
    'fonts.gstatic.com'
]);

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await cache.addAll(CORE_ASSETS);
        for (const url of OPTIONAL_ASSETS) {
            try { await cache.add(url); }
            catch (e) { console.warn('[SW] تعذّر كاش:', url, e.message); }
        }
    })());
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    if (url.hostname === 'generativelanguage.googleapis.com') return;

    if (CACHE_FIRST_HOSTS.has(url.hostname)) {
        event.respondWith(
            caches.open(CACHE_NAME).then(async (cache) => {
                const cached = await cache.match(req);
                if (cached) return cached;
                const fresh = await fetch(req).catch(() => null);
                if (fresh && fresh.ok) cache.put(req, fresh.clone());
                return fresh || cached;
            })
        );
        return;
    }

    event.respondWith(
        fetch(req)
            .then(res => {
                if (res && res.ok) {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then(c => c.put(req, clone));
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
