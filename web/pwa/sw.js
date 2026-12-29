// Service Worker: guarda o app no aparelho para abrir sem internet.
// Ao publicar uma versão nova, mude o número abaixo.
const CACHE = "metas2027-v2.6.0";
const ARQUIVOS = ["./", "index.html", "manifest.json", "icone-192.png", "icone-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("metas2027-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // nuvem passa direto
  // Página: tenta a rede (pega atualização) e cai para a cópia. Resto: cópia primeiro.
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CACHE).then((x) => x.put("index.html", c))); }
      return r;
    }).catch(() => caches.match("index.html")));
  } else e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
