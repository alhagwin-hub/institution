import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Plus, Trash2, NotebookPen, CalendarDays, Eye, EyeOff, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { TaskMediaUpload, TaskMediaViewer } from "@/components/common/TaskMedia";
import type { MediaKind } from "@/lib/taskMedia";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

type Assignment = {
  id: string;
  title: string;
  description: string | null;
  section_id: string | null;
  due_at: string | null;
  max_points: number;
  is_published: boolean;
  created_at: string;
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const TrainerAssignments = ({ userId, sections }: { userId: string; sections: SectionLite[] }) => {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [subsFor, setSubsFor] = useState<Assignment | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [maxPoints, setMaxPoints] = useState("10");
  const [publish, setPublish] = useState(true);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaKind, setMediaKind] = useState<MediaKind | null>(null);

  const resetForm = () => {
    setTitle(""); setDescription(""); setSectionId(sections[0]?.id || "");
    setDueAt(""); setMaxPoints("10"); setPublish(true);
    setMediaUrl(null); setMediaKind(null);
  };

  const { data: assignments, isLoading } = useQuery({
    queryKey: ["trainer-assignments", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assignments").select("*").eq("trainer_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Assignment[];
    },
  });

  const createMut = useMutation({
    mutationFn: async () => {
      const section = sections.find((s) => s.id === sectionId);
      const { error } = await supabase.from("assignments").insert({
        trainer_id: userId,
        section_id: sectionId,
        course_id: section?.course_id || null,
        title: title.trim(),
        description: description.trim() || null,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
        max_points: Number(maxPoints) || 10,
        is_published: publish,
        media_url: mediaUrl,
        media_kind: mediaKind,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-assignments", userId] });
      toast.success("تم إنشاء الواجب");
      setOpen(false);
      resetForm();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const togglePublishMut = useMutation({
    mutationFn: async (a: Assignment) => {
      const { error } = await supabase.from("assignments").update({ is_published: !a.is_published }).eq("id", a.id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trainer-assignments", userId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("assignments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-assignments", userId] });
      toast.success("تم حذف الواجب");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const canSave = title.trim() !== "" && sectionId !== "";
  const sectionName = (id: string | null) => sections.find((s) => s.id === id)?.name || "—";

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-sm inline-flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-primary" /> الواجبات
        </h2>
        <button
          onClick={() => { resetForm(); setOpen(true); }}
          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4" /> إدراج واجب
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : !assignments || assignments.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <NotebookPen className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">لا توجد واجبات بعد. اضغط «إدراج واجب» لإضافة أول واجب لشعبتك.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignments.map((a) => (
            <motion.div key={a.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border border-border p-5 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-muted-foreground truncate">{sectionName(a.section_id)}</p>
                  <h3 className="font-bold text-card-foreground truncate">{a.title}</h3>
                </div>
                <span className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full ${a.is_published ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}`}>
                  {a.is_published ? "منشور" : "مسودة"}
                </span>
              </div>
              {a.description && <p className="text-[11px] text-muted-foreground line-clamp-2">{a.description}</p>}
              <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                <span>الدرجة: {a.max_points}</span>
                {a.due_at && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" /> {new Date(a.due_at).toLocaleDateString("ar")}
                  </span>
                )}
              </div>
              <div className="flex gap-2 mt-auto">
                <button onClick={() => setSubsFor(a)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  <Users className="w-3.5 h-3.5" /> التسليمات
                </button>
                <button onClick={() => togglePublishMut.mutate(a)}
                  className="inline-flex items-center justify-center gap-1.5 border border-border text-xs font-bold px-3 py-2 rounded-xl hover:bg-muted">
                  {a.is_published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                <button onClick={() => deleteMut.mutate(a.id)}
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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto" dir="rtl" onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader><DialogTitle>إدراج واجب جديد</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="عنوان الواجب">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className="input-base" placeholder="واجب الوحدة الأولى" />
            </Field>
            <Field label="تفاصيل الواجب">
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className="input-base" placeholder="اكتب المطلوب من الطالب…" />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Field label="الشعبة">
                <select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="input-base">
                  <option value="">اختر الشعبة</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}{s.courses?.title ? ` — ${s.courses.title}` : ""}</option>
                  ))}
                </select>
              </Field>
              <Field label="الدرجة الكاملة">
                <input type="number" min={1} value={maxPoints} onChange={(e) => setMaxPoints(e.target.value)} className="input-base" />
              </Field>
              <Field label="آخر موعد">
                <input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} className="input-base" />
              </Field>
            </div>
            <TaskMediaUpload
              folder="assignment"
              value={mediaUrl}
              kind={mediaKind}
              label="مرفق الواجب (صوت أو صورة أو فيديو أو ملف)"
              onChange={(path, kind) => { setMediaUrl(path); setMediaKind(kind); }}
            />
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="w-4 h-4 accent-primary" />
              نشر الواجب لطلاب الشعبة فورًا
            </label>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => createMut.mutate()}
              disabled={!canSave || createMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {createMut.isPending ? "جارٍ الحفظ…" : "حفظ الواجب"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Submissions dialog */}
      <Dialog open={!!subsFor} onOpenChange={(v) => !v && setSubsFor(null)}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>تسليمات: {subsFor?.title}</DialogTitle></DialogHeader>
          {subsFor && <AssignmentSubmissions assignment={subsFor} />}
        </DialogContent>
      </Dialog>
    </section>
  );
};

const AssignmentSubmissions = ({ assignment }: { assignment: Assignment }) => {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["assignment-submissions", assignment.id],
    queryFn: async () => {
      const [{ data: subs, error }, { data: students, error: e2 }] = await Promise.all([
        supabase.from("assignment_submissions").select("id, user_id, content, file_url, audio_url, student_note, grade, submitted_at").eq("assignment_id", assignment.id),
        supabase.from("section_students").select("user_id").eq("section_id", assignment.section_id || ""),
      ]);
      if (error) throw error;
      if (e2) throw e2;
      const ids = (students || []).map((s) => s.user_id as string);
      let names = new Map<string, string>();
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
        names = new Map((profs || []).map((p) => [p.user_id as string, (p.full_name as string) || "متدرب"]));
      }
      const { data: viol } = await supabase
        .from("assignment_violations").select("user_id, count").eq("assignment_id", assignment.id);
      const violations = new Map(((viol || []) as { user_id: string; count: number }[]).map((v) => [v.user_id, v.count]));
      return ids.map((uid) => {
        const sub = (subs || []).find((s) => s.user_id === uid);
        return {
          user_id: uid,
          name: names.get(uid) || "متدرب",
          violations: violations.get(uid) || 0,
          sub: sub || null,
        };
      });

    },
  });

  const gradeMut = useMutation({
    mutationFn: async ({ id, grade }: { id: string; grade: number }) => {
      const { error } = await supabase.from("assignment_submissions").update({ grade }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["assignment-submissions", assignment.id] });
      toast.success("تم حفظ الدرجة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  if (!data || data.length === 0) return <p className="text-xs text-muted-foreground text-center py-6">لا يوجد طلاب في هذه الشعبة</p>;

  return (
    <div className="divide-y divide-border">
      {data.map((r) => (
        <div key={r.user_id} className="py-3 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="text-xs font-bold block">{r.name}</span>
              <span className="text-[10px] text-muted-foreground">
                {r.sub ? (r.sub.grade !== null ? `الدرجة: ${r.sub.grade} / ${assignment.max_points}` : "بانتظار التصحيح") : "—"}
                {r.violations > 0 && <span className="text-destructive font-bold"> • تحذيرات: {r.violations}</span>}
              </span>
            </div>

            {r.sub ? (
              <span className="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full bg-green-100 text-green-700">
                سلّم {new Date(r.sub.submitted_at).toLocaleDateString("ar")}
              </span>
            ) : (
              <span className="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full bg-muted text-muted-foreground">لم يسلّم</span>
            )}
          </div>
          {r.sub && (
            <div className="space-y-2">
              {r.sub.content && <p className="text-[11px] text-muted-foreground whitespace-pre-wrap bg-muted/30 rounded-xl p-3">{r.sub.content}</p>}
              {r.sub.file_url && (
                <a href={r.sub.file_url} target="_blank" rel="noreferrer" className="text-[11px] font-bold text-primary underline">
                  رابط المرفق
                </a>
              )}
              {r.sub.student_note && (
                <p className="text-[11px] text-muted-foreground whitespace-pre-wrap bg-muted/30 rounded-xl p-3">ملاحظة الطالب: {r.sub.student_note}</p>
              )}
              {r.sub.audio_url && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground">إجابة صوتية</span>
                  <TaskMediaViewer path={r.sub.audio_url} kind="audio" />
                </div>
              )}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">الدرجة</span>
                <input
                  type="number" min={0} max={assignment.max_points}
                  defaultValue={r.sub.grade ?? ""}
                  onBlur={(e) => {
                    const v = e.target.value;
                    if (v !== "") gradeMut.mutate({ id: r.sub!.id, grade: Number(v) });
                  }}
                  className="input-base w-24"
                />
                <span className="text-[11px] text-muted-foreground">من {assignment.max_points}</span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default TrainerAssignments;
