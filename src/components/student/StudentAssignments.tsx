import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, NotebookPen, CalendarDays, CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type Assignment = {
  id: string;
  title: string;
  description: string | null;
  section_id: string | null;
  due_at: string | null;
  max_points: number;
  trainer_id: string;
};

type Submission = {
  id: string;
  assignment_id: string;
  content: string | null;
  file_url: string | null;
  grade: number | null;
  submitted_at: string;
};

const StudentAssignments = ({ userId }: { userId: string }) => {
  const qc = useQueryClient();
  const [openFor, setOpenFor] = useState<Assignment | null>(null);
  const [content, setContent] = useState("");
  const [fileUrl, setFileUrl] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["student-assignments", userId],
    queryFn: async () => {
      const { data: rows, error } = await supabase
        .from("assignments")
        .select("id, title, description, section_id, due_at, max_points, trainer_id")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const assignments = (rows || []) as Assignment[];
      if (assignments.length === 0) return { assignments, subs: [] as Submission[], trainers: new Map<string, string>(), sections: new Map<string, string>() };

      const { data: subs } = await supabase
        .from("assignment_submissions")
        .select("id, assignment_id, content, file_url, grade, submitted_at")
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

  const submitMut = useMutation({
    mutationFn: async () => {
      if (!openFor) return;
      const { error } = await supabase.from("assignment_submissions").upsert(
        {
          assignment_id: openFor.id,
          user_id: userId,
          content: content.trim() || null,
          file_url: fileUrl.trim() || null,
          submitted_at: new Date().toISOString(),
        },
        { onConflict: "assignment_id,user_id" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["student-assignments", userId] });
      toast.success("تم إرسال الواجب");
      setOpenFor(null);
      setContent(""); setFileUrl("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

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
                  <span className="shrink-0 text-[11px] font-bold px-2 py-1 rounded-full bg-green-100 text-green-700 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {sub.grade !== null ? `${sub.grade}/${a.max_points}` : "تم التسليم"}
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
                <button
                  onClick={() => { setOpenFor(a); setContent(sub?.content || ""); setFileUrl(sub?.file_url || ""); }}
                  className="inline-flex items-center gap-1.5 gradient-primary text-white text-xs font-bold px-3 py-2 rounded-xl"
                >
                  <Send className="w-3.5 h-3.5" /> {sub ? "تعديل التسليم" : "تسليم الواجب"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Dialog open={!!openFor} onOpenChange={(v) => !v && setOpenFor(null)}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader><DialogTitle>تسليم: {openFor?.title}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">إجابتك</label>
              <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} className="input-base" placeholder="اكتب إجابتك هنا…" />
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">رابط ملف (اختياري)</label>
              <input value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} className="input-base" placeholder="https://…" />
            </div>
          </div>
          <DialogFooter>
            <button onClick={() => setOpenFor(null)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => submitMut.mutate()}
              disabled={submitMut.isPending || (!content.trim() && !fileUrl.trim())}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {submitMut.isPending ? "جارٍ الإرسال…" : "إرسال"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default StudentAssignments;
