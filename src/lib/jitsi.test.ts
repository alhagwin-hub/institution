import { describe, expect, it } from "vitest";
import { withLectureConfig } from "./jitsi";

const toolbarFor = (role: "trainer" | "student") => {
  const url = withLectureConfig("https://meet.jit.si/BBF-test", role);
  const fragment = new URLSearchParams(url.split("#")[1]);
  return JSON.parse(fragment.get("config.toolbarButtons") || "[]") as string[];
};

describe("lecture toolbar", () => {
  it("offers students microphone, chat, and leave controls only", () => {
    expect(toolbarFor("student")).toEqual(["microphone", "chat", "hangup"]);
  });

  it("keeps screen sharing in the trainer toolbar, not the student toolbar", () => {
    expect(toolbarFor("trainer")).toContain("desktop");
    expect(toolbarFor("student")).not.toContain("desktop");
  });
});
describe("lecture audio", () => {
  const frag = (role: "trainer" | "student") => new URLSearchParams(withLectureConfig("https://meet.jit.si/BBF-test", role).split("#")[1]);
  it("students join with their mic muted", () => {
    expect(frag("student").get("config.startWithAudioMuted")).toBe("true");
  });
  it("trainer joins with mic on", () => {
    expect(frag("trainer").get("config.startWithAudioMuted")).toBeNull();
  });
});

describe("join screen", () => {
  const frag = (role: "trainer" | "student") => new URLSearchParams(withLectureConfig("https://meet.jit.si/BBF-test", role).split("#")[1]);
  it("students see the join screen", () => expect(frag("student").get("config.prejoinConfig.enabled")).toBe("true"));
  it("trainers skip the join screen", () => expect(frag("trainer").get("config.prejoinConfig.enabled")).toBe("false"));
});

describe("mobile browser entry", () => {
  it.each(["student", "trainer"] as const)("keeps %s in the browser without changing the active room", (role) => {
    const url = withLectureConfig("https://meet.jit.si/BBF-existing-room", role);
    const fragment = new URLSearchParams(url.split("#")[1]);
    expect(url.split("#")[0]).toBe("https://meet.jit.si/BBF-existing-room");
    expect(fragment.get("config.disableDeepLinking")).toBe("true");
    expect(fragment.get("config.deeplinking.disabled")).toBe("true");
  });
});
