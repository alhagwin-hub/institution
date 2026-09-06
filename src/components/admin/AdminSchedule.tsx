import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Plus, Pencil, Trash2, Loader2, CalendarDays, Clock, MapPin, ChevronDown, Users } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Course = { id: string; title: string };
type Session = {
  id: string;
  course_id: string;
  title: string;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  sort_order: number;
  section_id: string | null;
};

const STATUS = [
  { value: "present", label: "حاضر", cls: "bg-green-100 text-green-700" },
  { value: "late", label: "متأخر", cls: "bg-yellow-100 text-yellow-700" },
  { value: "absent", label: "غائب", cls: "bg-red-100 text-red-700" },
  { value: "excused", label: "معذور", cls: "bg-blue-100 text-blue-700" },
] as const;

const emptySession = {
  title: "",
  session_date: "",
  start_time: "",
  end_time: "",
  location: "",
  sort_order: 0,
  section_id: "",
};

const AdminSchedule = () => {
  const qc = useQueryClient();
  const [courseId, setCourseId] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Session | null>(null);
  const [form, setForm] = useState({ ...emptySession });
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: courses } = useQuery({
    queryKey: ["schedule-courses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("id,title").order("sort_order");
      if (error) throw error;
      return data as Course[];
    },
  });

  const { data: sections } = useQuery({
    queryKey: ["schedule-sections", courseId],
    enabled: !!courseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sections")
        .select("id,name")
        .eq("course_id", courseId)
        .order("created_at");
      if (error) throw error;
      return data as { id: string; name: string }[];
    },
  });

  const { data: sessions, isLoading } = useQuery({
    queryKey: ["course-sessions", courseId],
    enabled: !!courseId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sessions")
        .select("*")
        .eq("course_id", courseId)
        .order("session_date")
        .order("sort_order");
      if (error) throw error;
      return data as Session[];
    },
  });

  const upsertMut = useMutation({
    mutationFn: async () => {
      const payload = {
        course_id: courseId,
        title: form.title,
        session_date: form.session_date,
        start_time: form.start_time || null,
        end_time: form.end_time || null,
        location: form.location || null,
        sort_order: form.sort_order,
        section_id: form.section_id || null,
      };
      if (editing) {
        const { error } = await supabase.from("course_sessions").update(payload).eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("course_sessions").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course-sessions", courseId] });
      toast.success(editing ? "تم تحديث الجلسة" : "تم إضافة الجلسة");
      setOpen(false);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("course_sessions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["course-sessions", courseId] });
      toast.success("تم حذف الجلسة");
      setToDelete(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...emptySession, sort_order: (sessions?.length || 0) + 1 });
    setOpen(true);
  };

  const openEdit = (s: Session) => {
    setEditing(s);
    setForm({
      title: s.title,
      session_date: s.session_date,
      start_time: s.start_time || "",
      end_time: s.end_time || "",
      location: s.location || "",
      sort_order: s.sort_order,
      section_id: s.section_id || "",
    });
    setOpen(true);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="font-bold text-lg">جدولة الدورات والحضور</h2>
          <p className="text-xs text-muted-foreground mt-1">حدّد الدورة لإدارة جلساتها وتسجيل حضور المتدربين</p>
        </div>
        {courseId && (
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
          >
            <Plus className="w-4 h-4" /> جلسة جديدة
          </button>
        )}
      </div>

      <select
        value={courseId}
        onChange={(e) => {
          setCourseId(e.target.value);
          setExpanded(null);
        }}
        className="input-base mb-6 max-w-md"
      >
        <option value="">— اختر الدورة —</option>
        {courses?.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>

      {!courseId ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          اختر دورة لعرض جدول جلساتها
        </p>
      ) : isLoading ? (
        <div className="flex justify-center p-10">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : sessions?.length === 0 ? (
        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
          لا توجد جلسات لهذه الدورة بعد
        </p>
      ) : (
        <div className="space-y-3">
          {sessions?.map((s) => (
            <div key={s.id} className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center shrink-0">
                  <CalendarDays className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-card-foreground">{s.title}</p>
                  <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5" />
                      {new Date(s.session_date).toLocaleDateString("ar")}
                    </span>
                    {(s.start_time || s.end_time) && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {s.start_time?.slice(0, 5)}
                        {s.end_time ? ` - ${s.end_time.slice(0, 5)}` : ""}
                      </span>
                    )}
                    {s.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {s.location}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg hover:bg-muted text-primary">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setToDelete(s.id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <button
                onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold py-2 border-t border-border hover:bg-muted/50 text-primary"
              >
                <Users className="w-3.5 h-3.5" /> الحضور
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expanded === s.id ? "rotate-180" : ""}`} />
              </button>
              {expanded === s.id && <Attendance sessionId={s.id} courseId={courseId} />}
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "تعديل جلسة" : "جلسة جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Field label="الشعبة (اختياري)">
              <select
                value={form.section_id}
                onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                className="input-base"
              >
                <option value="">— كل طلاب الدورة —</option>
                {sections?.map((sec) => (
                  <option key={sec.id} value={sec.id}>{sec.name}</option>
                ))}
              </select>
            </Field>
            <Field label="عنوان الجلسة">
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-base" placeholder="المحاضرة الأولى" />
            </Field>
            <Field label="التاريخ">
              <input type="date" value={form.session_date} onChange={(e) => setForm({ ...form, session_date: e.target.value })} className="input-base" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="وقت البداية">
                <input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="input-base" />
              </Field>
              <Field label="وقت النهاية">
                <input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="input-base" />
              </Field>
            </div>
            <Field label="المكان / الرابط">
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-base" placeholder="القاعة 1 أو رابط أونلاين" />
            </Field>
            <Field label="الترتيب">
              <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className="input-base" />
            </Field>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">
              إلغاء
            </button>
            <button
              onClick={() => upsertMut.mutate()}
              disabled={!form.title || !form.session_date || upsertMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >
              حفظ
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف الجلسة؟</AlertDialogTitle>
            <AlertDialogDescription>سيتم حذف سجلات الحضور المرتبطة بها. لا يمكن التراجع.</AlertDialogDescription>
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

type Enrolled = { user_id: string; full_name_ar: string | null; full_name_en: string | null };
type AttRow = { user_id: string; status: string };

const Attendance = ({ sessionId, courseId }: { sessionId: string; courseId: string }) => {
  const qc = useQueryClient();

  const { data: students, isLoading: loadingStudents } = useQuery({
    queryKey: ["enrolled-students", courseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enrollment_forms")
        .select("user_id, full_name_ar, full_name_en")
        .eq("course_id", courseId)
        .not("user_id", "is", null);
      if (error) throw error;
      const seen = new Set<string>();
      return (data as Enrolled[]).filter((s) => {
        if (!s.user_id || seen.has(s.user_id)) return false;
        seen.add(s.user_id);
        return true;
      });
    },
  });

  const { data: attendance, isLoading: loadingAtt } = useQuery({
    queryKey: ["attendance", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("session_attendance")
        .select("user_id, status")
        .eq("session_id", sessionId);
      if (error) throw error;
      return data as AttRow[];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      const { error } = await supabase
        .from("session_attendance")
        .upsert({ session_id: sessionId, user_id: userId, status }, { onConflict: "session_id,user_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance", sessionId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const statusMap = new Map((attendance || []).map((a) => [a.user_id, a.status]));

  if (loadingStudents || loadingAtt) {
    return (
      <div className="flex justify-center p-6 border-t border-border bg-muted/30">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
      </div>
    );
  }

  if (!students || students.length === 0) {
    return (
      <p className="p-6 text-center text-xs text-muted-foreground border-t border-border bg-muted/30">
        لا يوجد متدربون مسجّلون في هذه الدورة بعد
      </p>
    );
  }

  return (
    <div className="border-t border-border bg-muted/30 divide-y divide-border">
      {students.map((st) => {
        const current = statusMap.get(st.user_id);
        return (
          <div key={st.user_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-xs font-medium text-card-foreground truncate">
              {st.full_name_ar || st.full_name_en || "متدرب"}
            </span>
            <div className="flex gap-1 shrink-0">
              {STATUS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStatus.mutate({ userId: st.user_id, status: s.value })}
                  className={`text-[10px] font-bold px-2 py-1 rounded-md transition-colors ${
                    current === s.value ? s.cls : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

export default AdminSchedule;