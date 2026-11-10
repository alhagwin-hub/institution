import { describe, expect, it } from "vitest";
import { groupGradeHistory, overallTotals, type ArchiveRow } from "@/lib/gradeHistory";

const row = (p: Partial<ArchiveRow>): ArchiveRow => ({
  id: Math.random().toString(36),
  user_id: "u1",
  student_name: "طالبة",
  source: "quiz",
  kind: "quiz",
  title: "اختبار",
  score: 0,
  max_score: 10,
  section_id: "s1",
  section_name: "شعبة",
  course_title: "مقرر",
  status: "active",
  graded_at: "2026-09-01T00:00:00Z",
  ...p,
});

describe("grade history", () => {
  it("keeps last quarter's course grades as their own group next to the new quarter", () => {
    const groups = groupGradeHistory([
      row({ section_id: "old", course_title: "تحليل الوظائف", score: 8, graded_at: "2026-08-01T00:00:00Z" }),
      row({ section_id: "new", course_title: "الأجور والتعويضات", score: 6, graded_at: "2026-11-01T00:00:00Z" }),
    ]);
    expect(groups.map((g) => g.courseTitle)).toEqual(["الأجور والتعويضات", "تحليل الوظائف"]);
    expect(groups[1].score).toBe(8);
  });

  it("keeps a grade whose quiz no longer exists in its course group", () => {
    const groups = groupGradeHistory([row({ section_id: "old", score: 9, max_score: 10 })]);
    expect(groups[0].score).toBe(9);
    expect(groups[0].max).toBe(10);
  });

  it("excludes a replaced retake attempt from totals but can still list it", () => {
    const rows = [
      row({ score: 2, status: "replaced" }),
      row({ score: 9, status: "active" }),
    ];
    expect(groupGradeHistory(rows)[0].items).toHaveLength(1);
    const withHistory = groupGradeHistory(rows, { includeReplaced: true });
    expect(withHistory[0].items).toHaveLength(2);
    expect(withHistory[0].score).toBe(9);
  });

  it("hides removed manual grades", () => {
    expect(groupGradeHistory([row({ status: "removed" })])).toEqual([]);
  });

  it("sums all courses into the overall total", () => {
    const groups = groupGradeHistory([
      row({ section_id: "a", score: 8, max_score: 10 }),
      row({ section_id: "b", score: 30, max_score: 40 }),
    ]);
    expect(overallTotals(groups)).toEqual({ score: 38, max: 50, pct: 76 });
  });
});
