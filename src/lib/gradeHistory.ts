// Shared helpers for the permanent grade record (grade_archive).
// Every final grade is snapshotted there, so deleting a quiz, a retake or a
// section change never erases a learner's earlier course results.

export type ArchiveRow = {
  id: string;
  user_id: string;
  student_name: string | null;
  source: "quiz" | "assignment" | "manual" | string;
  kind: string;
  title: string;
  score: number | string;
  max_score: number | string;
  section_id: string | null;
  section_name: string | null;
  course_title: string | null;
  status: "active" | "replaced" | "removed" | string;
  graded_at: string;
};

export type GradeItem = {
  id: string;
  title: string;
  kindLabel: string;
  score: number;
  max: number;
  status: string;
  gradedAt: string;
};

export type GradeGroup = {
  key: string;
  courseTitle: string;
  sectionName: string;
  items: GradeItem[];
  score: number;
  max: number;
  pct: number;
  lastGradedAt: string;
};

const MANUAL_KIND: Record<string, string> = {
  exam: "اختبار حضوري",
  oral: "اختبار محادثة",
  listening: "اختبار استماع",
  participation: "مشاركة",
  other: "أخرى",
};

export const gradeKindLabel = (row: Pick<ArchiveRow, "source" | "kind">) => {
  if (row.source === "quiz") return row.kind === "assignment" ? "واجب إلكتروني" : "اختبار إلكتروني";
  if (row.source === "assignment") return "واجب";
  return MANUAL_KIND[row.kind] || row.kind;
};

const pct = (score: number, max: number) => (max > 0 ? Math.round((score / max) * 100) : 0);

/** Only active grades count toward totals; replaced attempts stay visible as history; removed ones are hidden. */
export const countsTowardTotal = (status: string) => status === "active";

export const groupGradeHistory = (rows: ArchiveRow[], opts: { includeReplaced?: boolean } = {}): GradeGroup[] => {
  const groups = new Map<string, GradeGroup>();
  for (const r of rows) {
    if (r.status === "removed") continue;
    if (r.status === "replaced" && !opts.includeReplaced) continue;
    const courseTitle = r.course_title?.trim() || "مقرر غير محدد";
    const sectionName = r.section_name?.trim() || "";
    const key = r.section_id || `${courseTitle}::${sectionName}`;
    let g = groups.get(key);
    if (!g) {
      g = { key, courseTitle, sectionName, items: [], score: 0, max: 0, pct: 0, lastGradedAt: r.graded_at };
      groups.set(key, g);
    }
    const score = Number(r.score) || 0;
    const max = Number(r.max_score) || 0;
    g.items.push({ id: r.id, title: r.title, kindLabel: gradeKindLabel(r), score, max, status: r.status, gradedAt: r.graded_at });
    if (countsTowardTotal(r.status)) {
      g.score += score;
      g.max += max;
    }
    if (r.graded_at > g.lastGradedAt) g.lastGradedAt = r.graded_at;
  }
  const list = [...groups.values()];
  list.forEach((g) => {
    g.pct = pct(g.score, g.max);
    g.items.sort((a, b) => a.gradedAt.localeCompare(b.gradedAt));
  });
  // newest course first, so the current quarter is on top and earlier quarters follow
  return list.sort((a, b) => b.lastGradedAt.localeCompare(a.lastGradedAt));
};

export const overallTotals = (groups: GradeGroup[]) => {
  const score = groups.reduce((s, g) => s + g.score, 0);
  const max = groups.reduce((s, g) => s + g.max, 0);
  return { score, max, pct: pct(score, max) };
};

/** Load every archive row matching a filter, paging past the 1000-row API limit. */
export const fetchAllArchiveRows = async (
  query: (from: number, to: number) => PromiseLike<{ data: unknown[] | null; error: { message: string } | null }>,
) => {
  const out: ArchiveRow[] = [];
  const page = 1000;
  for (let from = 0; from < 20000; from += page) {
    const { data, error } = await query(from, from + page - 1);
    if (error) throw new Error(error.message);
    const rows = (data || []) as ArchiveRow[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;
};
