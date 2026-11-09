import { describe, it, expect } from "vitest";
import { compressionSize, createBlobWriter, estimateCompressedBytes, worthUsingCompressed } from "@/lib/videoCompress";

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
  it("builds the compressed file from pieces and applies late header patches", async () => {
    const w = createBlobWriter();
    w.write(0, new Uint8Array([1, 2, 3, 4]));
    w.write(4, new Uint8Array([5, 6, 7, 8]));
    w.write(2, new Uint8Array([9, 9])); // header size patch
    w.write(6, new Uint8Array([7, 7, 10])); // overlaps the end and extends it
    const buf = await new Promise<ArrayBuffer>((res) => {
      const r = new FileReader();
      r.onload = () => res(r.result as ArrayBuffer);
      r.readAsArrayBuffer(w.toBlob());
    });
    const bytes = new Uint8Array(buf);
    expect(Array.from(bytes)).toEqual([1, 2, 9, 9, 5, 6, 7, 7, 10]);
    expect(w.size).toBe(9);
  });
});
