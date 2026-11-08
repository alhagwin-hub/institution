import { describe, expect, it, beforeEach, vi } from "vitest";

// jsdom does not always provide crypto.randomUUID, which the uploader relies on.
if (typeof crypto === "undefined" || typeof crypto.randomUUID !== "function") {
  vi.stubGlobal("crypto", { ...(crypto as unknown as object), randomUUID: () => "9b2f6a1c-7d3e-4c5a-8b21-1f0e9d8c7b6a" });
}

const upload = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "11111111-1111-4111-8111-111111111111" } } }) },
    storage: { from: () => ({ upload }) },
  },
}));
vi.mock("@/lib/privateMedia", () => ({
  getPrivateMediaUrl: async (bucket: string, path: string) => `/private-media/${bucket}/${path}`,
}));

import { courseMaterialError, uploadCourseMaterial, courseMaterialUrl, isStoredCourseMaterial } from "@/lib/courseMaterials";

const TRAINER = "11111111-1111-4111-8111-111111111111";
const SECTION = "22222222-2222-4222-8222-222222222222";
const makeFile = (name: string, size = 10) => new File([new Uint8Array(size)], name, { type: "application/pdf" });

describe("course material files", () => {
  beforeEach(() => upload.mockClear());

  it("accepts a PDF worksheet", () => {
    expect(courseMaterialError(makeFile("worksheet.pdf"))).toBeNull();
  });

  it("refuses a file type that is not a document, image, audio or video", () => {
    expect(courseMaterialError(makeFile("homework.exe"))).toContain("نوع الملف غير مدعوم");
    expect(courseMaterialError(makeFile("noextension"))).toContain("نوع الملف غير مدعوم");
  });

  const sized = (name: string, size: number) => {
    const f = makeFile(name, 1);
    Object.defineProperty(f, "size", { value: size });
    return f;
  };

  it("accepts files up to the 5 GB maximum", () => {
    expect(courseMaterialError(sized("lecture.mp4", 51 * 1024 * 1024))).toBeNull();
    expect(courseMaterialError(sized("lecture.mp4", 5 * 1024 * 1024 * 1024))).toBeNull();
  });

  it("refuses a file larger than 5 GB and an empty file", () => {
    expect(courseMaterialError(sized("huge.mp4", 5 * 1024 * 1024 * 1024 + 1))).toContain("جيجابايت");
    expect(courseMaterialError(makeFile("empty.pdf", 0))).toContain("فارغ");
  });

  it("stores an uploaded file inside the trainer's own course-materials folder for that section", async () => {
    upload.mockResolvedValue({ error: null });
    const result = await uploadCourseMaterial(makeFile("worksheet.pdf"), SECTION);
    const [path] = upload.mock.calls[0];
    expect(path).toMatch(new RegExp(`^${TRAINER}/course-materials/${SECTION}/[0-9a-f-]+\\.pdf$`));
    expect(result).toEqual({ path, name: "worksheet.pdf" });
  });

  it("does not reach storage when the file breaks the rules", async () => {
    await expect(uploadCourseMaterial(makeFile("virus.exe"), SECTION)).rejects.toThrow("نوع الملف غير مدعوم");
    expect(upload).not.toHaveBeenCalled();
  });

  it("opens stored files through the protected route but keeps pasted links as they are", async () => {
    const stored = `${TRAINER}/course-materials/${SECTION}/abc.pdf`;
    expect(isStoredCourseMaterial(stored)).toBe(true);
    expect(isStoredCourseMaterial("https://files.example.com/a.pdf")).toBe(false);
    expect(await courseMaterialUrl(stored)).toBe(`/private-media/task-media/${stored}`);
    expect(await courseMaterialUrl("https://files.example.com/a.pdf")).toBe("https://files.example.com/a.pdf");
    expect(await courseMaterialUrl("")).toBeNull();
  });
});
