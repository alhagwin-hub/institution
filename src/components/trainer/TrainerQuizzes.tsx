import { useMemo, useState } from "react";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { SortableQuestion } from "./SortableQuestion";
import { moveQuestion } from "@/lib/questionOrder";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Loader2, Plus, Trash2, ClipboardList, Users, CalendarDays, Eye, EyeOff, BarChart3, X, Pencil, BookmarkPlus, Library, FileUp,
} from "lucide-react";
import { parseQuizWordFile } from "@/lib/wordQuizImport";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TaskMediaUpload, TaskMediaViewer } from "@/components/common/TaskMedia";
import { MathText, MathTextarea } from "@/components/common/MathText";
import { Button } from "@/components/ui/button";
import { reviewSummary, markScore, type QuizMark } from "@/lib/quizReview";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

type Quiz = {
  id: string;
  title: string;
  description: string | null;
  section_id: string | null;
  duration_minutes: number | null;
  due_at: string | null;
  starts_at?: string | null;
  is_published: boolean;
  created_at: string;
};

type QType = "mcq" | "true_false" | "short_answer" | "essay" | "passage" | "speaking";

type QuestionDraft = {
  clientId: string;
  id?: string;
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
  speaking: "التحدث — Speaking (إجابة بتسجيل صوتي)",
  essay: "سؤال مقالي (تصحيح المدرب/ة)",
  passage: "قطعة قراءة (تُبنى عليها الأسئلة التالية)",
};

const emptyQuestion = (): QuestionDraft => ({
  clientId: crypto.randomUUID(),
  question: "", question_type: "mcq", options: ["", "", "", ""], correct_index: 0,
  correct_text: "", points: 1, media_url: null, media_kind: null,
});

const questionIsValid = (q: QuestionDraft) => {
  if (!q.question.trim()) return false;
  if (q.question_type === "mcq") return q.options.filter((o) => o.trim()).length >= 2;
  if (q.question_type === "short_answer") return q.correct_text.trim() !== "";
  return true;
};

const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const tw = (kind: string, s: string) => kind === "assignment"
  ? s.replace(/الاختبارات/g, "الواجبات").replace(/اختبارات/g, "واجبات").replace(/الاختبار/g, "الواجب").replace(/اختبار/g, "واجب")
  : s;
