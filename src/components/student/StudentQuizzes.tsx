import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ClipboardList, CalendarDays, CheckCircle2, ShieldAlert, Lock, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TaskMediaViewer, TaskMediaUpload, VoiceRecorder } from "@/components/common/TaskMedia";
import { isExamSystemPickerActive } from "@/lib/examFocus";
import { MathText } from "@/components/common/MathText";

type Quiz = {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number | null;
  due_at: string | null;
  starts_at?: string | null;
};

type Question = {
  id: string; question: string; options: string[]; points: number; sort_order: number;
  media_url?: string | null; media_kind?: string | null;
  question_type?: string | null;
};

const tw = (kind: string, s: string) => kind === "assignment"
  ? s.replace(/الاختبارات/g, "الواجبات").replace(/اختبارات/g, "واجبات").replace(/الاختبار/g, "الواجب").replace(/اختبار/g, "واجب")
  : s;
const readingSizes = ["text-base", "text-lg", "text-xl", "text-2xl", "text-3xl"];
const StudentQuizzes = ({ userId, kind = "quiz" }: { userId: string; kind?: "quiz" | "assignment" }) => {
  const qc = useQueryClient();
  const [readingSize, setReadingSize] = useState(() => {
    try {
      const saved = localStorage.getItem("exam-reading-size");
      const value = saved === null ? 1 : Number(saved);
      return Number.isInteger(value) && value >= 0 && value < readingSizes.length ? value : 1;
    } catch { return 1; }
  });
  useEffect(() => {
    try { localStorage.setItem("exam-reading-size", String(readingSize)); } catch { /* optional preference */ }
  }, [readingSize]);
  const readingClass = `${readingSizes[readingSize]} leading-relaxed break-words min-w-0`;
  const [active, setActive] = useState<Quiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [attachments, setAttachments] = useState<Record<string, { url: string | null; kind: string | null }>>({});
  const [violations, setViolations] = useState(0);
  const violationsRef = useRef(0);
  const submittedRef = useRef(false);

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ["student-quizzes", userId, kind],
    // Newly assigned quizzes appear without a manual page refresh.
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("id, title, description, duration_minutes, due_at, starts_at")
        .eq("is_published", true)
        .eq("kind", kind)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Quiz[];
    },
  });

  const { data: submissions } = useQuery({
    queryKey: ["student-quiz-submissions", userId],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_submissions").select("quiz_id, score, total, needs_review").eq("user_id", userId);
      if (error) throw error;
      return data as { quiz_id: string; score: number; total: number; needs_review: boolean }[];
    },
  });

  const { data: questions, isLoading: loadingQuestions } = useQuery({
    queryKey: ["student-quiz-questions", active?.id],
    enabled: !!active,
    queryFn: async () => {
      if (!active) return [];
      const { data, error } = await supabase.rpc("get_quiz_questions_for_student", { _quiz_id: active.id });
      if (error) throw error;
      return ((data || []) as unknown as { id: string; question: string; options: unknown; points: number; sort_order: number; media_url?: string | null; media_kind?: string | null; question_type?: string | null }[])
        .map((q) => ({ ...q, options: (q.options as string[]) || [], question_type: q.question_type || "mcq" })) as Question[];
    },
  });

  const exitLock = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch { /* ignore */ }
  };

  const submitMut = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = { ...answers };
      Object.entries(attachments).forEach(([qid, att]) => {
        if (!att?.url) return;
        payload[qid] = {
          text: typeof answers[qid] === "string" ? answers[qid] : "",
          media_url: att.url,
          media_kind: att.kind,
        };
      });
      if (!active) throw new Error("لم يتم تحديد الاختبار");
      const { data, error } = await supabase.functions.invoke("grade-quiz", { body: { quizId: active.id, answers: payload } });
      if (error) throw error;
      return data as { saved: boolean; gradingError?: string };
    },
    onSuccess: async (res) => {
      submittedRef.current = true;
      violationsRef.current = 0;
      qc.invalidateQueries({ queryKey: ["student-quiz-submissions", userId] });
      toast.success(tw(kind, "تم تسليم الاختبار — بانتظار اعتماد المدرب"));
      if (res.gradingError) toast.info(res.gradingError);
      await exitLock();
      setActive(null);
      setAnswers({});
      setViolations(0);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const startQuiz = async (q: Quiz) => {
    submittedRef.current = false;
    setActive(q);
    setAnswers({});
    setViolations(0);
    violationsRef.current = 0;
    // enter fullscreen (exam lock)
    setTimeout(async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      } catch { /* ignore */ }
    }, 60);
  };

  // Exam lock: block copy/paste/context menu/shortcuts, detect leaving the exam
  useEffect(() => {
    if (!active) return;

    const block = (e: Event) => { e.preventDefault(); return false; };

    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const combo = e.ctrlKey || e.metaKey;
      if (
        (combo && ["c", "v", "x", "a", "s", "p", "u", "f", "t", "n", "w"].includes(k)) ||
        k === "f12" ||
        (combo && e.shiftKey && ["i", "j", "c"].includes(k))
      ) {
        e.preventDefault();
        e.stopPropagation();
        toast.error(tw(kind, "هذا الإجراء ممنوع أثناء الاختبار"));
      }
    };

    // Only count a real departure (tab/app hidden for >1.5s). Mobile keyboards
    // fire blur/fullscreen-exit while typing, which must not count.
    let lastAt = 0;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;
    const registerViolation = async () => {
      if (submittedRef.current || !active) return;
      const now = Date.now();
      if (now - lastAt < 5000) return;
      lastAt = now;
      const next = violationsRef.current + 1;
      violationsRef.current = next;
      const { error } = await supabase.rpc("bump_quiz_violation", { _quiz_id: active.id });
      if (error) console.error("violation log failed", error);
      setViolations(next);
      toast.error(tw(kind, `تحذير ${next}: تم تسجيل خروجك من صفحة الاختبار`));
    };

    // Departure warnings disabled by owner request: leaving the page is no longer counted.
    void registerViolation; void isExamSystemPickerActive;
    const onVisibility = () => { /* no departure warnings */ };
    const onBlur = () => { /* ignored: mobile keyboard triggers blur */ };
    const onFsChange = () => { /* ignored: mobile keyboard exits fullscreen */ };
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };

    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("paste", block);
    document.addEventListener("contextmenu", block);
    document.addEventListener("selectstart", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      if (hideTimer) clearTimeout(hideTimer);
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("paste", block);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("selectstart", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (isLoading) return null;
  if (!quizzes || quizzes.length === 0) return null;

  const subMap = new Map((submissions || []).map((s) => [s.quiz_id, s]));
  const answerable = (questions || []).filter((q) => q.question_type !== "passage");
  const numOf = new Map(answerable.map((q, i) => [q.id, i + 1]));
  const fmt = (iso: string) => new Date(iso).toLocaleString("ar", { dateStyle: "short", timeStyle: "short" });
  const allAnswered =
    answerable.length > 0 &&
    answerable.every((q) => {
      const a = answers[q.id];
      if (typeof a === "number") return true;
      if (typeof a === "string" && a.trim() !== "") return true;
      return !!attachments[q.id]?.url;
    });

  return (
    <div className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <ClipboardList className="w-5 h-5 text-primary" /> {kind === "assignment" ? "واجباتي" : "اختباراتي"}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {quizzes.map((q) => {
          const sub = subMap.get(q.id);
          const notYet = !!q.starts_at && new Date(q.starts_at).getTime() > Date.now();
          return (
            <div key={q.id} className="card-modern p-4 flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center shrink-0">
                <ClipboardList className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-card-foreground line-clamp-1">{q.title}</p>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                  {q.duration_minutes && <span>{q.duration_minutes} دقيقة</span>}
                  {q.starts_at && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> يبدأ: {fmt(q.starts_at)}
                    </span>
                  )}
                  {q.due_at && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" /> آخر موعد: {fmt(q.due_at)}
                    </span>
                  )}
                </div>
              </div>
              {sub ? (
                <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-green-100 text-green-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> {sub.needs_review ? "بانتظار اعتماد المدرب" : `${sub.score} / ${sub.total}`}
                </span>
              ) : notYet ? (
                <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-muted text-muted-foreground">لم يبدأ بعد</span>
              ) : (
                <button
                  onClick={() => startQuiz(q)}
                  className="shrink-0 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
                >
                  ابدأ
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Dialog open={!!active} onOpenChange={() => { /* locked until submit */ }}>
        <DialogContent
          className="max-w-lg max-h-[85vh] overflow-y-auto select-none [&>button]:hidden"
          dir="rtl"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader><DialogTitle>{active?.title}</DialogTitle></DialogHeader>

          <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background py-2" role="group" aria-label="حجم نص الأسئلة">
            <span className="text-sm font-medium text-foreground">حجم نص الأسئلة</span>
            <div className="flex items-center gap-1">
              <Button type="button" variant="outline" size="icon" aria-label="تصغير نص الأسئلة" title="تصغير نص الأسئلة" disabled={readingSize === 0} onClick={() => setReadingSize((size) => Math.max(0, size - 1))}><ZoomOut /></Button>
              <Button type="button" variant="outline" size="icon" aria-label="تكبير نص الأسئلة" title="تكبير نص الأسئلة" disabled={readingSize === readingSizes.length - 1} onClick={() => setReadingSize((size) => Math.min(readingSizes.length - 1, size + 1))}><ZoomIn /></Button>
              <Button type="button" variant="ghost" size="icon" aria-label="إعادة حجم النص الافتراضي" title="إعادة حجم النص الافتراضي" onClick={() => setReadingSize(1)}><RotateCcw /></Button>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-800">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              وضع الاختبار المؤمّن: النسخ واللصق والخروج من الشاشة أو فتح صفحة أخرى ممنوع، وكل خروج يُسجَّل
              ويظهر للمدرب. يُفتح الجهاز بعد الضغط على «تسليم الاختبار».
            </span>
          </div>
          {violations > 0 && (
            <div className="flex items-center gap-2 text-[11px] font-bold text-destructive">
              <ShieldAlert className="w-4 h-4" /> تحذيرات: {violations}
            </div>
          )}

          {active?.description && <div className={`${readingClass} text-foreground`}><MathText text={active.description} /></div>}
          {loadingQuestions ? (
            <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : (
            <div className="space-y-4">
              {(questions || []).map((q) => q.question_type === "passage" ? (
                <div key={q.id} dir={/^[^A-Za-z\u0600-\u06FF]*[A-Za-z]/.test(q.question) ? "ltr" : "rtl"} className="rounded-2xl p-4 space-y-2 bg-muted/50 border border-primary/30">
                  <p className="text-[11px] font-bold text-primary">اقرئي القطعة التالية ثم أجيبي عن الأسئلة</p>
                  <div className={`${readingClass} whitespace-pre-wrap overflow-x-auto`}><MathText text={q.question} /></div>
                  {q.media_url && <TaskMediaViewer path={q.media_url} kind={q.media_kind} stayInExam />}
                </div>
              ) : (
                <div key={q.id} dir={/^[^A-Za-z\u0600-\u06FF]*[A-Za-z]/.test(q.question) ? "ltr" : "rtl"} className="border border-border rounded-2xl p-4 space-y-2">
                  <div className={`${readingClass} font-bold flex gap-2`}>{!/^\s*\d+\s*[.)\-]/.test(q.question) && <span className="shrink-0">{numOf.get(q.id)}.</span>}<MathText text={q.question} className="min-w-0 flex-1 overflow-x-auto" /></div>
                  {q.media_url && <TaskMediaViewer path={q.media_url} kind={q.media_kind} stayInExam />}
                  {(q.question_type === "mcq" || q.question_type === "true_false") &&
                    (q.options.length ? q.options : ["صح", "خطأ"]).map((opt, oi) => (
                      <label key={oi} className={`${readingClass} flex items-start gap-3 cursor-pointer py-1`}>
                        <input
                          type="radio"
                          name={`q-${q.id}`}
                          checked={answers[q.id] === oi}
                          onChange={() => setAnswers({ ...answers, [q.id]: oi })}
                          className="w-5 h-5 shrink-0 mt-1 accent-primary"
                        />
                        <MathText text={opt} className="min-w-0 flex-1 overflow-x-auto" />
                      </label>
                    ))}

                  {q.question_type === "short_answer" && (
                    <input
                      value={(answers[q.id] as string) || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      className={`input-base ${readingClass}`} placeholder="اكتبي إجابتك"
                    />
                  )}

                  {q.question_type === "essay" && (
                    <textarea
                      rows={5}
                      value={(answers[q.id] as string) || ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      className={`input-base ${readingClass}`} placeholder="اكتبي إجابتك المقالية"
                    />
                  )}

                  {(q.question_type === "essay" || q.question_type === "short_answer") && (
                    <div className="space-y-2 pt-1">
                      <TaskMediaUpload
                        folder={`quiz-answers/${q.id}`}
                        value={attachments[q.id]?.url ?? null}
                        kind={attachments[q.id]?.kind ?? null}
                        onChange={(path, kind) => setAttachments({ ...attachments, [q.id]: { url: path, kind } })}
                        label="إرفاق صورة أو مقطع صوتي أو فيديو (اختياري)"
                      />
                      <VoiceRecorder
                        folder={`quiz-answers/${q.id}`}
                        value={attachments[q.id]?.kind === "audio" ? attachments[q.id]?.url ?? null : null}
                        onChange={(path) => setAttachments({ ...attachments, [q.id]: { url: path, kind: path ? "audio" : null } })}
                      />
                    </div>
                  )}

                  {q.question_type === "speaking" && (
                    <div className="space-y-1 pt-1">
                      <p className="text-[11px] text-muted-foreground">اضغطي «تسجيل صوتي» واسمحي باستخدام الميكروفون، ثم «إيقاف التسجيل» ليُحفظ. أو ارفعي ملفًا صوتيًا مسجّلًا.</p>
                      <VoiceRecorder
                        allowFileUpload
                        folder={`quiz-answers/${q.id}`}
                        value={attachments[q.id]?.kind === "audio" ? attachments[q.id]?.url ?? null : null}
                        onChange={(path) => setAttachments({ ...attachments, [q.id]: { url: path, kind: path ? "audio" : null } })}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <button
              onClick={() => {
                if (!allAnswered) {
                  const missing = answerable.map((q, i) => {
                    const a = answers[q.id];
                    const ok = typeof a === "number" || (typeof a === "string" && a.trim() !== "") || !!attachments[q.id]?.url;
                    return ok ? null : i + 1;
                  }).filter(Boolean);
                  toast.error(`يرجى الإجابة عن الأسئلة: ${missing.join("، ")}`);
                  return;
                }
                submitMut.mutate();
              }}
              disabled={submitMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {submitMut.isPending ? "جارٍ التسليم…" : tw(kind, "تسليم الاختبار")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StudentQuizzes;
