import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Loader2, Plus, Trash2, Award, Download } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

type GradeEntry = {
  id: string;
  user_id: string;
  title: string;
  kind: string;
  score: number;
  max_score: number;
  notes: string | null;
  graded_at: string;
};

const KINDS = [
  { value: "exam", label: "اختبار حضوري" },
  { value: "oral", label: "اختبار محادثة" },
  { value: "listening", label: "اختبار استماع" },
  { value: "participation", label: "مشاركة" },
  { value: "other", label: "أخرى" },
];

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

export const kindLabel = (k: string) => KINDS.find((x) => x.value === k)?.label || k;

const TrainerGrades = ({ userId, sections }: { userId: string; sections: SectionLite[] }) => {
  const qc = useQueryClient();
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ user_id: "", title: "", kind: "exam", score: "", max_score: "100", notes: "" });

  const activeSection = sectionId || sections[0]?.id || "";

  const { data: students, isLoading } = useQuery({
    queryKey: ["grades-section-students", activeSection],
    enabled: !!activeSection,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.from("section_students").select("user_id").eq("section_id", activeSection);
      if (error) throw error;
      const ids = (data || []).map((r) => r.user_id as string);
      if (!ids.length) return [] as { user_id: string; full_name: string }[];
      const { data: profs, error: e2 } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      if (e2) throw e2;
      return (profs || []) as { user_id: string; full_name: string }[];
    },
  });

  const { data: entries } = useQuery({
    queryKey: ["grade-entries", activeSection],
    enabled: !!activeSection,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("grade_entries").select("*").eq("section_id", activeSection)
        .order("graded_at", { ascending: false });
      if (error) throw error;
      return data as GradeEntry[];
    },
  });

  const { data: auto } = useQuery({
    queryKey: ["grades-auto", activeSection],
    enabled: !!activeSection,
    refetchInterval: 15000,
    queryFn: async () => {
      const [{ data: quizzes }, { data: assigns }] = await Promise.all([
        supabase.from("quizzes").select("id, title").eq("section_id", activeSection),
        supabase.from("assignments").select("id, title, max_points").eq("section_id", activeSection),
      ]);
      const quizIds = (quizzes || []).map((q) => q.id as string);
      const assignIds = (assigns || []).map((a) => a.id as string);
      const [{ data: qs }, { data: as }] = await Promise.all([
        quizIds.length
          ? supabase.from("quiz_submissions").select("quiz_id, user_id, score, total").in("quiz_id", quizIds).eq("needs_review", false)
          : Promise.resolve({ data: [] as any[] }),
        assignIds.length
          ? supabase.from("assignment_submissions").select("assignment_id, user_id, grade").in("assignment_id", assignIds)
          : Promise.resolve({ data: [] as any[] }),
      ]);
      return {
        quizTitles: new Map((quizzes || []).map((q) => [q.id as string, q.title as string])),
        assignTitles: new Map((assigns || []).map((a) => [a.id as string, { title: a.title as string, max: a.max_points as number }])),
        quizSubs: (qs || []) as { quiz_id: string; user_id: string; score: number; total: number }[],
        assignSubs: (as || []) as { assignment_id: string; user_id: string; grade: number | null }[],
      };
    },
  });

  const rows = useMemo(() => {
    return (students || []).map((s) => {
      const manual = (entries || []).filter((e) => e.user_id === s.user_id);
      const quizItems = (auto?.quizSubs || [])
        .filter((q) => q.user_id === s.user_id)
        .map((q) => ({ title: auto!.quizTitles.get(q.quiz_id) || "اختبار", score: Number(q.score), max: Number(q.total), kind: "اختبار إلكتروني" }));
      const assignItems = (auto?.assignSubs || [])
        .filter((a) => a.user_id === s.user_id && a.grade !== null)
        .map((a) => ({
          title: auto!.assignTitles.get(a.assignment_id)?.title || "واجب",
          score: Number(a.grade),
          max: Number(auto!.assignTitles.get(a.assignment_id)?.max || 10),
          kind: "واجب",
        }));
      const manualItems = manual.map((m) => ({ title: m.title, score: Number(m.score), max: Number(m.max_score), kind: kindLabel(m.kind), id: m.id }));
      const all = [...quizItems, ...assignItems, ...manualItems];
      const score = all.reduce((sum, i) => sum + i.score, 0);
      const max = all.reduce((sum, i) => sum + i.max, 0);
      return { ...s, items: all, score, max, pct: max > 0 ? Math.round((score / max) * 100) : 0 };
    });
  }, [students, entries, auto]);

  const addMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("grade_entries").insert({
        section_id: activeSection,
        user_id: form.user_id,
        trainer_id: userId,
        title: form.title.trim(),
        kind: form.kind,
        score: Number(form.score) || 0,
        max_score: Number(form.max_score) || 100,
        notes: form.notes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["grade-entries", activeSection] });
      toast.success("تم رصد الدرجة وإشعار الإدارة");
      setOpen(false);
      setForm({ user_id: "", title: "", kind: "exam", score: "", max_score: "100", notes: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("grade_entries").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["grade-entries", activeSection] });
      toast.success("تم حذف الدرجة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const exportCsv = () => {
    const csvCell = (c: unknown) => `"${String(c ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const lines = [["الطالب", "البند", "النوع", "الدرجة", "من"].join(",")];
    rows.forEach((r) => r.items.forEach((i) => lines.push([r.full_name, i.title, i.kind, i.score, i.max].map(csvCell).join(","))));
    rows.forEach((r) => lines.push([r.full_name, "المجموع", "", r.score, r.max].map(csvCell).join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "grades.csv";
    a.click();
  };

  if (sections.length === 0) {
    return <p className="text-xs text-muted-foreground text-center py-10">أنشئ شعبة أولًا لرصد الدرجات.</p>;
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-bold text-sm inline-flex items-center gap-2">
          <Award className="w-4 h-4 text-primary" /> سجل الدرجات
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <select value={activeSection} onChange={(e) => setSectionId(e.target.value)} className="input-base text-xs w-auto">
            {sections.map((s) => (
              <option key={s.id} value={s.id}>{s.name}{s.courses?.title ? ` — ${s.courses.title}` : ""}</option>
            ))}
          </select>
          <button onClick={exportCsv} className="inline-flex items-center gap-2 border border-border text-xs font-bold px-3 py-2.5 rounded-xl hover:bg-muted">
            <Download className="w-4 h-4" /> تصدير
          </button>
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl">
            <Plus className="w-4 h-4" /> رصد درجة
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : rows.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <p className="text-sm text-muted-foreground">لا يوجد طلاب في هذه الشعبة بعد.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => (
            <motion.div key={r.user_id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl border border-border p-5">
              <div className="flex items-center justify-between gap-3 mb-3">
                <h3 className="font-bold text-sm">{r.full_name}</h3>
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-primary/10 text-primary">
                  {r.score} / {r.max} ({r.pct}%)
                </span>
              </div>
              {r.items.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">لا توجد درجات مرصودة بعد.</p>
              ) : (
                <div className="divide-y divide-border">
                  {r.items.map((i, idx) => (
                    <div key={idx} className="flex items-center justify-between gap-3 py-2">
                      <div className="min-w-0">
                        <span className="text-xs font-semibold block truncate">{i.title}</span>
                        <span className="text-[10px] text-muted-foreground">{i.kind}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold">{i.score} / {i.max}</span>
                        {"id" in i && (
                          <button onClick={() => delMut.mutate((i as { id: string }).id)} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg" dir="rtl">
          <DialogHeader><DialogTitle>رصد درجة جديدة</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="الطالب">
              <select value={form.user_id} onChange={(e) => setForm({ ...form, user_id: e.target.value })} className="input-base">
                <option value="">اختر الطالب</option>
                {(students || []).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name}</option>)}
              </select>
            </Field>
            <Field label="اسم البند">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-base" placeholder="اختبار المستوى الأول" />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="النوع">
                <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="input-base">
                  {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
              </Field>
              <Field label="الدرجة">
                <input type="number" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} className="input-base" />
              </Field>
              <Field label="من">
                <input type="number" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} className="input-base" />
              </Field>
            </div>
            <Field label="ملاحظات">
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows={2} className="input-base" />
            </Field>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => addMut.mutate()}
              disabled={!form.user_id || !form.title.trim() || form.score === "" || addMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              {addMut.isPending ? "جارٍ الحفظ…" : "حفظ الدرجة"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default TrainerGrades;
