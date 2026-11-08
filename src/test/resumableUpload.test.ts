import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { pickResumable } from "@/lib/resumableUpload";

const now = Date.parse("2026-11-08T18:00:00Z");
const prev = (objectName: string, hoursAgo: number, bucketName = "lecture-recordings") => ({
  metadata: { bucketName, objectName },
  creationTime: new Date(now - hoursAgo * 3600_000).toISOString(),
});

describe("pickResumable", () => {
  it("continues an earlier upload of the same file in the trainer's own folder", () => {
    const p = pickResumable([prev("u1/external/a.mp4", 2)], "lecture-recordings", "u1/external/", now);
    expect(p?.metadata.objectName).toBe("u1/external/a.mp4");
  });
  it("never continues into another trainer's folder", () => {
    expect(pickResumable([prev("u2/external/a.mp4", 1)], "lecture-recordings", "u1/external/", now)).toBeNull();
  });
  it("ignores uploads older than the 24 hour storage window", () => {
    expect(pickResumable([prev("u1/external/a.mp4", 25)], "lecture-recordings", "u1/external/", now)).toBeNull();
  });
  it("ignores uploads to a different bucket", () => {
    expect(pickResumable([prev("u1/external/a.mp4", 1, "task-media")], "lecture-recordings", "u1/external/", now)).toBeNull();
  });
});
