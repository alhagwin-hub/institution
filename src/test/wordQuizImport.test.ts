import { describe, it, expect } from "vitest";
import { parseQuizText } from "@/lib/wordQuizImport";

describe("parseQuizText", () => {
  it("reads mcq with starred correct option", () => {
    const r = parseQuizText("1. ما عاصمة السعودية؟\nأ) جدة\nب) الرياض *\nج) مكة");
    expect(r).toHaveLength(1);
    expect(r[0].question_type).toBe("mcq");
    expect(r[0].options).toEqual(["جدة", "الرياض", "مكة"]);
    expect(r[0].correct_index).toBe(1);
  });
  it("reads true/false, short answer and essay", () => {
    const r = parseQuizText("1) الشمس نجم\nأ) صح *\nب) خطأ\n2- كم 2+2؟\nالإجابة: 4\n3. اشرح أهمية التخطيط");
    expect(r.map((q) => q.question_type)).toEqual(["true_false", "short_answer", "essay"]);
    expect(r[0].correct_index).toBe(0);
    expect(r[1].correct_text).toBe("4");
  });
});
