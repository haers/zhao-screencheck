const prefix = "screencheck:" + self.registration.scope + "|";
const key = prefix + version;
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(key)
      .then((cache) =>
        cache.addAll(
          files.map((path) => new Request(path, { cache: "reload" })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== key) await caches.delete(k);
      await clients.claim();
    })(),
  );
self.onfetch = (e) => {
  const request = e.request;
  const root = self.registration.scope;
  if (request.method !== "GET" || !request.url.startsWith(root)) return;
  const path = request.url.slice(root.length).split("?")[0] || "./";
  const preview = request.mode === "navigate" && path === "preview.html";
  if (!preview && !files.includes(path)) return;
  e.respondWith(
    (async () => {
      const c = await caches.open(key);
      const cached = await c.match(
        preview ? new URL("index.html", root).href : request,
        { ignoreSearch: true },
      );
      if (request.mode === "navigate" || path === "ScreenCheck.html") {
        try {
          const live = await fetch(request, { cache: "no-cache" });
          if (
            live.ok &&
            live.headers.get("content-type")?.includes("text/html")
          )
            return live;
          if (!cached) return live;
        } catch (err) {
          if (!cached) throw err;
        }
      }
      return cached || fetch(request);
    })(),
  );
};
