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