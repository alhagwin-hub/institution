import { describe, expect, it } from "vitest";
import { moveQuestion } from "@/lib/questionOrder";

describe("ترتيب أسئلة الاختبارات والواجبات", () => {
  const questions = [
    { id: "a", question: "الأول", options: ["أ", "ب"], correct_index: 1, points: 3, media_url: "audio-a" },
    { id: "b", question: "الثاني", options: ["ج", "د"], correct_index: 0, points: 5, media_url: "image-b" },
    { id: "c", question: "الثالث", options: [], correct_index: null, points: 2, media_url: null },
  ];
  it("ينقل السؤال لأسفل مع خياراته وإجابته ودرجته ومرفقه دون تغيير الأصل", () => {
    const moved = moveQuestion(questions, 0, 2);
    expect(moved).toEqual([questions[1], questions[2], questions[0]]);
    expect(moved[2]).toBe(questions[0]);
    expect(questions.map((q) => q.id)).toEqual(["a", "b", "c"]);
  });
  it("ينقل السؤال لأعلى ويحتفظ بالمعرفات التي يحفظ بها الترتيب", () => {
    expect(moveQuestion(questions, 2, 0).map((q, i) => ({ id: q.id, sort_order: i + 1 })))
      .toEqual([{ id: "c", sort_order: 1 }, { id: "a", sort_order: 2 }, { id: "b", sort_order: 3 }]);
  });
  it("يتجاهل إلغاء السحب أو المواضع خارج القائمة", () => {
    expect(moveQuestion(questions, 0, -1)).toBe(questions);
    expect(moveQuestion(questions, 0, 3)).toBe(questions);
    expect(moveQuestion(questions, 1, 1)).toBe(questions);
  });
});