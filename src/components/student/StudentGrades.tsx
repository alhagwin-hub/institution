import { useQuery } from "@tanstack/react-query";
import { Award, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Item = { title: string; kind: string; score: number; max: number };

const KIND_LABEL: Record<string, string> = {
  exam: "اختبار حضوري",
  oral: "اختبار محادثة",
  listening: "اختبار استماع",
  participation: "مشاركة",
  other: "أخرى",
};

const StudentGrades = ({ userId }: { userId: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["student-grades", userId],
    refetchInterval: 20000,
    queryFn: async () => {
      const [{ data: manual }, { data: quizSubs }, { data: assignSubs }] = await Promise.all([
        supabase.from("grade_entries").select("title, kind, score, max_score, graded_at").eq("user_id", userId).order("graded_at", { ascending: false }),
        supabase.from("quiz_submissions").select("quiz_id, score, total, needs_review, quizzes(title)").eq("user_id", userId).eq("needs_review", false),
        supabase.from("assignment_submissions").select("assignment_id, grade, assignments(title, max_points)").eq("user_id", userId),
      ]);

      const items: Item[] = [];
      (manual || []).forEach((m: any) => items.push({ title: m.title, kind: KIND_LABEL[m.kind] || m.kind, score: Number(m.score), max: Number(m.max_score) }));
      (quizSubs || []).filter((q: any) => !q.needs_review).forEach((q: any) => items.push({ title: q.quizzes?.title || "اختبار", kind: "اختبار إلكتروني", score: Number(q.score), max: Number(q.total) }));
      (assignSubs || []).forEach((a: any) => {
        if (a.grade !== null) items.push({ title: a.assignments?.title || "واجب", kind: "واجب", score: Number(a.grade), max: Number(a.assignments?.max_points || 10) });
      });

      const score = items.reduce((s, i) => s + i.score, 0);
      const max = items.reduce((s, i) => s + i.max, 0);
      return { items, score, max, pct: max > 0 ? Math.round((score / max) * 100) : 0 };
    },
    enabled: !!userId,
  });

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }
  if (!data || data.items.length === 0) return null;

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <Award className="w-5 h-5 text-primary" /> درجاتي
      </h2>
      <div className="card-modern p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="text-xs text-muted-foreground">المجموع الكلي</span>
          <span className="text-sm font-black px-3 py-1 rounded-full bg-primary/10 text-primary">
            {data.score} / {data.max} ({data.pct}%)
          </span>
        </div>
        <div className="divide-y divide-border">
          {data.items.map((i, idx) => (
            <div key={idx} className="flex items-center justify-between gap-3 py-2.5">
              <div className="min-w-0">
                <span className="text-sm font-semibold block truncate">{i.title}</span>
                <span className="text-[10px] text-muted-foreground">{i.kind}</span>
              </div>
              <span className="text-sm font-bold shrink-0">{i.score} / {i.max}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentGrades;
