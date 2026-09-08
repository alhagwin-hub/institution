import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ClipboardList, CalendarDays, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type Quiz = {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  due_at: string | null;
};

type Question = { id: string; question: string; options: string[]; points: number; sort_order: number };

const StudentQuizzes = ({ userId }: { userId: string }) => {
  const qc = useQueryClient();
  const [active, setActive] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ["student-quizzes", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("id, title, description, duration_minutes, due_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Quiz[];
    },
  });

  const { data: submissions } = useQuery({
    queryKey: ["student-quiz-submissions", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_submissions").select("quiz_id, score, total").eq("user_id", userId);
      if (error) throw error;
      return data as { quiz_id: string; score: number; total: number }[];
    },
  });

  const { data: questions, isLoading: loadingQuestions } = useQuery({
    queryKey: ["student-quiz-questions", active?.id],
    enabled: !!active,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_quiz_questions_for_student", { _quiz_id: active!.id });
      if (error) throw error;
      return ((data || []) as unknown as { id: string; question: string; options: unknown; points: number; sort_order: number }[])
        .map((q) => ({ ...q, options: (q.options as string[]) || [] })) as Question[];
    },
  });

  const submitMut = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("submit_quiz", {
        _quiz_id: active!.id,
        _answers: answers as unknown as Record<string, number>,
      });
      if (error) throw error;
      return (data as unknown as { score: number; total: number }[])?.[0];
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["student-quiz-submissions", userId] });
      toast.success(res ? `تم التسليم — درجتك ${res.score} من ${res.total}` : "تم تسليم الاختبار");
      setActive(null);
      setAnswers({});
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return null;
  if (!quizzes || quizzes.length === 0) return null;

  const subMap = new Map((submissions || []).map((s) => [s.quiz_id, s]));

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <ClipboardList className="w-5 h-5 text-primary" /> اختباراتي
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {quizzes.map((q) => {
          const sub = subMap.get(q.id);
          return (
            <div key={q.id} className="card-modern p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-card-foreground line-clamp-1">{q.title}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                  {q.duration_minutes && <span>{q.duration_minutes} دقيقة</span>}
                  {q.due_at && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> {new Date(q.due_at).toLocaleDateString("ar")}
                    </span>
                  )}
                </div>
              </div>
              {sub ? (
                <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {sub.score} / {sub.total}
                </span>
              ) : (
                <button
                  onClick={() => { setActive(q); setAnswers({}); }}
                  className="shrink-0 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  ابدأ
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={!!active} onOpenChange={(v) => !v && setActive(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>{active?.title}</DialogTitle></DialogHeader>
          {active?.description && <p className="text-xs text-muted-foreground">{active.description}</p>}
          {loadingQuestions ? (
            <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : (
            <div className="space-y-4">
              {(questions || []).map((q, i) => (
                <div key={q.id} className="border border-border rounded-2xl p-4 space-y-2">
                  <p className="text-sm font-bold">{i + 1}. {q.question}</p>
                  {q.options.map((opt, oi) => (
                    <label key={oi} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers[q.id] === oi}
                        onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                        className="w-4 h-4 accent-primary"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <button onClick={() => setActive(null)} className="px-4 py-2 rounded-lg border border-border text-sm">إغلاق</button>
            <button
              onClick={() => submitMut.mutate()}
              disabled={submitMut.isPending || !questions || questions.length === 0 || Object.keys(answers).length < (questions?.length || 0)}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {submitMut.isPending ? "جارٍ التسليم…" : "تسليم الاختبار"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentQuizzes;