const TrainerQuizzes = ({ userId, sections, kind = "quiz" }: { userId: string; sections: SectionLite[]; kind?: "quiz" | "assignment" }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [resultsFor, setResultsFor] = useState<Quiz | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [duration, setDuration] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [publish, setPublish] = useState(true);
  const [questions, setQuestions] = useState<QuestionDraft[]>([emptyQuestion()]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const reorderQuestions = (from: number, to: number) => setQuestions((current) => moveQuestion(current, from, to));
  const [selected, setSelected] = useState<string[]>([]);
  const [initialSelected, setInitialSelected] = useState<string[]>([]);
  const [initialQuestionIds, setInitialQuestionIds] = useState<string[]>([]);

  const resetForm = () => {
    setEditingId(null);
    setTitle(""); setDescription(""); setSectionId(sections[0]?.id || "");
    setDuration(""); setDueAt(""); setStartsAt(""); setPublish(true);
    setQuestions([emptyQuestion()]); setSelected([]);
    setInitialSelected([]); setInitialQuestionIds([]);
  };

  const openForEdit = async (quiz: Quiz) => {
    setLoadingQuiz(true);
    setOpen(true);
    try {
      const [{ data: qs, error }, { data: asg, error: e2 }] = await Promise.all([
        supabase.from("quiz_questions").select("*").eq("quiz_id", quiz.id).order("sort_order"),
        supabase.from("quiz_assignments").select("user_id").eq("quiz_id", quiz.id),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      setEditingId(quiz.id);
      setTitle(quiz.title);
      setDescription(quiz.description || "");
      setSectionId(quiz.section_id || "");
      setDuration(quiz.duration_minutes ? String(quiz.duration_minutes) : "");
      setDueAt(toLocalInput(quiz.due_at));
      setStartsAt(toLocalInput(quiz.starts_at));
      setPublish(quiz.is_published);
      const drafts: QuestionDraft[] = (qs || []).map((row) => {
        const opts = Array.isArray(row.options) ? (row.options as unknown[]).map((o) => String(o)) : [];
        const type = (row.question_type as QType) || "mcq";
        return {
          clientId: row.id as string,
          id: row.id as string,
          question: (row.question as string) || "",
          question_type: type,
          options: type === "mcq" ? [...opts, "", "", "", ""].slice(0, Math.max(4, opts.length)) : ["", "", "", ""],
          correct_index: row.correct_index ?? 0,
          correct_text: (row.correct_text as string) || "",
          points: Number(row.points) || 1,
          media_url: (row.media_url as string) || null,
          media_kind: (row.media_kind as string) || null,
        };
      });
      setQuestions(drafts.length ? drafts : [emptyQuestion()]);
      setInitialQuestionIds(drafts.map((d) => d.id!).filter(Boolean));
      const ids = (asg || []).map((a) => a.user_id as string);
      setSelected(ids);
      setInitialSelected(ids);
    } catch (err) {
      toast.error((err as Error).message);
      setOpen(false);
    } finally {
      setLoadingQuiz(false);
    }
  };

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ["trainer-quizzes", userId, kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes").select("*").eq("trainer_id", userId).eq("kind", kind)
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

  const buildRow = (q: QuestionDraft, i: number, quizId: string) => {
    const opts =
      q.question_type === "mcq" ? q.options.filter((o) => o.trim() !== "")
      : q.question_type === "true_false" ? ["صح", "خطأ"]
      : [];
    return {
      quiz_id: quizId,
      question: q.question.trim(),
      question_type: q.question_type,
      options: opts,
      correct_index: q.question_type === "mcq" || q.question_type === "true_false" ? q.correct_index : null,
      correct_text: q.question_type === "short_answer" || q.question_type === "essay" ? q.correct_text.trim() : null,
      points: q.question_type === "passage" ? 0 : q.points || 1,
      sort_order: i + 1,
      media_url: q.media_url,
      media_kind: q.media_kind,
    };
  };

  const saveMut = useMutation({
    mutationFn: async () => {
      const section = sections.find((s) => s.id === sectionId);
      const payload = {
        section_id: sectionId || null,
        course_id: section?.course_id || null,
        title: title.trim(),
        description: description.trim() || null,
        duration_minutes: duration ? Number(duration) : null,
        starts_at: startsAt ? new Date(startsAt).toISOString() : null,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        is_published: publish,
      };

      let quizId = editingId;
      if (editingId) {
        const { error } = await supabase.from("quizzes").update(payload).eq("id", editingId);
        if (error) throw error;

        // questions: update existing, insert new, delete removed
        const keptIds = questions.map((q) => q.id).filter(Boolean) as string[];
        const removed = initialQuestionIds.filter((id) => !keptIds.includes(id));
        if (removed.length) {
          const { error: eDel } = await supabase.from("quiz_questions").delete().in("id", removed);
          if (eDel) throw eDel;
        }
        for (let i = 0; i < questions.length; i++) {
          const row = buildRow(questions[i], i, editingId);
          if (questions[i].id) {
            const { error: eUp } = await supabase.from("quiz_questions").update(row).eq("id", questions[i].id!);
            if (eUp) throw eUp;
          } else {
            const { error: eIn } = await supabase.from("quiz_questions").insert(row);
            if (eIn) throw eIn;
          }
        }
      } else {
        const { data: quiz, error } = await supabase
          .from("quizzes").insert({ trainer_id: userId, kind, ...payload }).select("id").single();
        if (error) throw error;
        quizId = quiz.id as string;
        const rows = questions.map((q, i) => buildRow(q, i, quizId!));
        const { error: e2 } = await supabase.from("quiz_questions").insert(rows);
        if (e2) throw e2;
      }

      // assignments diff
      const toAdd = selected.filter((id) => !initialSelected.includes(id));
      const toRemove = initialSelected.filter((id) => !selected.includes(id));
      if (toAdd.length) {
        const { error: e3 } = await supabase
          .from("quiz_assignments").insert(toAdd.map((uid) => ({ quiz_id: quizId!, user_id: uid })));
        if (e3) throw e3;
      }
      if (toRemove.length) {
        const { error: e4 } = await supabase
          .from("quiz_assignments").delete().eq("quiz_id", quizId!).in("user_id", toRemove);
        if (e4) throw e4;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-quizzes", userId] });
      toast.success(editingId ? "تم حفظ التعديلات" : tw(kind, "تم إنشاء الاختبار"));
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
      toast.success(tw(kind, "تم حذف الاختبار"));
    },
    onError: (e: Error) => toast.error(e.message),
  });

  // ---- Templates ----
  const [tplOpen, setTplOpen] = useState(false);
  const { data: templates } = useQuery({
    queryKey: ["quiz-templates", userId, kind],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_templates").select("*").eq("trainer_id", userId).eq("kind", kind)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as { id: string; title: string; description: string | null; duration_minutes: number | null; questions: unknown; created_at: string }[];
    },
  });

  const saveTemplateMut = useMutation({
    mutationFn: async () => {
      // templates are drafts: keep any question with text, even if its answer key is incomplete
      const qs = questions.filter((q) => q.question.trim()).map(({ id: _id, clientId: _clientId, ...rest }) => rest);
      const row = {
        id: crypto.randomUUID(),
        trainer_id: userId, kind, title: title.trim(),
        description: description.trim() || null,
        duration_minutes: duration ? Number(duration) : null,
        questions: qs,
      };
      let lastErr: unknown = null;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          // upsert on the same id: a retry after a dropped connection never duplicates
          const { error } = await supabase.from("quiz_templates").upsert(row, { onConflict: "id", ignoreDuplicates: true });
          if (!error) return;
          if (!/load failed|failed to fetch|network/i.test(error.message)) throw error;
          lastErr = error;
        } catch (e) {
          if (!/load failed|failed to fetch|network/i.test(String((e as Error)?.message))) throw e;
          lastErr = e;
        }
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
      // final check: maybe it was saved even though the response was lost
      const { data } = await supabase.from("quiz_templates").select("id").eq("id", row.id).maybeSingle();
      if (data) return;
      throw lastErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-templates", userId, kind] });
      toast.success("تم حفظ النموذج — تقدر تستخدمه لاحقًا من «النماذج المحفوظة»");
    },
    onError: (e: Error) => toast.error(
      /load failed|failed to fetch|network/i.test(e?.message || "")
        ? "تعذر الاتصال بالإنترنت — تأكد من الشبكة وحاول مرة ثانية"
        : e.message,
    ),
  });

  const deleteTemplateMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("quiz_templates").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-templates", userId, kind] });
      toast.success("تم حذف النموذج");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const applyTemplate = (t: { title: string; description: string | null; duration_minutes: number | null; questions: unknown }) => {
    resetForm();
    setTitle(t.title);
    setDescription(t.description || "");
    setDuration(t.duration_minutes ? String(t.duration_minutes) : "");
    const qs = (Array.isArray(t.questions) ? t.questions : []) as QuestionDraft[];
    setQuestions(qs.length ? qs.map((q) => ({ ...emptyQuestion(), ...q, clientId: crypto.randomUUID(), id: undefined })) : [emptyQuestion()]);
    setTplOpen(false);
    setOpen(true);
  };

  const validQuestions = useMemo(() => questions.filter(questionIsValid), [questions]);
  const baseValid = title.trim() !== "" && sectionId !== "" && validQuestions.length === questions.length && questions.length > 0;
  const canSave = baseValid && (!publish || selected.length > 0);

  const sectionName = (id: string | null) => sections.find((s) => s.id === id)?.name || "—";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-sm inline-flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-primary" /> {tw(kind, "الاختبارات")}
        </h2>
        <div className="flex items-center gap-2">
        <button
          onClick={() => setTplOpen(true)}
          className="inline-flex items-center gap-2 border border-border text-xs font-bold px-3 py-2.5 rounded-xl hover:bg-muted"
        >
          <Library className="w-4 h-4" /> النماذج المحفوظة{templates?.length ? ` (${templates.length})` : ""}
        </button>
        <button
          onClick={() => { resetForm(); setOpen(true); }}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4" /> {tw(kind, "وضع اختبار")}
        </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : !quizzes || quizzes.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <ClipboardList className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">{tw(kind, "لا توجد اختبارات بعد. اضغط «وضع اختبار» لإنشاء أول اختبار واختيار الشعبة والطلاب.")}</p>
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
                  {q.is_published ? "منشور" : "مسودة محفوظة"}
                </span>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                {q.duration_minutes && <span>المدة: {q.duration_minutes} دقيقة</span>}
                {q.starts_at && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" /> يبدأ: {new Date(q.starts_at).toLocaleString("ar", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                )}
                {q.due_at && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" /> آخر موعد: {new Date(q.due_at).toLocaleString("ar", { dateStyle: "short", timeStyle: "short" })}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2 mt-auto">
                <button onClick={() => setResultsFor(q)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  <BarChart3 className="w-3.5 h-3.5" /> النتائج والإجابات
                </button>
                <button onClick={() => openForEdit(q)}
                  className="inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  <Pencil className="w-3.5 h-3.5" /> تعديل
                </button>
                <button onClick={() => togglePublishMut.mutate(q)}
                  className="inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  {q.is_published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button onClick={() => {
                    if (window.confirm(`حذف «${q.title}»؟\nدرجات الطالبات في هذا الاختبار تبقى محفوظة في سجل الدرجات.`)) deleteMut.mutate(q.id);
                  }}
                  className="inline-flex items-center justify-center p-2 rounded-xl text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" dir="rtl" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader><DialogTitle>{tw(kind, editingId ? "تعديل الاختبار" : "وضع اختبار جديد")}</DialogTitle></DialogHeader>
          {loadingQuiz ? (
            <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : (
          <div className="space-y-4">
            <Field label={tw(kind, "عنوان الاختبار")}>
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-base" placeholder="اختبار الوحدة الأولى" />
            </Field>
            <Field label="وصف مختصر (اختياري)">
              <MathTextarea value={description} onChange={setDescription} rows={2} />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
              <Field label="تاريخ ووقت البداية">
                <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="input-base" />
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
              <p className="text-[11px] text-muted-foreground mt-1.5">
                يمكنك حفظ الاختبار كمسودة بدون طلاب، والعودة لاحقًا لإضافة الطالبات أو تعديل الأسئلة في أي وقت.
              </p>
            </div>

            {/* Questions */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground">الأسئلة ({questions.length})</label>
                <div className="flex items-center gap-3">
                  <label className="text-[11px] font-bold text-primary inline-flex items-center gap-1 cursor-pointer">
                    <FileUp className="w-3.5 h-3.5" /> استيراد من وورد
                    <input
                      type="file"
                      accept=".docx"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          const imported = await parseQuizWordFile(file);
                          if (!imported.length) { toast.error("لم يتم العثور على أسئلة. تأكدي أن الملف على القالب: رقم السؤال ثم الخيارات أ) ب) ج) والنجمة * بجانب الإجابة الصحيحة."); return; }
                          const drafts = imported.map((q) => ({ ...emptyQuestion(), ...q }));
                          const keep = questions.filter((q) => q.question.trim());
                          setQuestions([...keep, ...drafts]);
                          toast.success(`تم استيراد ${imported.length} سؤال — راجعيها قبل الحفظ`);
                        } catch {
                          toast.error("تعذّر قراءة الملف. استخدمي ملف Word بصيغة ‎.docx");
                        }
                      }}
                    />
                  </label>
                  <button onClick={() => setQuestions([...questions, emptyQuestion()])} className="text-[11px] font-bold text-primary inline-flex items-center gap-1">
                    <Plus className="w-3.5 h-3.5" /> إضافة سؤال
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">قالب وورد: «1. السؤال» ثم «أ) خيار» وضعي * بجانب الإجابة الصحيحة. للإجابة القصيرة: «الإجابة: ...». بدون خيارات = سؤال مقالي.</p>
              <p className="text-[11px] text-muted-foreground">اسحب/ي السؤال من علامة السحب لتغيير ترتيبه، أو استخدم/ي السهمين. يُحفظ الترتيب عند حفظ الاختبار أو الواجب. أبقِ قطعة القراءة قبل أسئلتها.</p>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
                if (!over || active.id === over.id) return;
                reorderQuestions(questions.findIndex((q) => q.clientId === active.id), questions.findIndex((q) => q.clientId === over.id));
              }}>
              <SortableContext items={questions.map((q) => q.clientId)} strategy={verticalListSortingStrategy}>
              {questions.map((q, qi) => (
                <SortableQuestion key={q.clientId} id={q.clientId} index={qi} count={questions.length} onMove={reorderQuestions}>
                  <div className="flex items-start gap-2">
                    <MathTextarea
                      value={q.question}
                      onChange={(v) => setQuestions(questions.map((x, i) => (i === qi ? { ...x, question: v } : x)))}
                      placeholder={q.question_type === "passage" ? "نص القطعة" : `السؤال ${qi + 1}`}
                    />
                    {questions.length > 1 && (
                      <button onClick={() => setQuestions(questions.filter((_, i) => i !== qi))} className="p-2 rounded-lg text-destructive hover:bg-destructive/10">
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <Field label="نوع السؤال">
                    <select
                      aria-label={`نوع السؤال ${qi + 1}`}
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
                        <div key={oi} className="flex items-start gap-2 min-w-0">
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={q.correct_index === oi}
                            onChange={() => setQuestions(questions.map((x, i) => (i === qi ? { ...x, correct_index: oi } : x)))}
                            className="w-4 h-4 mt-2 accent-primary shrink-0"
                            aria-label={`تحديد الخيار ${oi + 1} إجابة صحيحة`}
                          />
                          <MathTextarea
                            value={opt}
                            onChange={(value) =>
                              setQuestions(questions.map((x, i) =>
                                i === qi ? { ...x, options: x.options.map((o, j) => (j === oi ? value : o)) } : x))
                            }
                            rows={2}
                            className="input-base w-full" placeholder={`الخيار ${oi + 1}`}
                          />
                        </div>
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
                        className="input-base" placeholder="اكتب/ي الإجابة الصحيحة"
                      />
                    </Field>
                  )}

                  {q.question_type === "essay" && (
                    <Field label="الإجابة النموذجية أو معايير التصحيح (اختياري)">
                      <MathTextarea value={q.correct_text} onChange={(v) => setQuestions(questions.map((x, i) => i === qi ? { ...x, correct_text: v } : x))} rows={3} />
                    </Field>
                  )}

                  {q.question_type === "passage" ? (
                    <p className="text-[11px] text-muted-foreground">اكتب/ي نص القطعة في الخانة أعلاه، ثم أضف/أضيفي الأسئلة المتعلقة بها بعدها مباشرة. القطعة لا تُحتسب لها درجة.</p>
                  ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground">الدرجة</span>
                    <input
                      type="number" min={1} step={1} inputMode="numeric" value={q.points || ""}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const next = raw === "" ? 0 : Math.max(0, Math.round(Number(raw)) || 0);
                        setQuestions(questions.map((x, i) => (i === qi ? { ...x, points: next } : x)));
                      }}
                      onBlur={() => { if (!q.points) setQuestions(questions.map((x, i) => (i === qi ? { ...x, points: 1 } : x))); }}
                      placeholder="1"
                      className="input-base w-24"
                    />
                  </div>
                  )}
                  <TaskMediaUpload
                    folder="quiz"
                    value={q.media_url}
                    kind={q.media_kind}
                    label="مرفق السؤال (صوت للاستماع أو صورة أو فيديو)"
                    onChange={(path, kind) =>
                      setQuestions(questions.map((x, i) => (i === qi ? { ...x, media_url: path, media_kind: kind } : x)))
                    }
                  />
                </SortableQuestion>
              ))}
              </SortableContext>
              </DndContext>
              {questions.some((q) => q.question_type !== "passage") && (
                <p className="text-[11px] font-bold text-primary bg-primary/5 border border-primary/20 rounded-lg px-3 py-1.5 w-fit">
                  مجموع درجات الاختبار: {questions.filter((q) => q.question_type !== "passage").reduce((sum, q) => sum + (q.points || 1), 0)} درجة
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="w-4 h-4 accent-primary" />
              {tw(kind, "نشر الاختبار للطلاب")}
            </label>
            {publish && selected.length === 0 && (
              <p className="text-[11px] text-destructive">اختر طالبًا واحدًا على الأقل قبل النشر، أو أزل علامة النشر لحفظه كمسودة.</p>
            )}
          </div>
          )}
          <DialogFooter>
            <button onClick={() => { setOpen(false); resetForm(); }} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              type="button"
              onClick={() => {
                if (!title.trim()) { toast.error("اكتب عنوان الاختبار أولًا ثم احفظه كنموذج"); return; }
                if (!questions.some((q) => q.question.trim())) { toast.error("أضف سؤالًا واحدًا على الأقل قبل الحفظ كنموذج"); return; }
                saveTemplateMut.mutate();
              }}
              disabled={saveTemplateMut.isPending || loadingQuiz}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-primary text-primary text-sm font-bold disabled:opacity-50"
            >
              <BookmarkPlus className="w-4 h-4" /> {saveTemplateMut.isPending ? "جارٍ الحفظ…" : "حفظ كنموذج"}
            </button>
            <button
              onClick={() => saveMut.mutate()}
              disabled={!canSave || saveMut.isPending || loadingQuiz}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {saveMut.isPending ? "جارٍ الحفظ…" : editingId ? "حفظ التعديلات" : tw(kind, "حفظ الاختبار")}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Templates dialog */}
      <Dialog open={tplOpen} onOpenChange={setTplOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>{tw(kind, "نماذج الاختبارات المحفوظة")}</DialogTitle></DialogHeader>
          {!templates?.length ? (
            <p className="text-sm text-muted-foreground">{tw(kind, "لا توجد نماذج بعد. افتح أي اختبار واضغط «حفظ كنموذج» لحفظه واستخدامه لاحقًا.")}</p>
          ) : (
            <ul className="space-y-2">
              {templates.map((t) => (
                <li key={t.id} className="border border-border rounded-xl p-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate">{t.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {Array.isArray(t.questions) ? t.questions.length : 0} سؤال · {new Date(t.created_at).toLocaleDateString("ar")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button onClick={() => applyTemplate(t)} className="px-3 py-1.5 rounded-lg gradient-primary text-white text-xs font-bold">استخدام</button>
                    <button
                      onClick={() => { if (confirm("حذف هذا النموذج؟")) deleteTemplateMut.mutate(t.id); }}
                      className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10" title="حذف"
                    ><Trash2 className="w-4 h-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      {/* Results dialog */}
      <Dialog open={!!resultsFor} onOpenChange={(v) => !v && setResultsFor(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>نتائج وإجابات: {resultsFor?.title}</DialogTitle></DialogHeader>
          {resultsFor && <QuizResults quizId={resultsFor.id} />}
        </DialogContent>
      </Dialog>
    </section>
  );
};

type QRow = {
  id: string;
  question: string;
  points: number;
  question_type: QType;
  options: string[];
  correct_index: number | null;
  correct_text: string | null;
};

const answerText = (raw: unknown, q: QRow) => {
  const obj = raw && typeof raw === "object" ? (raw as { text?: string; media_url?: string; media_kind?: string }) : null;
  if (obj) return { text: obj.text || "", media_url: obj.media_url, media_kind: obj.media_kind };
  if (typeof raw === "number") {
    return { text: q.options[raw] ?? String(raw), media_url: undefined, media_kind: undefined };
  }
  return { text: raw === undefined || raw === null ? "" : String(raw), media_url: undefined, media_kind: undefined };
};

const correctText = (q: QRow) => {
  if (q.question_type === "short_answer" || q.question_type === "essay") return q.correct_text || "";
  if (q.correct_index === null || q.correct_index === undefined) return "";
  return q.options[q.correct_index] ?? "";
};

export const QuizResults = ({ quizId }: { quizId: string }) => {
  const qc = useQueryClient();
  const [marks, setMarks] = useState<Record<string, Record<string, QuizMark>>>({});
  const [openStudent, setOpenStudent] = useState<string | null>(null);
  const autoGradeMut = useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke("grade-quiz", { body: { quizId, userId } });
      if (error) throw error;
      if (data.gradingError) throw new Error(data.gradingError);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["quiz-results", quizId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const { data: allQuestions } = useQuery({
    queryKey: ["quiz-all-questions", quizId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quiz_questions")
        .select("id, question, points, sort_order, question_type, options, correct_index, correct_text")
        .eq("quiz_id", quizId).order("sort_order");
      if (error) throw error;
      return (data || []).filter((r) => r.question_type !== "passage").map((r) => ({
        id: r.id as string,
        question: r.question as string,
        points: Number(r.points) || 0,
        question_type: (r.question_type as QType) || "mcq",
        options: Array.isArray(r.options) ? (r.options as unknown[]).map((o) => String(o)) : [],
        correct_index: r.correct_index as number | null,
        correct_text: (r.correct_text as string) || null,
      })) as QRow[];
    },
  });

  const gradeMut = useMutation({
    mutationFn: async ({ userId, m }: { userId: string; m: Record<string, QuizMark> }) => {
      const { error } = await supabase.rpc("approve_quiz_result", { _quiz_id: quizId, _user_id: userId, _marks: m });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-results", quizId] });
      qc.invalidateQueries({ queryKey: ["student-quiz-submissions"] });
      qc.invalidateQueries({ queryKey: ["student-grades"] });
      qc.invalidateQueries({ queryKey: ["trainer-grades"] });
      toast.success("تم اعتماد النتيجة وإتاحتها للطالب");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const approveAllMut = useMutation({
    mutationFn: async (rows: { user_id: string; marks: Record<string, QuizMark> }[]) => {
      let ok = 0;
      for (const r of rows) {
        const { error } = await supabase.rpc("approve_quiz_result", { _quiz_id: quizId, _user_id: r.user_id, _marks: r.marks });
        if (!error) ok++;
      }
      return ok;
    },
    onSuccess: (ok, rows) => {
      qc.invalidateQueries({ queryKey: ["quiz-results", quizId] });
      qc.invalidateQueries({ queryKey: ["student-quiz-submissions"] });
      qc.invalidateQueries({ queryKey: ["student-grades"] });
      qc.invalidateQueries({ queryKey: ["trainer-grades"] });
      toast.success(`تم اعتماد ${ok} من ${rows.length} نتيجة وإتاحتها للطالبات`);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const retakeMut = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.rpc("reset_quiz_attempt", { _quiz_id: quizId, _user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["quiz-results", quizId] });
      toast.success("تم فتح الإعادة — يقدر الطالب يؤدي الاختبار من جديد");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const { data, isLoading } = useQuery({
    queryKey: ["quiz-results", quizId],
    refetchInterval: 10000,
    queryFn: async () => {
      const [{ data: subs, error }, { data: assigns, error: e2 }, { data: violations, error: e3 }, { data: draftData, error: draftError }] = await Promise.all([
        supabase.from("quiz_submissions").select("user_id, score, total, submitted_at, needs_review, answers, marks").eq("quiz_id", quizId),
        supabase.from("quiz_assignments").select("user_id").eq("quiz_id", quizId),
        supabase.from("quiz_violations").select("user_id, count").eq("quiz_id", quizId),
        supabase.rpc("get_quiz_grading_drafts", { _quiz_id: quizId }),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      if (e3) throw e3;
      if (draftError) throw draftError;
      const drafts = (draftData ?? []) as unknown as { user_id: string; score: number; marks: Record<string, QuizMark>; feedback?: Record<string, string>; grading_status?: string; grading_error?: string }[];
      const ids = Array.from(new Set([...(assigns || []).map((a) => a.user_id as string)]));
      let names = new Map<string, string>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
        names = new Map((profs || []).map((p) => [p.user_id as string, (p.full_name as string) || "متدرب"]));
      }
      const violMap = new Map((violations || []).map((v) => [v.user_id as string, Number(v.count) || 0]));
      return (assigns || []).map((a) => {
        const sub = (subs || []).find((s) => s.user_id === a.user_id);
        const draft = drafts.find((d) => d.user_id === a.user_id);
        return {
          user_id: a.user_id as string,
          name: names.get(a.user_id as string) || "متدرب",
          score: sub ? Number(draft?.score ?? sub.score) : null,
          total: sub ? Number(sub.total) : null,
          submitted_at: sub?.submitted_at as string | undefined,
          violations: violMap.get(a.user_id as string) || 0,
          needs_review: !!sub?.needs_review,
          answers: (sub?.answers || {}) as Record<string, unknown>,
          marks: (draft?.marks ?? sub?.marks ?? {}) as Record<string, QuizMark>,
          feedback: draft?.feedback ?? {},
          grading_status: draft?.grading_status,
          grading_error: draft?.grading_error,
        };
      });
    },
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  if (!data || data.length === 0) return <p className="text-xs text-muted-foreground text-center py-6">لم يتم إسناد الاختبار لأي طالب</p>;

  const pendingRows = data.filter((r) => r.needs_review);
  const readyRows = pendingRows.filter((r) => reviewSummary(allQuestions ?? [], marks[r.user_id] ?? r.marks).complete);
  return (
    <div className="divide-y divide-border">
      {pendingRows.length > 0 && (
        <div className="py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            جاهزة للاعتماد: {readyRows.length} من {pendingRows.length}
            {readyRows.length < pendingRows.length && " — الباقي فيه أسئلة غير مصححة، صححيها أولًا"}
          </span>
          <Button size="sm" disabled={!readyRows.length || approveAllMut.isPending}
            onClick={() => { if (confirm(`اعتماد نتائج ${readyRows.length} طالبة كما هي وإظهارها لهن؟`)) approveAllMut.mutate(readyRows.map((r) => ({ user_id: r.user_id, marks: marks[r.user_id] ?? r.marks }))); }}>
            {approveAllMut.isPending && <Loader2 className="w-4 h-4 animate-spin ms-1" />}اعتماد الكل
          </Button>
        </div>
      )}
      {data.map((r) => (
        <div key={r.user_id} className="py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-bold block">{r.name}{r.score !== null && <span className="ms-2 text-primary">{r.score} / {r.total}{r.needs_review && <span className="text-muted-foreground font-normal"> (مبدئية)</span>}</span>}</span>
              {r.violations > 0 && (
                <span className="text-[10px] font-bold text-destructive">تحذيرات: {r.violations}</span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {r.score !== null && (
                <button
                  onClick={() => setOpenStudent(openStudent === r.user_id ? null : r.user_id)}
                  className="text-[11px] font-bold border border-border rounded-lg px-2.5 py-1 hover:bg-muted"
                >
                  {openStudent === r.user_id ? "إخفاء الإجابات" : "عرض الإجابات"}
                </button>
              )}
              {(r.score !== null || r.violations > 0) && (
                <button
                  onClick={() => { if (confirm(`إعادة الاختبار لـ ${r.name}؟ سيتم حذف إجاباته ودرجته وتحذيراته السابقة.`)) retakeMut.mutate(r.user_id); }}
                  disabled={retakeMut.isPending}
                  className="text-[11px] font-bold border border-primary text-primary rounded-lg px-2.5 py-1 hover:bg-primary/10 disabled:opacity-50"
                >
                  إعادة الاختبار
                </button>
              )}
              {r.score === null ? (
                <span className="text-[11px] font-bold px-2 py-1 rounded-full bg-muted text-muted-foreground">لم يؤدِّ الاختبار</span>
              ) : (
                <span className={`text-[11px] font-bold px-2 py-1 rounded-full ${r.needs_review ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}`}>
                  {r.needs_review ? `${r.score} / ${r.total} — بانتظار الاعتماد` : `${r.score} / ${r.total}`}
                </span>
              )}
            </div>
          </div>

          {r.score !== null && openStudent === r.user_id && (
            <div className="rounded-xl border border-border bg-muted/20 p-3 space-y-3">
              {r.grading_status === "processing" && <p className="text-xs text-muted-foreground">جارٍ التصحيح المبدئي…</p>}
              {r.grading_error && <p className="text-xs text-destructive">{r.grading_error}</p>}
              {r.needs_review && ["pending", "failed"].includes(r.grading_status ?? "") && <Button variant="outline" size="sm" disabled={autoGradeMut.isPending} onClick={() => autoGradeMut.mutate(r.user_id)}>تصحيح آلي مبدئي</Button>}
              {(allQuestions || []).map((q, idx) => {
                const a = answerText(r.answers[q.id], q);
                const expected = correctText(q);
                const cur = (marks[r.user_id] ?? r.marks)[q.id];
                const setMark = (v: QuizMark | undefined) => setMarks((previous) => {
                  const next = { ...(previous[r.user_id] ?? r.marks) };
                  if (v === undefined) delete next[q.id]; else next[q.id] = v;
                  return { ...previous, [r.user_id]: next };
                });
                const numericScore = markScore(cur, q.points);
                return (
                  <div key={q.id} className="space-y-1.5 border-b border-border/60 last:border-0 pb-2 last:pb-0">
                    <p className="text-[11px] font-bold">
                      {idx + 1}. <MathText text={q.question} className="inline" /> <span className="text-muted-foreground">({q.points} درجة)</span>
                    </p>
                    <p className="text-[11px]">
                      <span className="text-muted-foreground">إجابة الطالب: </span>
                      <MathText text={a.text || "لا توجد إجابة"} className="font-semibold" />
                    </p>
                    {expected !== "" && (
                      <div className="text-[11px] text-muted-foreground">الإجابة النموذجية: <MathText text={expected} /></div>
                    )}
                    {r.feedback[q.id] && <p className="text-[11px] text-muted-foreground">ملاحظة التصحيح المبدئي: {r.feedback[q.id]}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="flex items-center gap-2 text-xs">
                        الدرجة
                        <input type="number" min={0} max={q.points} step="any"
                          aria-label={`درجة السؤال ${idx + 1}`} value={typeof cur === "number" ? cur : numericScore ?? ""}
                          onChange={(event) => setMark(event.target.value === "" ? undefined : event.target.valueAsNumber)}
                          className="input-base w-24" />
                        <span className="text-muted-foreground">/ {q.points}</span>
                      </label>
                      <Button type="button" size="sm" variant={numericScore === q.points ? "default" : "outline"} onClick={() => setMark(true)}>صح ✓</Button>
                      <Button type="button" size="sm" variant={numericScore === 0 ? "destructive" : "outline"} onClick={() => setMark(false)}>خطأ ✗</Button>
                      {cur !== undefined && numericScore === undefined && <span className="text-xs text-destructive">أدخل درجة من 0 إلى {q.points}</span>}
                    </div>
                    {a.media_url && <TaskMediaViewer path={a.media_url} kind={a.media_kind} />}
                  </div>
                );
              })}
              {(() => {
                const m = marks[r.user_id] ?? r.marks;
                const qs = allQuestions || [];
                const { complete: done, score } = reviewSummary(qs, m);
                return (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold">الدرجة: {score} / {r.total}</span>
                    <Button type="button" size="sm"
                      onClick={() => gradeMut.mutate({ userId: r.user_id, m })}
                      disabled={gradeMut.isPending || !done}
                      className="text-[11px] font-bold"
                    >
                      {gradeMut.isPending ? "جارٍ الاعتماد…" : "اعتماد النتيجة"}
                    </Button>
                    {!done && <span className="text-[10px] text-muted-foreground">صحّح كل الأسئلة أولًا</span>}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default TrainerQuizzes;
