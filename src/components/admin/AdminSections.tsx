import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { findSectionCandidates, sectionCandidateName, type SectionCandidate } from "@/lib/sectionCandidates";
import { Button } from "@/components/ui/button";
import {
  Plus, Pencil, Trash2, Loader2, Users, GraduationCap, ChevronDown, CalendarRange, UserPlus, X, Search,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Course = { id: string; title: string };
type Section = {
  id: string;
  course_id: string;
  name: string;
  trainer_id: string | null;
  capacity: number | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
};
type Profile = SectionCandidate;

const emptyForm = {
  name: "",
  trainer_id: "",
  capacity: "",
  start_date: "",
  end_date: "",
  notes: "",
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const AdminSections = () => {
  const qc = useQueryClient();
  const [courseId, setCourseId] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [trainersOpen, setTrainersOpen] = useState(false);

  const { data: courses } = useQuery({
    queryKey: ["sections-courses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("id,title").order("sort_order");
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["all-profiles"],
    refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("user_id, full_name, full_name_ar, full_name_en, phone")
        .order("full_name");
      if (error) throw error;
      return data as Profile[];
    },
  });

  const { data: trainerIds } = useQuery({
    queryKey: ["trainer-ids"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("user_id").eq("role", "trainer");
      if (error) throw error;
      return (data || []).map((r) => r.user_id as string);
    },
  });

  const trainers = useMemo(
    () => (profiles || []).filter((p) => (trainerIds || []).includes(p.user_id)),
    [profiles, trainerIds],
  );
  const nameOf = (userId: string | null) =>
    (profiles || []).find((p) => p.user_id === userId)?.full_name || "—";

  const { data: sections, isLoading } = useQuery({
    queryKey: ["course-sections", courseId],
    enabled: !!courseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sections")
        .select("*")
        .eq("course_id", courseId)
        .order("created_at");
      if (error) throw error;
      return data as Section[];
    },
  });

  const upsertMut = useMutation({
    mutationFn: async () => {
      const payload = {
        course_id: courseId,
        name: form.name,
        trainer_id: form.trainer_id || null,
        capacity: form.capacity ? Number(form.capacity) : null,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        notes: form.notes || null,
      };
      if (editing) {
        const { error } = await supabase.from("course_sections").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("course_sections").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course-sections", courseId] });
      toast.success(editing ? "تم تحديث الشعبة" : "تم إنشاء الشعبة");
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_sections").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course-sections", courseId] });
      toast.success("تم حذف الشعبة");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const roleMut = useMutation({
    mutationFn: async ({ userId, add }: { userId: string; add: boolean }) => {
      if (add) {
        const { error } = await supabase.from("user_roles").insert({ user_id: userId, role: "trainer" });
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_roles").delete().eq("user_id", userId).eq("role", "trainer");
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-ids"] });
      toast.success("تم تحديث قائمة المدربين");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptyForm, name: `الشعبة ${(sections?.length || 0) + 1}` });
    setOpen(true);
  };

  const openEdit = (s: Section) => {
    setEditing(s);
    setForm({
      name: s.name,
      trainer_id: s.trainer_id || "",
      capacity: s.capacity ? String(s.capacity) : "",
      start_date: s.start_date || "",
      end_date: s.end_date || "",
      notes: s.notes || "",
    });
    setOpen(true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-bold text-lg">الشُعب والمدربون</h2>
          <p className="text-xs text-muted-foreground mt-1">
            قسّم كل دورة إلى شُعب، عيّن لكل شعبة مدربًا وطلابًا، وسيظهر جدولها لهم مباشرة
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setTrainersOpen(true)}
            className="inline-flex items-center gap-2 border border-border text-xs font-bold px-4 py-2 rounded-xl hover:bg-muted"
          >
            <GraduationCap className="w-4 h-4" /> إدارة المدربين
          </button>
          {courseId && (
            <button
              onClick={openNew}
              className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
            >
              <Plus className="w-4 h-4" /> شعبة جديدة
            </button>
          )}
        </div>
      </div>

      <select
        value={courseId}
        onChange={(e) => { setCourseId(e.target.value); setExpanded(null); }}
        className="input-base mb-6 max-w-md"
      >
        <option value="">— اختر الدورة —</option>
        {courses?.map((c) => (
          <option key={c.id} value={c.id}>{c.title}</option>
        ))}
      </select>

      {!courseId ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          اختر دورة لعرض شُعبها
        </p>
      ) : isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : sections?.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          لا توجد شُعب لهذه الدورة بعد
        </p>
      ) : (
        <div className="space-y-3">
          {sections?.map((s) => (
            <div key={s.id} className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-card-foreground">{s.name}</p>
                  <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" /> {s.trainer_id ? nameOf(s.trainer_id) : "بدون مدرب"}
                    </span>
                    {(s.start_date || s.end_date) && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarRange className="w-3.5 h-3.5" />
                        {s.start_date ? new Date(s.start_date).toLocaleDateString("ar") : "…"}
                        {" - "}
                        {s.end_date ? new Date(s.end_date).toLocaleDateString("ar") : "…"}
                      </span>
                    )}
                    {s.capacity && <span>السعة: {s.capacity}</span>}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-muted text-primary">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => setToDelete(s.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <button
                onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-2 border-t border-border hover:bg-muted/50 text-primary"
              >
                <Users className="w-3.5 h-3.5" /> طلاب الشعبة
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded === s.id ? "rotate-180" : ""}`} />
              </button>
              {expanded === s.id && <SectionStudents sectionId={s.id} />}
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "تعديل الشعبة" : "شعبة جديدة"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="اسم الشعبة">
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-base" placeholder="الشعبة أ - صباحية" />
            </Field>
            <Field label="المدرب">
              <select value={form.trainer_id} onChange={(e) => setForm({ ...form, trainer_id: e.target.value })} className="input-base">
                <option value="">— بدون مدرب —</option>
                {trainers.map((t) => (
                  <option key={t.user_id} value={t.user_id}>{t.full_name}</option>
                ))}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="تاريخ البداية">
                <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="input-base" />
              </Field>
              <Field label="تاريخ النهاية">
                <input type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} className="input-base" />
              </Field>
            </div>
            <Field label="السعة">
              <input type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="input-base" placeholder="25" />
            </Field>
            <Field label="ملاحظات">
              <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="input-base min-h-20" />
            </Field>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => upsertMut.mutate()}
              disabled={!form.name || upsertMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >حفظ</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={trainersOpen} onOpenChange={setTrainersOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>إدارة المدربين</DialogTitle></DialogHeader>
          <TrainersManager
            profiles={profiles || []}
            trainerIds={trainerIds || []}
            onToggle={(userId, add) => roleMut.mutate({ userId, add })}
            pending={roleMut.isPending}
          />
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف الشعبة؟</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف جلسات الشعبة وقوائم طلابها. لا يمكن التراجع.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={() => toDelete && deleteMut.mutate(toDelete)}>حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const TrainersManager = ({
  profiles, trainerIds, onToggle, pending,
}: {
  profiles: Profile[];
  trainerIds: string[];
  onToggle: (userId: string, add: boolean) => void;
  pending: boolean;
}) => {
  const [q, setQ] = useState("");
  const filtered = profiles
    .filter((p) => (q.trim() ? (p.full_name || "").toLowerCase().includes(q.trim().toLowerCase()) : true))
    .slice(0, 40);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم..." className="input-base pr-10" />
      </div>
      <div className="divide-y divide-border rounded-xl border border-border max-h-80 overflow-y-auto">
        {filtered.length === 0 && <p className="p-6 text-center text-xs text-muted-foreground">لا توجد نتائج</p>}
        {filtered.map((p) => {
          const isTrainer = trainerIds.includes(p.user_id);
          return (
            <div key={p.user_id} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{p.full_name || "—"}</p>
                <p className="text-[10px] text-muted-foreground" dir="ltr">{p.phone || ""}</p>
              </div>
              <button
                disabled={pending}
                onClick={() => onToggle(p.user_id, !isTrainer)}
                className={`text-[10px] font-bold px-3 py-1.5 rounded-lg disabled:opacity-50 ${
                  isTrainer ? "bg-destructive/10 text-destructive" : "gradient-primary text-white"
                }`}
              >
                {isTrainer ? "إلغاء التعيين" : "تعيين كمدرب"}
              </button>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-muted-foreground">
        المدرب يدخل من صفحة دخول الإدارة بنفس بريده وكلمة مروره، وسيتم تحويله للوحة المدرب.
      </p>
    </div>
  );
};

const SectionStudents = ({ sectionId }: { sectionId: string }) => {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);

  const { data: candidates = [], error: candidateError, isLoading: candidatesLoading } = useQuery({
    queryKey: ["section-student-candidates"],
    refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_student_candidates");
      if (error) throw error;
      return data || [];
    },
  });

  const { data: memberProfiles = [] } = useQuery({
    queryKey: ["section-member-profiles", sectionId],
    refetchInterval: 10000,
    queryFn: async () => {
      const { data: members, error: memberError } = await supabase.from("section_students").select("user_id").eq("section_id", sectionId);
      if (memberError) throw memberError;
      if (!members?.length) return [];
      const { data, error } = await supabase.from("profiles")
        .select("user_id, full_name, full_name_ar, full_name_en, phone")
        .in("user_id", members.map((member) => member.user_id));
      if (error) throw error;
      return data || [];
    },
  });

  const { data: rows, isLoading } = useQuery({
    queryKey: ["section-students", sectionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("section_students").select("id, user_id").eq("section_id", sectionId);
      if (error) throw error;
      return data as { id: string; user_id: string }[];
    },
  });

  const addMut = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase.from("section_students").insert({ section_id: sectionId, user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["section-students", sectionId] });
      qc.invalidateQueries({ queryKey: ["section-member-profiles", sectionId] });
      toast.success("تمت إضافة الطالب للشعبة");
      setQ("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("section_students").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["section-students", sectionId] });
      qc.invalidateQueries({ queryKey: ["section-member-profiles", sectionId] });
      toast.success("تم إخراج الطالب من الشعبة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const filteredCandidates = findSectionCandidates(candidates, (rows || []).map((row) => row.user_id), q);

  if (isLoading) {
    return <div className="flex justify-center p-6 border-t border-border bg-muted/30"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }

  return (
    <div className="border-t border-border bg-muted/30 p-4 space-y-3">
      {(rows || []).length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-2">لا يوجد طلاب في هذه الشعبة بعد</p>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border bg-card">
          {(rows || []).map((r) => (
            <div key={r.id} className="flex items-center justify-between px-3 py-2">
              <span className="text-xs font-medium">
                {(() => {
                  const profile = memberProfiles.find((p) => p.user_id === r.user_id);
                  return profile ? sectionCandidateName(profile) : "متدرب";
                })()}
              </span>
              <button onClick={() => removeMut.mutate(r.id)} className="p-1 rounded-md text-destructive hover:bg-destructive/10">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {!adding ? (
        <button
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
        >
          <UserPlus className="w-3.5 h-3.5" /> إضافة طالب
        </button>
      ) : (
        <div className="space-y-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم العربي أو الإنجليزي أو الجوال" className="input-base" autoFocus />
          {candidateError && <p role="alert" className="text-xs text-destructive">تعذر تحميل المسجلين، حاول مجددًا.</p>}
          {candidatesLoading && <Loader2 className="h-4 w-4 animate-spin text-primary" />}
          {!candidatesLoading && !candidateError && filteredCandidates.length === 0 && <p className="text-xs text-muted-foreground">لا توجد نتائج</p>}
          <div className="max-h-64 overflow-y-auto space-y-2">
          {filteredCandidates.map((c) => (
            <Button
              key={c.user_id}
              onClick={() => addMut.mutate(c.user_id)}
              disabled={addMut.isPending}
              variant="outline"
              className="w-full h-auto justify-start whitespace-normal text-right text-xs px-3 py-2"
            >
              {sectionCandidateName(c)}{c.full_name_en ? ` / ${c.full_name_en}` : ""}{c.phone ? ` — ${c.phone}` : ""}
            </Button>
          ))}
          </div>
          <button onClick={() => { setAdding(false); setQ(""); }} className="text-[11px] text-muted-foreground hover:underline">
            إغلاق
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminSections;
