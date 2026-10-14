import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Inbox, Loader2, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { QuizResults } from "./TrainerQuizzes";

type Row = { id: string; title: string; kind: string; pending: number; graded: number };

const TrainerSubmissions = ({ userId }: { userId: string }) => {
  const [open, setOpen] = useState<string | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["trainer-submissions", userId],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data: quizzes, error } = await supabase
        .from("quizzes").select("id, title, kind").eq("trainer_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      const ids = (quizzes || []).map((q) => q.id);
      if (!ids.length) return [] as Row[];
      const { data: subs, error: e2 } = await supabase
        .from("quiz_submissions").select("quiz_id, needs_review").in("quiz_id", ids);
      if (e2) throw e2;
      return (quizzes || []).map((q) => {
        const s = (subs || []).filter((x) => x.quiz_id === q.id);
        return { id: q.id, title: q.title, kind: q.kind, pending: s.filter((x) => x.needs_review).length, graded: s.filter((x) => !x.needs_review).length };
      }).filter((r) => r.pending + r.graded > 0)
        .sort((a, b) => b.pending - a.pending) as Row[];
    },
  });

  if (isLoading) return <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  const totalPending = (data || []).reduce((t, r) => t + r.pending, 0);

  return (
    <div className="space-y-4">
      <h2 className="font-bold text-sm inline-flex items-center gap-2">
        <Inbox className="w-4 h-4 text-primary" /> التسليمات — بانتظار التصحيح: {totalPending}
      </h2>
      {!data || data.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <p className="text-sm text-muted-foreground">لا توجد تسليمات بعد.</p>
        </div>
      ) : data.map((r) => (
        <div key={r.id} className="bg-card rounded-2xl border border-border">
          <button onClick={() => setOpen(open === r.id ? null : r.id)} className="w-full flex items-center justify-between gap-3 p-4 text-start">
            <div className="min-w-0">
              <p className="text-sm font-bold truncate">{r.title}</p>
              <p className="text-[11px] text-muted-foreground">{r.kind === "assignment" ? "واجب" : "اختبار"} · مصحّح {r.graded}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {r.pending > 0 && <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700">بانتظار التصحيح {r.pending}</span>}
              <ChevronDown className={`w-4 h-4 transition-transform ${open === r.id ? "rotate-180" : ""}`} />
            </div>
          </button>
          {open === r.id && <div className="px-4 pb-4"><QuizResults quizId={r.id} /></div>}
        </div>
      ))}
    </div>
  );
};

export default TrainerSubmissions;
