import { describe, expect, it, vi } from "vitest";
import { signAnswerImage } from "../../supabase/functions/grade-quiz/attachment";

const mockDb = (owned: boolean | null, error: unknown = null) => {
  const sign = vi.fn().mockResolvedValue({ data: { signedUrl: "https://example.test/image" } });
  return { rpc: vi.fn().mockResolvedValue({ data: owned, error }),
    storage: { from: vi.fn().mockReturnValue({ createSignedUrl: sign }) }, sign };
};

describe("grading attachment ownership", () => {
  it("signs a verified student-owned attachment", async () => {
    const db = mockDb(true);
    expect(await signAnswerImage(db, "student/answers/image.png", "student")).toBe("https://example.test/image");
    expect(db.rpc).toHaveBeenCalledWith("quiz_grading_attachment_owned", { _path: "student/answers/image.png", _owner_id: "student" });
    expect(db.sign).toHaveBeenCalledWith("student/answers/image.png", 120);
  });
  it.each([[false, null], [null, null], [true, new Error("unavailable")]])("never signs unverified files", async (owned, error) => {
    const db = mockDb(owned as boolean | null, error);
    expect(await signAnswerImage(db, "other/answers/image.png", "student")).toBeNull();
    expect(db.sign).not.toHaveBeenCalled();
  });
  it.each([null, 42, "", "student/../other/image.png", "student/%2e%2e/image.png", "student\\image.png", "/image.png"])("rejects malformed paths: %s", async path => {
    const db = mockDb(true);
    expect(await signAnswerImage(db, path, "student")).toBeNull();
    expect(db.rpc).not.toHaveBeenCalled();
    expect(db.sign).not.toHaveBeenCalled();
  });
});