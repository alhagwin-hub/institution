import { describe, expect, it } from "vitest";
import { getOrStartLecture, type LectureSession, type LectureSessionStore } from "./lectureSession";

function makeStore(initial: LectureSession) {
  let state = { ...initial };
  let activations = 0;
  const store: LectureSessionStore = {
    read: async () => ({ ...state }),
    activate: async (_, previousUrl, newUrl) => {
      activations++;
      if (state.is_live || state.meet_url !== previousUrl) return false;
      state = { is_live: true, meet_url: newUrl };
      return true;
    },
  };
  return { store, end: () => { state.is_live = false; }, activations: () => activations };
}

describe("lecture session lifecycle", () => {
  const existing = "https://meet.jit.si/BBF-current";
  it("returns to the same ongoing lecture after a disconnect without writing a new meeting", async () => {
    const { store, activations } = makeStore({ is_live: true, meet_url: existing });
    expect(await getOrStartLecture(store, "section", () => "https://meet.jit.si/BBF-new")).toBe(existing);
    expect(activations()).toBe(0);
  });
  it("creates a different room only after explicitly ending the lecture", async () => {
    const { store, end } = makeStore({ is_live: true, meet_url: existing });
    end();
    const next = "https://meet.jit.si/BBF-next";
    expect(await getOrStartLecture(store, "section", () => next)).toBe(next);
    expect(await getOrStartLecture(store, "section", () => "unused")).toBe(next);
  });
  it("uses one saved room when two start clicks race", async () => {
    const { store } = makeStore({ is_live: false, meet_url: null });
    const results = await Promise.all([
      getOrStartLecture(store, "section", () => "https://meet.jit.si/BBF-first"),
      getOrStartLecture(store, "section", () => "https://meet.jit.si/BBF-second"),
    ]);
    expect(results).toEqual(["https://meet.jit.si/BBF-first", "https://meet.jit.si/BBF-first"]);
  });
  it("does not replace a broken link in an ongoing lecture", async () => {
    const { store, activations } = makeStore({ is_live: true, meet_url: null });
    await expect(getOrStartLecture(store, "section")).rejects.toThrow("رابط المحاضرة الجارية غير صالح");
    expect(activations()).toBe(0);
  });
});