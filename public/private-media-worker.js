/* No media cache or reusable storage signatures. Each request uses fresh auth. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith("/private-media/")) return;
  event.respondWith((async () => {
    const client = await self.clients.get(event.clientId);
    if (!client) return new Response("Please open this file from the signed-in app", { status: 401 });
    const channel = new MessageChannel();
    const session = await new Promise(resolve => {
      const timer = setTimeout(() => resolve(null), 5000);
      channel.port1.onmessage = e => { clearTimeout(timer); resolve(e.data); channel.port1.close(); };
      client.postMessage({ type: "private-media-auth" }, [channel.port2]);
    });
    if (!session?.token || !session?.base || !session?.key) return new Response("Access denied", { status: 401 });
    const parts = url.pathname.slice("/private-media/".length).split("/");
    if (!["task-media", "lecture-recordings"].includes(parts[0])) return new Response("Invalid file", { status: 400 });
    const headers = new Headers({ Authorization: `Bearer ${session.token}`, apikey: session.key });
    const range = event.request.headers.get("range");
    if (range) headers.set("range", range);
    const result = await fetch(`${session.base}/storage/v1/object/authenticated/${parts.join("/")}`, {
      method: event.request.method, headers, cache: "no-store", redirect: "error",
    });
    const output = new Headers();
    for (const name of ["content-type", "content-length", "content-range", "accept-ranges", "content-disposition"]) {
      if (result.headers.has(name)) output.set(name, result.headers.get(name));
    }
    output.set("Cache-Control", "private, no-store");
    return new Response(result.body, { status: result.status, headers: output });
  })().catch(() => new Response("File unavailable", { status: 503 })));
});