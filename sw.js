/* Central Muse: service worker leve.
   Guarda só a casca da página para abrir rápido.
   Nunca guarda dados de empresas, respostas, senhas nem chamadas de API:
   tudo que é /api/ vai sempre direto para a rede. */
const CACHE = "central-muse-shell-v1";
const SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icone-central-muse-256.png",
  "/icone-pwa-192.png",
  "/icone-pwa-512.png",
  "/apple-touch-icon.png",
  "/qrcode.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return; // API: sempre rede, nunca cache

  // Casca: rede primeiro para pegar atualização na hora; cache só como reserva.
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && SHELL.includes(url.pathname)) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(url.pathname, copy));
        }
        return res;
      })
      .catch(() => caches.match(url.pathname === "/" ? "/index.html" : url.pathname))
  );
});
