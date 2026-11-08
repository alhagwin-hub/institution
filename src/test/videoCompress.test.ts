import { describe, it, expect } from "vitest";
import { compressionSize, estimateCompressedBytes, worthUsingCompressed } from "@/lib/videoCompress";

describe("lecture video compression", () => {
  it("scales a 1080p recording down to 1280x720", () => {
    expect(compressionSize(1920, 1080)).toEqual({ width: 1280, height: 720 });
  });
  it("never enlarges a recording that is already 720p or smaller", () => {
    expect(compressionSize(1280, 720)).toBeNull();
    expect(compressionSize(854, 480)).toBeNull();
  });
  it("estimates about 690 MB for a two-hour lecture", () => {
    const mb = estimateCompressedBytes(2 * 3600) / 1048576;
    expect(mb).toBeGreaterThan(600);
    expect(mb).toBeLessThan(720);
  });
  it("keeps the original when compression saves less than 15%", () => {
    expect(worthUsingCompressed(1000, 900)).toBe(false);
    expect(worthUsingCompressed(1000, 500)).toBe(true);
  });
});
