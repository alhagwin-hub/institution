import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Loader2, Plus, Trash2, ClipboardList, Users, CalendarDays, Eye, EyeOff, BarChart3, X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TaskMediaUpload, TaskMediaViewer } from "@/components/common/TaskMedia";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

type Quiz = {
  id: string;
  title: string;
  description: string | null;
  section_id: string | null;
  duration_minutes: number | null;
  due_at: string | null;
  is_published: boolean;
  created_at: string;
};

type QType = "mcq" | "true_false" | "short_answer" | "essay";

type QuestionDraft = {
  question: string;
  question_type: QType;
  options: string[];
  correct_index: number;
  correct_text: string;
  points: number;
  media_url: string | null;
  media_kind: string | null;
};

const TYPE_LABELS: Record<QType, string> = {
  mcq: "اختيار من متعدد",
  true_false: "صح / خطأ",
  short_answer: "إجابة قصيرة (تصحيح آلي)",
  essay: "سؤال مقالي (تصحيح المدربة)",
};

const emptyQuestion = (): QuestionDraft => ({
  question: "", question_type: "mcq", options: ["", "", "", ""], correct_index: 0,
  correct_text: "", points: 1, media_url: null, media_kind: null,
});

const questionIsValid = (q: QuestionDraft) => {
  if (!q.question.trim()) return false;
  if (q.question_type === "mcq") return q.options.filter((o) => o.trim()).length >= 2;
  if (q.question_type === "short_answer") return q.correct_text.trim() !== "";
  return true;
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const TrainerQuizzes = ({ userId, sections }: { userId: string; sections: SectionLite[] }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [resultsFor, setResultsFor] = useState<Quiz | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [duration, setDuration] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [publish, setPublish] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const [selected, setSelected] = useState<string[]>([]);

  const resetForm = () => {
    setTitle(""); setDescription(""); setSectionId(sections[0]?.id || "");
    setDuration(""); setDueAt(""); setPublish(true);
    setQuestions([emptyQuestion()]); setSelected([]);
  };

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ["trainer-quizzes", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes").select("*").eq("trainer_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Quiz[];
    },
  });

  // students of the selected section (for assignment)
  const { data: sectionStudents, isFetching: loadingStudents } = useQuery({
    queryKey: ["quiz-section-students", sectionId],
    enabled: !!sectionId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("section_students").select("user_id").eq("section_id", sectionId);
      if (error) throw error;
      const ids = (data || []).map((r) => r.user_id as string);
      if (ids.length === 0) return [] as { user_id: string; full_name: string }[];
      const { data: profs, error: e2 } = await supabase
        .from("profiles").select("user_id, full_name").in("user_id", ids);
      if (e2) throw e2;
      return (profs || []) as { user_id: string; full_name: string }[];
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const section = sections.find((s) => s.id === sectionId);
      const { data: quiz, error } = await supabase
        .from("quizzes")
        .insert({
          trainer_id: userId,
          section_id: sectionId || null,
          course_id: section?.course_id || null,
          title: title.trim(),
          description: description.trim() || null,
          duration_minutes: duration ? Number(duration) : null,
          due_at: dueAt ? new Date(dueAt).toISOString() : null,
          is_published: publish,
        })
        .select("id").single();
      if (error) throw error;

      const rows = questions.map((q, i) => {
        const opts =
          q.question_type === "mcq" ? q.options.filter((o) => o.trim() !== "")
          : q.question_type === "true_false" ? ["صح", "خطأ"]
          : [];
        return {
          quiz_id: quiz.id,
          question: q.question.trim(),
          question_type: q.question_type,
          options: opts,
          correct_index: q.question_type === "mcq" || q.question_type === "true_false" ? q.correct_index : null,
          correct_text: q.question_type === "short_answer" ? q.correct_text.trim() : null,
          points: q.points || 1,
          sort_order: i + 1,
          media_url: q.media_url,
          media_kind: q.media_kind,
        };
      });
      const { error: e2 } = await supabase.from("quiz_questions").insert(rows);
      if (e2) throw e2;

      if (selected.length > 0) {
        const { error: e3 } = await supabase
          .from("quiz_assignments")
          .insert(selected.map((uid) => ({ quiz_id: quiz.id, user_id: uid })));
        if (e3) throw e3;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-quizzes", userId] });
      toast.success("تم إنشاء الاختبار");
      setOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const togglePublishMut = useMutation({
    mutationFn: async (q: Quiz) => {
      const { error } = await supabase.from("quizzes").update({ is_published: !q.is_published }).eq("id", q.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trainer-quizzes", userId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("quizzes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-quizzes", userId] });
      toast.success("تم حذف الاختبار");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const validQuestions = useMemo(() => questions.filter(questionIsValid), [questions]);
  const canSave = title.trim() !== "" && sectionId !== "" && validQuestions.length === questions.length && questions.length > 0 && selected.length > 0;

  const sectionName = (id: string | null) => sections.find((s) => s.id === id)?.name || "—";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-sm inline-flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-primary" /> الاختبارات
        </h2>
        <button
          onClick={() => { resetForm(); setOpen(true); }}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4" /> وضع اختبار
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : !quizzes || quizzes.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">لا توجد اختبارات بعد. اضغط «وضع اختبار» لإنشاء أول اختبار واختيار الشعبة والطلاب.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quizzes.map((q) => (
            <motion.div key={q.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground truncate">{sectionName(q.section_id)}</p>
                  <h3 className="font-bold text-card-foreground truncate">{q.title}</h3>
                </div>
                <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${q.is_published ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                  {q.is_published ? "منشور" : "مسودة"}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                {q.duration_minutes && <span>المدة: {q.duration_minutes} دقيقة</span>}
                {q.due_at && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" /> {new Date(q.due_at).toLocaleDateString("ar")}
                  </span>
                )}
              </div>
              <div className="flex gap-2 mt-auto">
                <button onClick={() => setResultsFor(q)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  <BarChart3 className="w-3.5 h-3.5" /> النتائج
                </button>
                <button onClick={() => togglePublishMut.mutate(q)}
                  className="inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  {q.is_published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button onClick={() => deleteMut.mutate(q.id)}
                  className="inline-flex items-center justify-center p-2 rounded-xl text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>وضع اختبار جديد</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="عنوان الاختبار">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-base" placeholder="اختبار الوحدة الأولى" />
            </Field>
            <Field label="وصف مختصر (اختياري)">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="input-base" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="الشعبة">
                <select value={sectionId} onChange={(e) => { setSectionId(e.target.value); setSelected([]); }} className="input-base">
                  <option value="">اختر الشعبة</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}{s.courses?.title ? ` — ${s.courses.title}` : ""}</option>
                  ))}
                </select>
              </Field>
              <Field label="المدة (دقيقة)">
                <input type="number" min={1} value={duration} onChange={(e) => setDuration(e.target.value)} className="input-base" />
              </Field>
              <Field label="آخر موعد">
                <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="input-base" />
              </Field>
            </div>

            {/* Students */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-muted-foreground inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> الطلاب ({selected.length})
                </label>
                {(sectionStudents?.length || 0) > 0 && (
                  <button
                    onClick={() => setSelected(selected.length === sectionStudents!.length ? [] : sectionStudents!.map((s) => s.user_id))}
                    className="text-[11px] font-bold text-primary"
                  >
                    {selected.length === sectionStudents!.length ? "إلغاء تحديد الكل" : "تحديد الكل"}
                  </button>
                )}
              </div>
              <div className="border border-border rounded-xl max-h-44 overflow-y-auto divide-y divide-border">
                {!sectionId ? (
                  <p className="p-4 text-xs text-muted-foreground text-center">اختر الشعبة أولًا لعرض الطلاب</p>
                ) : loadingStudents ? (
                  <div className="flex justify-center p-4"><Loader2 className="w-4 h-4 animate-spin text-primary" /></div>
                ) : (sectionStudents?.length || 0) === 0 ? (
                  <p className="p-4 text-xs text-muted-foreground text-center">لا يوجد طلاب في هذه الشعبة</p>
                ) : (
                  sectionStudents!.map((st) => (
                    <label key={st.user_id} className="flex items-center gap-2 px-3 py-2 cursor-pointer hover:bg-muted/50">
                      <input
                        type="checkbox"
                        checked={selected.includes(st.user_id)}
                        onChange={(e) =>
                          setSelected(e.target.checked ? [...selected, st.user_id] : selected.filter((id) => id !== st.user_id))
                        }
                        className="w-4 h-4 accent-primary"
                      />
                      <span className="text-xs font-medium">{st.full_name || "متدرب"}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {/* Questions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground">الأسئلة ({questions.length})</label>
                <button onClick={() => setQuestions([...questions, emptyQuestion()])} className="text-[11px] font-bold text-primary inline-flex items-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> إضافة سؤال
                </button>
              </div>
              {questions.map((q, qi) => (
                <div key={qi} className="border border-border rounded-2xl p-4 space-y-3 bg-muted/20">
                  <div className="flex items-start gap-2">
                    <input
                      value={q.question}
                      onChange={(e) => setQuestions(questions.map((x, i) => (i === qi ? { ...x, question: e.target.value } : x)))}
                      className="input-base flex-1" placeholder={`السؤال ${qi + 1}`}
                    />
                    {questions.length > 1 && (
                      <button onClick={() => setQuestions(questions.filter((_, i) => i !== qi))} className="p-2 rounded-lg text-destructive hover:bg-destructive/10">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <Field label="نوع السؤال">
                    <select
                      value={q.question_type}
                      onChange={(e) =>
                        setQuestions(questions.map((x, i) =>
                          i === qi ? { ...x, question_type: e.target.value as QType, correct_index: 0 } : x))
                      }
                      className="input-base"
                    >
                      {(Object.keys(TYPE_LABELS) as QType[]).map((t) => (
                        <option key={t} value={t}>{TYPE_LABELS[t]}</option>
                      ))}
                    </select>
                  </Field>

                  {q.question_type === "mcq" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oi) => (
                        <label key={oi} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={q.correct_index === oi}
                            onChange={() => setQuestions(questions.map((x, i) => (i === qi ? { ...x, correct_index: oi } : x)))}
                            className="w-4 h-4 accent-primary shrink-0"
                          />
                          <input
                            value={opt}
                            onChange={(e) =>
                              setQuestions(questions.map((x, i) =>
                                i === qi ? { ...x, options: x.options.map((o, j) => (j === oi ? e.target.value : o)) } : x))
                            }
                            className="input-base flex-1" placeholder={`الخيار ${oi + 1}`}
                          />
                        </label>
                      ))}
                    </div>
                  )}

                  {q.question_type === "true_false" && (
                    <div className="flex items-center gap-4">
                      {["صح", "خطأ"].map((lbl, oi) => (
                        <label key={lbl} className="flex items-center gap-2 text-xs font-semibold">
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={q.correct_index === oi}
                            onChange={() => setQuestions(questions.map((x, i) => (i === qi ? { ...x, correct_index: oi } : x)))}
                            className="w-4 h-4 accent-primary"
                          />
                          {lbl}
                        </label>
                      ))}
                      <span className="text-[11px] text-muted-foreground">حدّد الإجابة الصحيحة</span>
                    </div>
                  )}

                  {q.question_type === "short_answer" && (
                    <Field label="الإجابة الصحيحة (تُصحَّح آليًا بدون حساسية لحالة الأحرف)">
                      <input
                        value={q.correct_text}
                        onChange={(e) => setQuestions(questions.map((x, i) => (i === qi ? { ...x, correct_text: e.target.value } : x)))}
                        className="input-base" placeholder="اكتبي الإجابة الصحيحة"
                      />
                    </Field>
                  )}

                  {q.question_type === "essay" && (
                    <p className="text-[11px] text-muted-foreground">
                      سؤال مقالي: تكتب المتدربة إجابة طويلة، وتظهر لكِ في «النتائج» لتصحيحها ووضع الدرجة يدويًا.
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">الدرجة</span>
                    <input
                      type="number" min={1} value={q.points}
                      onChange={(e) => setQuestions(questions.map((x, i) => (i === qi ? { ...x, points: Number(e.target.value) || 1 } : x)))}
                      className="input-base w-24"
                    />
                  </div>
                  <TaskMediaUpload
                    folder="quiz"
                    value={q.media_url}
                    kind={q.media_kind}
                    label="مرفق السؤال (صوت للاستماع أو صورة أو فيديو)"
                    onChange={(path, kind) =>
                      setQuestions(questions.map((x, i) => (i === qi ? { ...x, media_url: path, media_kind: kind } : x)))
                    }
                  />
                </div>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="w-4 h-4 accent-primary" />
              نشر الاختبار للطلاب فورًا
            </label>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => createMut.mutate()}
              disabled={!canSave || createMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {createMut.isPending ? "جارٍ الحفظ…" : "حفظ الاختبار"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Results dialog */}
      <Dialog open={!!resultsFor} onOpenChange={(v) => !v && setResultsFor(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>نتائج: {resultsFor?.title}</DialogTitle></DialogHeader>
          {resultsFor && <QuizResults quizId={resultsFor.id} />}
        </DialogContent>
      </Dialog>
    </section>
  );
};

const QuizResults = ({ quizId }: { quizId: string }) => {
  const qc = useQueryClient();
  const [grades, setGrades] = useState<Record<string, string>>({});

  const { data: essayQuestions } = useQuery({
    queryKey: ["quiz-essay-questions", quizId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_questions").select("id, question, points, sort_order, question_type")
        .eq("quiz_id", quizId).eq("question_type", "essay").order("sort_order");
      if (error) throw error;
      return (data || []) as { id: string; question: string; points: number }[];
    },
  });

  const gradeMut = useMutation({
    mutationFn: async ({ userId, score }: { userId: string; score: number }) => {
      const { error } = await supabase
        .from("quiz_submissions")
        .update({ score, needs_review: false })
        .eq("quiz_id", quizId).eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-results", quizId] });
      toast.success("تم حفظ الدرجة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["quiz-results", quizId],
    queryFn: async () => {
      const [{ data: subs, error }, { data: assigns, error: e2 }, { data: violations, error: e3 }] = await Promise.all([
        supabase.from("quiz_submissions").select("user_id, score, total, submitted_at, needs_review, answers").eq("quiz_id", quizId),
        supabase.from("quiz_assignments").select("user_id").eq("quiz_id", quizId),
        supabase.from("quiz_violations").select("user_id, count").eq("quiz_id", quizId),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      if (e3) throw e3;
      const ids = Array.from(new Set([...(assigns || []).map((a) => a.user_id as string)]));
      let names = new Map<string, string>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
        names = new Map((profs || []).map((p) => [p.user_id as string, (p.full_name as string) || "متدرب"]));
      }
      const violMap = new Map((violations || []).map((v) => [v.user_id as string, Number(v.count) || 0]));
      return (assigns || []).map((a) => {
        const sub = (subs || []).find((s) => s.user_id === a.user_id);
        return {
          user_id: a.user_id as string,
          name: names.get(a.user_id as string) || "متدرب",
          score: sub ? Number(sub.score) : null,
          total: sub ? Number(sub.total) : null,
          submitted_at: sub?.submitted_at as string | undefined,
          violations: violMap.get(a.user_id as string) || 0,
          needs_review: !!sub?.needs_review,
          answers: (sub?.answers || {}) as Record<string, unknown>,
        };
      });
    },
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  if (!data || data.length === 0) return <p className="text-xs text-muted-foreground text-center py-6">لم يتم إسناد الاختبار لأي طالب</p>;

  return (
    <div className="divide-y divide-border">
      {data.map((r) => (
        <div key={r.user_id} className="py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-bold block">{r.name}</span>
              {r.violations > 0 && (
                <span className="text-[10px] font-bold text-destructive">تحذيرات: {r.violations}</span>
              )}
            </div>
            {r.score === null ? (
              <span className="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full bg-muted text-muted-foreground">لم يؤدِّ الاختبار</span>
            ) : (
              <span className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-full ${r.needs_review ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                {r.needs_review ? "بانتظار التصحيح — " : ""}{r.score} / {r.total}
              </span>
            )}
          </div>

          {r.score !== null && (essayQuestions?.length || 0) > 0 && (
            <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-2">
              {essayQuestions!.map((eq) => (
                <div key={eq.id} className="space-y-1.5">
                  <p className="text-[11px] font-bold">{eq.question} <span className="text-muted-foreground">({eq.points} درجة)</span></p>
                  {(() => {
                    const raw = r.answers[eq.id];
                    const obj = raw && typeof raw === "object" ? (raw as { text?: string; media_url?: string; media_kind?: string }) : null;
                    const text = obj ? obj.text || "" : String(raw ?? "");
                    return (
                      <>
                        <p className="text-[11px] text-muted-foreground whitespace-pre-wrap">{text || "لا توجد إجابة نصية"}</p>
                        {obj?.media_url && <TaskMediaViewer path={obj.media_url} kind={obj.media_kind} />}
                      </>
                    );
                  })()}
                </div>
              ))}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">الدرجة النهائية</span>
                <input
                  type="number" min={0} max={r.total ?? undefined}
                  value={grades[r.user_id] ?? String(r.score)}
                  onChange={(e) => setGrades({ ...grades, [r.user_id]: e.target.value })}
                  className="input-base w-24"
                />
                <button
                  onClick={() => gradeMut.mutate({ userId: r.user_id, score: Number(grades[r.user_id] ?? r.score) })}
                  disabled={gradeMut.isPending}
                  className="gradient-primary text-white text-[11px] font-bold px-3 py-1.5 rounded-lg disabled:opacity-50"
                >
                  حفظ الدرجة
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default TrainerQuizzes;
