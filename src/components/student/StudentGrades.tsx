import { useQuery } from "@tanstack/react-query";
import { Award, BookOpen, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllArchiveRows, groupGradeHistory, overallTotals } from "@/lib/gradeHistory";

const StudentGrades = ({ userId }: { userId: string }) => {
  const { data, isLoading } = useQuery({
    queryKey: ["student-grades", userId],
    refetchInterval: 20000,
    queryFn: async () => {
      const rows = await fetchAllArchiveRows((from, to) =>
        supabase
          .from("grade_archive")
          .select("id, user_id, student_name, source, kind, title, score, max_score, section_id, section_name, course_title, status, graded_at")
          .eq("user_id", userId)
          .eq("status", "active")
          .order("graded_at", { ascending: true })
          .range(from, to),
      );
      const groups = groupGradeHistory(rows);
      return { groups, total: overallTotals(groups) };
    },
    enabled: !!userId,
  });

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }
  if (!data || data.groups.length === 0) return null;

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2 className="text-lg font-bold text-foreground inline-flex items-center gap-2">
          <Award className="w-5 h-5 text-primary" /> سجل درجاتي
        </h2>
        <span className="text-xs font-black px-3 py-1 rounded-full bg-primary/10 text-primary">
          المجموع الكلي: {data.total.score} / {data.total.max} ({data.total.pct}%)
        </span>
      </div>
      <p className="text-[11px] text-muted-foreground mb-3">
        درجات كل المقررات محفوظة هنا بشكل دائم، بما فيها المقررات السابقة.
      </p>
      <div className="space-y-3">
        {data.groups.map((g) => (
          <div key={g.key} className="card-modern p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="min-w-0">
                <span className="text-sm font-bold inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-primary shrink-0" />
                  <span className="truncate">{g.courseTitle}</span>
                </span>
                {g.sectionName && <span className="text-[10px] text-muted-foreground block truncate">{g.sectionName}</span>}
              </div>
              <span className="text-xs font-black px-3 py-1 rounded-full bg-primary/10 text-primary shrink-0">
                {g.score} / {g.max} ({g.pct}%)
              </span>
            </div>
            <div className="divide-y divide-border">
              {g.items.map((i) => (
                <div key={i.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <span className="text-sm font-semibold block truncate">{i.title}</span>
                    <span className="text-[10px] text-muted-foreground">{i.kindLabel}</span>
                  </div>
                  <span className="text-sm font-bold shrink-0">{i.score} / {i.max}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StudentGrades;
