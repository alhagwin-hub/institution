import { describe, expect, it } from "vitest";
import { breadcrumb, childFolders, countInside, descendantFolderIds, filesIn, folderNameError } from "@/lib/contentTree";

const folders = [
  { id: "unit1", parent_id: null, name: "الوحدة 1" },
  { id: "unit2", parent_id: null, name: "الوحدة 2" },
  { id: "lessons", parent_id: "unit1", name: "الدروس" },
  { id: "audio", parent_id: "lessons", name: "صوتيات" },
];
const files = [
  { id: "f1", folder_id: "unit1", name: "مقدمة.pdf" },
  { id: "f2", folder_id: "lessons", name: "درس.docx" },
  { id: "f3", folder_id: "audio", name: "استماع.mp3" },
  { id: "f4", folder_id: null, name: "الخطة.pdf" },
];

describe("content folders", () => {
  it("lists only the folders directly inside a folder", () => {
    expect(childFolders(folders, null).map((f) => f.id)).toEqual(["unit1", "unit2"]);
    expect(childFolders(folders, "unit1").map((f) => f.id)).toEqual(["lessons"]);
  });

  it("allows a folder inside a folder inside a folder", () => {
    expect(breadcrumb(folders, "audio").map((f) => f.id)).toEqual(["unit1", "lessons", "audio"]);
  });

  it("keeps each file under its own folder", () => {
    expect(filesIn(files, "lessons").map((f) => f.id)).toEqual(["f2"]);
    expect(filesIn(files, null).map((f) => f.id)).toEqual(["f4"]);
  });

  it("counts everything nested inside a folder before it is deleted", () => {
    expect(descendantFolderIds(folders, "unit1").sort()).toEqual(["audio", "lessons", "unit1"]);
    expect(countInside(folders, files, "unit1")).toEqual({ folders: 2, files: 3 });
  });

  it("refuses an empty name and a duplicate name in the same place", () => {
    expect(folderNameError("  ", folders, null)).toContain("اكتب");
    expect(folderNameError("الوحدة 1", folders, null)).toContain("بنفس الاسم");
    expect(folderNameError("الوحدة 1", folders, "unit2")).toBeNull();
    expect(folderNameError("الوحدة 1", folders, null, "unit1")).toBeNull();
  });

  it("does not loop forever on broken folder data", () => {
    const loop = [
      { id: "a", parent_id: "b", name: "a" },
      { id: "b", parent_id: "a", name: "b" },
    ];
    expect(breadcrumb(loop, "a").length).toBe(2);
    expect(descendantFolderIds(loop, "a").sort()).toEqual(["a", "b"]);
  });
});
