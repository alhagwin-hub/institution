import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: vi.fn() } },
}));

import { supabase } from "@/integrations/supabase/client";
import { fetchPrivateMediaBlob, privateMediaEndpoint } from "@/lib/privateMedia";

const getSession = supabase.auth.getSession as unknown as ReturnType<typeof vi.fn>;

afterEach(() => { vi.unstubAllGlobals(); getSession.mockReset(); });

describe("direct private media download", () => {
  it("sends the current session token on every request without caching", async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: "tok-1" } } });
    const fetchMock = vi.fn().mockResolvedValue(new Response("abc", { status: 200, headers: { "content-type": "audio/mpeg" } }));
    vi.stubGlobal("fetch", fetchMock);
    const blob = await fetchPrivateMediaBlob("task-media", "owner/quiz/a.mp3");
    expect(await blob.text()).toBe("abc");
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toContain("/functions/v1/private-media?bucket=task-media&path=owner%2Fquiz%2Fa.mp3");
    expect(options.headers.Authorization).toBe("Bearer tok-1");
    expect(options.cache).toBe("no-store");
  });

  it("refuses to download when signed out", async () => {
    getSession.mockResolvedValue({ data: { session: null } });
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchPrivateMediaBlob("task-media", "owner/quiz/a.mp3")).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fails instead of returning a denied file", async () => {
    getSession.mockResolvedValue({ data: { session: { access_token: "tok" } } });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    await expect(fetchPrivateMediaBlob("task-media", "owner/quiz/a.mp3")).rejects.toThrow("403");
  });

  it("rejects path traversal", async () => {
    await expect(fetchPrivateMediaBlob("task-media", "owner/../x.mp3")).rejects.toThrow();
    expect(privateMediaEndpoint("https://b", "task-media", "a/b c.mp3")).toBe("https://b/functions/v1/private-media?bucket=task-media&path=a%2Fb%20c.mp3");
  });
});
