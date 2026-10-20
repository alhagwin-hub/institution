import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// jsdom's browser Headers implementation filters Range in this VM fixture.
class TestHeaders {
  private values = new Map<string, string>();
  constructor(init: Record<string, string> = {}) { for (const [k, v] of Object.entries(init)) this.set(k, v); }
  set(k: string, v: string) { this.values.set(k.toLowerCase(), v); }
  get(k: string) { return this.values.get(k.toLowerCase()) ?? null; }
  has(k: string) { return this.values.has(k.toLowerCase()); }
  [Symbol.iterator]() { return this.values.entries(); }
}

const source = readFileSync("public/private-media-worker.js", "utf8");
async function requestMedia(session: unknown, range?: string) {
  const listeners: Record<string, Function> = {};
  let result: Promise<Response> | undefined;
  const client = { postMessage: (_: unknown, ports: any[]) => ports[0].reply(session) };
  const fetch = vi.fn().mockResolvedValue(new Response("part", { status: range ? 206 : 200, headers: { "content-type": "video/mp4", "content-range": "bytes 0-3/10" } }));
  class Channel {
    port1 = { onmessage: null as any, close() {} };
    port2 = { reply: (data: unknown) => this.port1.onmessage({ data }) };
  }
  runInNewContext(source, { self: { location: { origin: "https://app.test" },
    clients: { get: async () => client }, addEventListener: (name: string, cb: Function) => { listeners[name] = cb; } },
    URL, Response, Headers: TestHeaders, MessageChannel: Channel, setTimeout, clearTimeout, fetch });
  listeners.fetch({ clientId: "app", request: { url: "https://app.test/private-media/lecture-recordings/trainer/file.mp4", method: "GET", headers: { get: (name: string) => name === "range" ? range ?? null : null } },
    respondWith: (response: Promise<Response>) => { result = response; } });
  return { response: await result!, fetch };
}
describe("private media forwarding", () => {
  it("rejects signed-out requests without contacting storage", async () => {
    const { response, fetch } = await requestMedia(null);
    expect(response.status).toBe(401);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("forwards each range request with session auth and disables caching", async () => {
    const { response, fetch } = await requestMedia({ token: "test-token", key: "public-key", base: "https://storage.test" }, "bytes=0-3");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("https://storage.test/functions/v1/private-media?bucket=lecture-recordings&path=trainer%2Ffile.mp4");
    expect(options.headers.get("Authorization")).toBe("Bearer test-token");
    expect(options.headers.get("range")).toBe("bytes=0-3");
    expect(options.cache).toBe("no-store");
    expect(response.status).toBe(206);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await response.text()).toBe("part");
  });
  it("rechecks auth for a subsequent request after signing out", async () => {
    expect((await requestMedia({ token: "test", key: "public", base: "https://storage.test" })).response.status).toBe(200);
    expect((await requestMedia(null)).response.status).toBe(401);
  });
});