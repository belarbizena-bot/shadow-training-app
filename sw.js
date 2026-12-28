// © 2026 Zenaghi Belarbi. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite.
// Shadow Training : fonctionnement hors connexion (minuteur, fiches, 3D).
// Ne met JAMAIS en cache les appels à Supabase ou à l'IA (données privées) :
// seuls les fichiers de l'appli (même site) et les librairies jsdelivr sont gardés.
const VER = "st-v59";
const SHELL = ["./", "index.html", "reg.js", "config.js", "backend.js", "data.js", "legal.js", "anim.js", "app.js", "pose.js", "live.js", "viewer3d.js", "clubs.js", "offre.js", "debut.js", "defi.js", "xp.js", "partage.js", "pro.js", "hero-ring.jpg", "icon-192.png", "manifest.json", "3d/poster.jpg"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) (await caches.open(VER)).put(req, res.clone());
  return res;
}
async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res.ok) (await caches.open(VER)).put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") { const home = await caches.match("index.html"); if (home) return home; }
    throw err;
  }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    // Gros fichiers qui ne changent pas : modèle MediaPipe et boxeur 3D
    if (/\/(mp|3d)\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
    e.respondWith(networkFirst(req));
    return;
  }
  // Librairies publiques versionnées (three.js, MediaPipe, supabase-js)
  if (url.hostname === "cdn.jsdelivr.net") { e.respondWith(networkFirst(req)); return; }
  // Tout le reste (Supabase, IA, polices…) : réseau direct, jamais mis en cache.
});
