import { describe, it, expect } from "vitest";
import { normalizeRecordingLink } from "@/lib/recordingLink";

describe("normalizeRecordingLink", () => {
  it("keeps a YouTube link", () => {
    expect(normalizeRecordingLink(" https://youtu.be/abc123 ")).toBe("https://youtu.be/abc123");
  });
  it("adds https to a bare Google Drive link", () => {
    expect(normalizeRecordingLink("drive.google.com/file/d/xyz/view")).toBe("https://drive.google.com/file/d/xyz/view");
  });
  it("upgrades http to https", () => {
    expect(normalizeRecordingLink("http://onedrive.live.com/x")).toBe("https://onedrive.live.com/x");
  });
  it("rejects script links", () => {
    expect(normalizeRecordingLink("javascript:alert(1)")).toBeNull();
  });
  it("rejects empty text and words without a domain", () => {
    expect(normalizeRecordingLink("")).toBeNull();
    expect(normalizeRecordingLink("المحاضرة")).toBeNull();
  });
});
