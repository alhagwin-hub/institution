import { describe, it, expect } from "vitest";
import { parseQuizText, quizHtmlToText } from "@/lib/wordQuizImport";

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

describe("Word automatic numbering", () => {
  it("reads questions and options numbered by Word's list feature (nested lists)", () => {
    const html = "<ol><li>ما عاصمة السعودية؟<ol><li>جدة</li><li>الرياض *</li></ol></li><li>اشرحي أهمية التخطيط</li></ol>";
    const r = parseQuizText(quizHtmlToText(html));
    expect(r).toHaveLength(2);
    expect(r[0].options).toEqual(["جدة", "الرياض"]);
    expect(r[0].correct_index).toBe(1);
    expect(r[1].question_type).toBe("essay");
  });
  it("reads options that Word put in a separate list after each question", () => {
    const html = "<ol><li>كم 2+2؟</li></ol><ol><li>3</li><li>4 *</li><li>5</li></ol><ol><li>كم 3+3؟</li></ol><ol><li>6 *</li><li>7</li></ol>";
    const r = parseQuizText(quizHtmlToText(html));
    expect(r).toHaveLength(2);
    expect(r[0].options).toEqual(["3", "4", "5"]);
    expect(r[0].correct_index).toBe(1);
    expect(r[1].options).toEqual(["6", "7"]);
    expect(r[1].correct_index).toBe(0);
  });
  it("reads a typed question followed by Word-numbered options", () => {
    const r = parseQuizText(quizHtmlToText("<p>1. الشمس نجم</p><ol><li>صح *</li><li>خطأ</li></ol>"));
    expect(r).toHaveLength(1);
    expect(r[0].question_type).toBe("true_false");
  });
});
