import { describe, it, expect } from "vitest";
import { RECORDING_TYPES } from "@/components/common/TaskMedia";

const pick = (supported: string[]) => RECORDING_TYPES.find((t) => supported.includes(t));

describe("voice answer recording format", () => {
  it("chooses MP4 on Safari even when WebM is also offered", () => {
    expect(pick(["audio/webm;codecs=opus", "audio/webm", "audio/mp4"])).toBe("audio/mp4");
  });
  it("falls back to WebM where MP4 recording is unavailable", () => {
    expect(pick(["audio/webm;codecs=opus", "audio/webm"])).toBe("audio/webm;codecs=opus");
  });
});
