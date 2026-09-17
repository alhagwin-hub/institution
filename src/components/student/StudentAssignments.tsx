import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, NotebookPen, CalendarDays, CheckCircle2, Send, Lock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TaskMediaViewer, VoiceRecorder } from "@/components/common/TaskMedia";

type Assignment = {
  id: string;
  title: string;
  description: string | null;
  section_id: string | null;
  due_at: string | null;
  max_points: number;
  trainer_id: string;
  media_url: string | null;
  media_kind: string | null;
};

type Submission = {
  id: string;
  assignment_id: string;
  content: string | null;
  file_url: string | null;
  audio_url: string | null;
  student_note: string | null;
  grade: number | null;
  submitted_at: string;
};

const MAX_VIOLATIONS = 2;

const StudentAssignments = ({ userId }: { userId: string }) => {
  const qc = useQueryClient();
  const [active, setActive] = useState<Assignment | null>(null);
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [audioPath, setAudioPath] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [violations, setViolations] = useState(0);
  const violationsRef = useRef(0);
  const submittedRef = useRef(false);
  const contentRef = useRef("");
  const fileRef = useRef("");
  const audioRef = useRef<string | null>(null);
  const noteRef = useRef("");

  const { data, isLoading } = useQuery({
    queryKey: ["student-assignments", userId],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("assignments")
        .select("id, title, description, section_id, due_at, max_points, trainer_id, media_url, media_kind")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const assignments = (rows || []) as Assignment[];
      if (assignments.length === 0) {
        return { assignments, subs: [] as Submission[], trainers: new Map<string, string>(), sections: new Map<string, string>() };
      }

      const { data: subs } = await supabase
        .from("assignment_submissions")
        .select("id, assignment_id, content, file_url, audio_url, student_note, grade, submitted_at")
        .eq("user_id", userId);

      const trainerIds = Array.from(new Set(assignments.map((a) => a.trainer_id)));
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", trainerIds);
      const trainers = new Map((profs || []).map((p) => [p.user_id as string, (p.full_name as string) || "المدرب"]));

      const sectionIds = Array.from(new Set(assignments.map((a) => a.section_id).filter(Boolean))) as string[];
      const { data: secs } = sectionIds.length
        ? await supabase.from("course_sections").select("id, name").in("id", sectionIds)
        : { data: [] as { id: string; name: string }[] };
      const sections = new Map(((secs || []) as { id: string; name: string }[]).map((s) => [s.id, s.name]));

      return { assignments, subs: (subs || []) as Submission[], trainers, sections };
    },
  });

  const exitLock = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch { /* ignore */ }
  };

  const submitMut = useMutation({
    mutationFn: async () => {
      if (!active) return;
      const { error } = await supabase.from("assignment_submissions").upsert(
        {
          assignment_id: active.id,
          user_id: userId,
          content: contentRef.current.trim() || null,
          file_url: fileRef.current.trim() || null,
          audio_url: audioRef.current,
          student_note: noteRef.current.trim() || null,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "assignment_id,user_id" },
      );
      if (error) throw error;
    },
    onSuccess: async () => {
      submittedRef.current = true;
      violationsRef.current = 0;
      qc.invalidateQueries({ queryKey: ["student-assignments", userId] });
      toast.success("تم تسليم الواجب — ستظهر الدرجة بعد تصحيح المدرب");
      await exitLock();
      setActive(null);
      setContent(""); setFileUrl(""); setViolations(0);
      setAudioPath(null); setNote("");
      audioRef.current = null; noteRef.current = "";
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const startAssignment = (a: Assignment, sub: Submission | null) => {
    submittedRef.current = false;
    setActive(a);
    setContent(sub?.content || "");
    setFileUrl(sub?.file_url || "");
    setAudioPath(sub?.audio_url || null);
    setNote(sub?.student_note || "");
    contentRef.current = sub?.content || "";
    fileRef.current = sub?.file_url || "";
    audioRef.current = sub?.audio_url || null;
    noteRef.current = sub?.student_note || "";
    setViolations(0);
    violationsRef.current = 0;
    setTimeout(async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      } catch { /* ignore */ }
    }, 60);
  };

  // Secure mode: block copy/paste/context menu/shortcuts, detect leaving the page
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
        toast.error("هذا الإجراء ممنوع أثناء حل الواجب");
      }
    };

    const registerViolation = async () => {
      if (submittedRef.current || !active) return;
      const next = violationsRef.current + 1;
      violationsRef.current = next;
      const { error } = await supabase
        .from("assignment_violations")
        .upsert({ assignment_id: active.id, user_id: userId, count: next }, { onConflict: "assignment_id,user_id" });
      if (error) console.error("violation log failed", error);
      setViolations(next);
      if (next >= MAX_VIOLATIONS) {
        const hasAnswer = !!(contentRef.current.trim() || fileRef.current.trim() || audioRef.current);
        if (!hasAnswer) {
          // لا نسلّم إجابة فارغة — نغلق الجلسة ويمكن للطالب المحاولة مجددًا
          toast.error("تم إغلاق الواجب بسبب الخروج المتكرر. لم يتم تسليم أي إجابة، يمكنك البدء من جديد.");
          submittedRef.current = true;
          await exitLock();
          setActive(null);
          setContent(""); setFileUrl(""); setViolations(0);
          setAudioPath(null); setNote(""); noteRef.current = "";
          return;
        }
        toast.error("تم رصد خروج متكرر، سيتم تسليم الواجب تلقائيًا");
        submitMut.mutate();
      } else {
        toast.error(`تحذير ${next}/${MAX_VIOLATIONS}: لا يمكنك مغادرة صفحة الواجب`);
      }
    };

    const onVisibility = () => { if (document.hidden) registerViolation(); };
    const onBlur = () => registerViolation();
    const onFsChange = () => {
      if (!document.fullscreenElement && !submittedRef.current) {
        registerViolation();
        setTimeout(() => {
          if (!submittedRef.current && !document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          }
        }, 300);
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };

    document.addEventListener("copy", block);
    document.addEventListener("cut", block);
    document.addEventListener("paste", block);
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      document.removeEventListener("copy", block);
      document.removeEventListener("cut", block);
      document.removeEventListener("paste", block);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }
  if (!data || data.assignments.length === 0) return null;

  const subFor = (id: string) => data.subs.find((s) => s.assignment_id === id) || null;

  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <NotebookPen className="w-5 h-5 text-primary" /> واجباتي
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {data.assignments.map((a) => {
          const sub = subFor(a.id);
          return (
            <div key={a.id} className="card-modern p-4 flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground truncate">
                    {a.section_id ? data.sections.get(a.section_id) : ""} • المدرب: {data.trainers.get(a.trainer_id) || "المدرب"}
                  </p>
                  <h3 className="font-bold text-sm text-card-foreground truncate">{a.title}</h3>
                </div>
                {sub ? (
                  <span className={`shrink-0 text-[11px] font-bold px-2 py-1 rounded-full inline-flex items-center gap-1 ${sub.grade !== null ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                    <CheckCircle2 className="w-3 h-3" />
                    {sub.grade !== null ? `${sub.grade} / ${a.max_points}` : "بانتظار التصحيح"}
                  </span>
                ) : (
                  <span className="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full bg-muted text-muted-foreground">مطلوب</span>
                )}
              </div>
              {a.description && <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">{a.description}</p>}
              <div className="flex items-center justify-between gap-2 mt-auto pt-1">
                <span className="text-[11px] text-muted-foreground inline-flex items-center gap-1">
                  {a.due_at && (<><CalendarDays className="w-3.5 h-3.5" /> {new Date(a.due_at).toLocaleDateString("ar")}</>)}
                </span>
                {sub ? (
                  <span className="text-[11px] font-bold text-muted-foreground">تم التسليم</span>
                ) : (
                  <button
                    onClick={() => startAssignment(a, sub)}
                    className="inline-flex items-center gap-1.5 gradient-primary text-white text-xs font-bold px-3 py-2 rounded-xl"
                  >
                    <Send className="w-3.5 h-3.5" /> ابدأ الواجب
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!active} onOpenChange={() => { /* locked until submit */ }}>
        <DialogContent
          className="max-w-lg max-h-[85vh] overflow-y-auto [&>button]:hidden"
          dir="rtl"
          onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader><DialogTitle>{active?.title}</DialogTitle></DialogHeader>

          <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-[11px] text-amber-800">
            <Lock className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              وضع الواجب المؤمّن: النسخ واللصق والخروج من الشاشة أو فتح صفحة أخرى ممنوع. بعد {MAX_VIOLATIONS} محاولات
              يتم تسليم الواجب تلقائيًا. يُفتح الجهاز بعد الضغط على «تسليم الواجب».
            </span>
          </div>
          {violations > 0 && (
            <div className="flex items-center gap-2 text-[11px] font-bold text-destructive">
              <ShieldAlert className="w-4 h-4" /> تحذيرات: {violations} / {MAX_VIOLATIONS}
            </div>
          )}

          {active?.description && (
            <p className="text-xs text-muted-foreground whitespace-pre-wrap select-none">{active.description}</p>
          )}
          {active?.media_url && <TaskMediaViewer path={active.media_url} kind={active.media_kind} />}


          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">إجابتك</label>
              <textarea
                value={content}
                onChange={(e) => { setContent(e.target.value); contentRef.current = e.target.value; }}
                onPaste={(e) => { e.preventDefault(); toast.error("اللصق ممنوع أثناء حل الواجب"); }}
                rows={8}
                className="input-base"
                placeholder="اكتب إجابتك هنا…"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">رابط ملف (اختياري)</label>
              <input
                value={fileUrl}
                onChange={(e) => { setFileUrl(e.target.value); fileRef.current = e.target.value; }}
                className="input-base"
                placeholder="https://…"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">إجابة صوتية (للمحادثة والنطق)</label>
              <VoiceRecorder
                folder="assignment-answers"
                value={audioPath}
                onChange={(p) => { setAudioPath(p); audioRef.current = p; }}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">ملاحظة للمدرب (اختياري)</label>
              <textarea
                value={note}
                onChange={(e) => { setNote(e.target.value); noteRef.current = e.target.value; }}
                rows={2}
                className="input-base"
                placeholder="أي ملاحظة تودين إضافتها…"
              />
            </div>
          </div>

          <DialogFooter>
            <button
              onClick={() => submitMut.mutate()}
              disabled={submitMut.isPending || (!content.trim() && !fileUrl.trim() && !audioPath)}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {submitMut.isPending ? "جارٍ التسليم…" : "تسليم الواجب"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default StudentAssignments;
