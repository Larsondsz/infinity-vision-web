/* INFINITY VISION - offline start.
   Put this file in the SAME folder as index.html on GitHub Pages.
   - The app page: network first (always the newest version when the connection is good),
     but if the network is slower than 4 seconds or offline, the saved copy opens at once.
   - Firebase / Excel / map libraries and fonts: saved on first use, then opened from the phone.
   - Database traffic (Firestore, Realtime Database, sign-in) is never touched by this file. */
const CACHE = 'iv-sw-v1';
const LIB_HOSTS = ['www.gstatic.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net'];
const PRECACHE_LIBS = [
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx-populate/1.21.0/xlsx-populate.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
  'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&family=Barlow+Semi+Condensed:wght@600;700&display=swap'
];

const pageKey = u => { const x = new URL(u); return new Request(x.origin + x.pathname); };

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.allSettled([c.add(new Request('./', { cache: 'reload' })), ...PRECACHE_LIBS.map(u => c.add(u))]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function pageFirst(req) {
  const c = await caches.open(CACHE), key = pageKey(req.url);
  const net = fetch(req).then(r => { if (r && r.ok) c.put(key, r.clone()); return r; });
  const hit = await c.match(key);
  if (!hit) return net;
  return Promise.race([net.catch(() => hit), new Promise(res => setTimeout(() => res(hit), 4000))]);
}

async function libFirst(req) {
  const c = await caches.open(CACHE), hit = await c.match(req);
  if (hit) return hit;
  const r = await fetch(req);
  if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone());
  return r;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === self.location.origin) {
    if (u.pathname.endsWith('/sw.js')) return;
    e.respondWith(pageFirst(req));
  } else if (LIB_HOSTS.includes(u.hostname)) {
    e.respondWith(libFirst(req));
  }
});
