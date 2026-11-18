import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Loader2, LogOut, Home, Users, CalendarDays, Clock, MapPin, Plus, Pencil, Trash2, Bell,
  GraduationCap, ChevronDown, Phone, Radio, ClipboardList, Search,
} from "lucide-react";
import TrainerQuizzes from "@/components/trainer/TrainerQuizzes";
import TrainerSubmissions from "@/components/trainer/TrainerSubmissions";
import { Inbox } from "lucide-react";
import TrainerAssignments from "@/components/trainer/TrainerAssignments";
import TrainerPoints from "@/components/trainer/TrainerPoints";
import TrainerGrades from "@/components/trainer/TrainerGrades";
import TrainerContent from "@/components/trainer/TrainerContent";
import TrainerRecordings from "@/components/trainer/TrainerRecordings";
import TrainerLiveAttendance from "@/components/trainer/TrainerLiveAttendance";
import { NotebookPen, Award, BookMarked } from "lucide-react";
import { toast } from "sonner";
import { withLectureConfig, getLectureName } from "@/lib/jitsi";
import { getOrStartLecture } from "@/lib/lectureSession";
import LectureConnectionTips from "@/components/trainer/LectureConnectionTips";
import { supabase } from "@/integrations/supabase/client";
import { getCurrentUserRoles } from "@/lib/roles";
import { findSectionCandidates, sectionCandidateName } from "@/lib/sectionCandidates";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import Seo from "@/components/Seo";
import ProfileEditor from "@/components/account/ProfileEditor";
import NotificationCenter from "@/components/notifications/NotificationCenter";

type Section = {
  id: string;
  name: string;
  course_id: string;
  capacity: number | null;
  start_date: string | null;
  end_date: string | null;
  notes: string | null;
  is_live: boolean;
  meet_url: string | null;
  courses: { title: string } | null;
};
type Session = {
  id: string;
  title: string;
  session_date: string;
  start_time: string | null;
  end_time: string | null;
  location: string | null;
  sort_order: number;
};
type Student = { user_id: string; full_name: string; full_name_ar?: string | null; full_name_en?: string | null; phone: string | null; enrolled_course_title?: string | null };

const ProgramEditor = ({ initial, pending, onSave }: { initial: string; pending: boolean; onSave: (t: string) => void }) => {
  const [val, setVal] = useState(initial);
  useEffect(() => setVal(initial), [initial]);
  const changed = val.trim() && val.trim() !== initial;
  return (
    <div className="mt-1 flex gap-1">
      <input
        value={val}
        onChange={(e) => setVal(e.target.value)}
        placeholder="اكتب برنامج الطالب"
        maxLength={200}
        className="flex-1 min-w-0 text-[11px] rounded-md border border-border bg-background px-1.5 py-1"
      />
      {changed && (
        <button
          onClick={() => onSave(val.trim())}
          disabled={pending}
          className="text-[11px] font-bold px-2 rounded-md bg-primary text-primary-foreground disabled:opacity-50"
        >
          حفظ
        </button>
      )}
    </div>
  );
};

const STATUS = [
  { value: "present", label: "حاضر", cls: "bg-green-100 text-green-700" },
  { value: "late", label: "متأخر", cls: "bg-yellow-100 text-yellow-700" },
  { value: "absent", label: "غائب", cls: "bg-red-100 text-red-700" },
  { value: "excused", label: "معذور", cls: "bg-blue-100 text-blue-700" },
] as const;

const emptySession = { title: "", session_date: "", start_time: "", end_time: "", location: "", sort_order: 0 };
const emptySectionForm = { course_id: "", name: "", capacity: "", start_date: "", end_date: "", notes: "" };

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div>
    <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
    {children}
  </div>
);

const TrainerDashboard = () => {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [ready, setReady] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"sections" | "live" | "submissions" | "quizzes" | "assignments" | "grades" | "content" | "notifications">("sections");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Session | null>(null);
  const [form, setForm] = useState({ ...emptySession });
  const [expanded, setExpanded] = useState<string | null>(null);
  const [sectionOpen, setSectionOpen] = useState(false);
  const [sectionForm, setSectionForm] = useState({ ...emptySectionForm });
  const [sectionToDelete, setSectionToDelete] = useState<Section | null>(null);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [openingLecture, setOpeningLecture] = useState<string | null>(null);

  // Rejoin the saved active room; rotate only after the trainer explicitly ends it.
  const startJitsi = async (sectionId: string) => {
    if (openingLecture) return;
    setOpeningLecture(sectionId);
    const win = window.open("about:blank", "_blank");
    try {
      const link = await getOrStartLecture({
        read: async (id) => {
          const { data, error } = await supabase.from("course_sections")
            .select("meet_url,is_live").eq("id", id).single();
          if (error) throw error;
          return data;
        },
        activate: async (id, previousUrl, newUrl) => {
          let query = supabase.from("course_sections")
            .update({ meet_url: newUrl, meet_passcode: null, is_live: true })
            .eq("id", id).eq("is_live", false);
          query = previousUrl === null ? query.is("meet_url", null) : query.eq("meet_url", previousUrl);
          const { data, error } = await query.select("id").maybeSingle();
          if (error) throw error;
          return Boolean(data);
        },
      }, sectionId);
      const go = withLectureConfig(link, "trainer", await getLectureName(supabase));
      if (win) win.location.href = go; else window.location.href = go;
      toast.info("إذا ظهرت «فُصِل الاتصال» اضغطي «انضم مجددًا الآن» ولا تضغطي «إنهاء».", { duration: 10000 });
      qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
    } catch (error) {
      win?.close();
      toast.error(error instanceof Error ? error.message : "تعذر فتح المحاضرة؛ حاول مرة أخرى");
    } finally {
      setOpeningLecture(null);
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      const roles = await getCurrentUserRoles();
      const { data: { user } } = await supabase.auth.getUser();
      if (!mounted) return;
      if (!user || (!roles.includes("trainer") && !roles.includes("admin"))) {
        navigate("/admin-login", { replace: true });
        return;
      }
      setUserId(user.id);
      setReady(true);
    })();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate("/admin-login", { replace: true });
    });
    return () => { mounted = false; subscription.unsubscribe(); };
  }, [navigate]);

  const { data: sections, isLoading } = useQuery({
    queryKey: ["trainer-sections", userId],
    enabled: !!userId,
    refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sections")
        .select("id,name,course_id,capacity,start_date,end_date,notes,is_live,meet_url,meet_passcode,courses(title)")
        .eq("trainer_id", userId!)
        .order("created_at");
      if (error) throw error;
      return data as unknown as Section[];
    },
  });

  const current = sections?.find((s) => s.id === activeSection) || sections?.[0] || null;

  const { data: allCourses } = useQuery({
    queryKey: ["trainer-courses-list"],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("courses").select("id, title").order("sort_order");
      if (error) throw error;
      return data as { id: string; title: string }[];
    },
  });

  const { data: students } = useQuery({
    queryKey: ["trainer-section-students", current?.id],
    enabled: !!current,
    refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("section_students").select("user_id").eq("section_id", current!.id);
      if (error) throw error;
      const ids = (data || []).map((r) => r.user_id as string);
      if (ids.length === 0) return [] as Student[];
      const { data: profs, error: e2 } = await supabase
        .from("profiles").select("user_id, full_name, full_name_ar, full_name_en, phone, enrolled_course_title").in("user_id", ids);
      if (e2) throw e2;
      return profs as Student[];
    },
  });


  const [pickStudent, setPickStudent] = useState("");
  const [studentSearch, setStudentSearch] = useState("");

  const { data: candidates } = useQuery({
    queryKey: ["trainer-student-candidates", userId],
    enabled: !!userId,
    refetchInterval: 10000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_student_candidates");
      if (error) throw error;
      return (data || []) as Student[];
    },
  });


  const addStudentMut = useMutation({
    mutationFn: async (studentId: string) => {
      if (!current) throw new Error("اختر الشعبة أولًا");
      const { error } = await supabase
        .from("section_students").insert({ section_id: current.id, user_id: studentId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-section-students", current?.id] });
      setPickStudent("");
      toast.success("تمت إضافة الطالب للشعبة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeStudentMut = useMutation({
    mutationFn: async (studentId: string) => {
      const { error } = await supabase
        .from("section_students").delete()
        .eq("section_id", current!.id).eq("user_id", studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-section-students", current?.id] });
      toast.success("تمت إزالة الطالب من الشعبة");
    },
    onError: (e: Error) => toast.error(e.message),
  });


  const setCourseMut = useMutation({
    mutationFn: async ({ studentId, title }: { studentId: string; title: string }) => {
      const { error } = await supabase.rpc("trainer_set_student_program", { _student_id: studentId, _title: title });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-section-students", current?.id] });
      toast.success("تم تغيير برنامج الطالب");
    },
    onError: () => toast.error("تعذر تغيير البرنامج"),
  });

  const filteredCandidates = findSectionCandidates(
    candidates || [],
    (students || []).map((student) => student.user_id),
    studentSearch,
  );

  const { data: sessions } = useQuery({
    queryKey: ["trainer-section-sessions", current?.id],
    enabled: !!current,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("course_sessions").select("*").eq("section_id", current!.id)
        .order("session_date").order("sort_order");
      if (error) throw error;
      return data as Session[];
    },
  });

  const upsertMut = useMutation({
    mutationFn: async () => {
      const payload = {
        course_id: current!.course_id,
        section_id: current!.id,
        title: form.title,
        session_date: form.session_date,
        start_time: form.start_time || null,
        end_time: form.end_time || null,
        location: form.location || null,
        sort_order: form.sort_order,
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
      qc.invalidateQueries({ queryKey: ["trainer-section-sessions", current?.id] });
      toast.success(editing ? "تم تحديث الجلسة" : "تمت إضافة الجلسة");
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
      qc.invalidateQueries({ queryKey: ["trainer-section-sessions", current?.id] });
      toast.success("تم حذف الجلسة");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const createSectionMut = useMutation({
    mutationFn: async () => {
      if (!userId) throw new Error("غير مسجل");
      const { error } = await supabase.from("course_sections").insert({
        course_id: sectionForm.course_id,
        name: sectionForm.name,
        trainer_id: userId,
        capacity: sectionForm.capacity ? parseInt(sectionForm.capacity, 10) : null,
        start_date: sectionForm.start_date || null,
        end_date: sectionForm.end_date || null,
        notes: sectionForm.notes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
      toast.success("تم إنشاء الشعبة");
      setSectionOpen(false);
      setSectionForm({ ...emptySectionForm });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateSectionMut = useMutation({
    mutationFn: async () => {
      if (!userId || !editingSection) throw new Error("غير مسجل");
      const { error } = await supabase
        .from("course_sections")
        .update({
          course_id: sectionForm.course_id,
          name: sectionForm.name,
          capacity: sectionForm.capacity ? parseInt(sectionForm.capacity, 10) : null,
          start_date: sectionForm.start_date || null,
          end_date: sectionForm.end_date || null,
          notes: sectionForm.notes || null,
        })
        .eq("id", editingSection.id)
        .eq("trainer_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
      toast.success("تم تحديث بيانات الشعبة");
      setSectionOpen(false);
      setEditingSection(null);
      setSectionForm({ ...emptySectionForm });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteSectionMut = useMutation({
    mutationFn: async (sectionId: string) => {
      // حذف ذري عبر دالة قاعدة البيانات: إما حذف كامل أو لا شيء
      const { error } = await supabase.rpc("delete_section" as never, { _section_id: sectionId } as never);
      if (error) throw error;
    },
    onSuccess: (_, deletedId) => {
      if (activeSection === deletedId) setActiveSection(null);
      setExpanded(null);
      setSectionToDelete(null);
      qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
      toast.success("تم حذف الشعبة");
    },
    onError: (e: Error & { code?: string }) => {
      if (e.code === "23503") {
        toast.error("لا يمكن حذف الشعبة لوجود جلسات أو اختبارات أو واجبات أو محتوى مرتبط بها. احذف هذه البيانات أولًا.");
        return;
      }
      toast.error(e.message || "تعذر حذف الشعبة");
    },
  });

  const endBroadcastMut = useMutation({
    mutationFn: async (sectionId: string) => {
      const { error } = await supabase.from("course_sections").update({ is_live: false }).eq("id", sectionId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
      toast.success("تم إيقاف البث المباشر");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/", { replace: true });
  };

  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  }

  return (
    <div className="min-h-screen bg-muted/30" dir="rtl">
      <Seo title="لوحة المدرب/ة | معهد بناء المستقبل المشرق" description="لوحة المدرب لمتابعة الشُعب والطلاب والجداول والحضور." path="/trainer" />

      <header className="gradient-hero text-white">
        <div className="container py-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-black text-lg">لوحة المدرب/ة</h1>
              <p className="text-xs text-white/70">شُعبك وطلابك وجداولك في مكان واحد</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {userId && <ProfileEditor userId={userId} buttonClassName="border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground hover:bg-primary-foreground/20 hover:text-primary-foreground" />}
            <button
              onClick={() => setActiveTab("quizzes")}
              className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-white text-primary hover:bg-white/90 transition-colors shadow-sm"
            >
              <ClipboardList className="w-4 h-4" /> <span className="hidden sm:inline">وضع اختبار</span>
            </button>
            <button
              onClick={() => setActiveTab("live")}
              className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white transition-colors shadow-sm"
            >
              <Radio className="w-4 h-4" /> <span className="hidden sm:inline">ابدأ المحاضرة</span>
            </button>
            <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors">
              <Home className="w-4 h-4" /> <span className="hidden sm:inline">الموقع</span>
            </Link>
            <button onClick={handleLogout} className="inline-flex items-center gap-2 text-xs font-semibold px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors">
              <LogOut className="w-4 h-4" /> خروج
            </button>
          </div>
        </div>
      </header>

      <main className="container py-8 space-y-6">
        {isLoading ? (
          <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : (
          <></>
        )}
        {!isLoading && (
          <>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-border pb-0 overflow-x-auto">
              {[
                { id: "sections", label: "الشُعب والجلسات", icon: Users },
                { id: "submissions", label: "التسليمات", icon: Inbox },
                { id: "quizzes", label: "الاختبارات", icon: ClipboardList },
                { id: "assignments", label: "الواجبات", icon: NotebookPen },
                { id: "grades", label: "الدرجات", icon: Award },
                { id: "content", label: "الخطة والمحتوى", icon: BookMarked },
                { id: "notifications", label: "الإشعارات", icon: Bell },
                { id: "live", label: "البث المباشر", icon: Radio },
              ].map((t) => {
                const Icon = t.icon;
                const active = activeTab === (t.id as typeof activeTab);
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id as typeof activeTab)}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-colors whitespace-nowrap ${
                      active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <Icon className="w-4 h-4" /> {t.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "submissions" && userId && <TrainerSubmissions userId={userId} />}

            {activeTab === "quizzes" && userId && (
              <TrainerQuizzes userId={userId} sections={sections ?? []} />
            )}

            {activeTab === "assignments" && userId && (
              <div className="space-y-8">
                <TrainerQuizzes userId={userId} sections={sections ?? []} kind="assignment" />
                <TrainerAssignments userId={userId} sections={sections ?? []} />
              </div>
            )}

            {activeTab === "grades" && userId && (
              <div className="space-y-6">
                <TrainerGrades userId={userId} sections={sections ?? []} />
                <TrainerPoints userId={userId} sections={sections ?? []} />
              </div>
            )}

            {activeTab === "content" && userId && (
              <div className="space-y-4">
                <TrainerContent userId={userId} sections={sections ?? []} />
                <TrainerLiveAttendance userId={userId} />
                <TrainerRecordings userId={userId} />
              </div>
            )}

            {activeTab === "notifications" && userId && (
              <NotificationCenter role="trainer" userId={userId} sections={(sections ?? []).map((section) => ({ id: section.id, name: section.name }))} />
            )}

            {activeTab === "live" && (
              <section className="space-y-4">
                <h2 className="font-bold text-sm inline-flex items-center gap-2">
                  <Radio className="w-4 h-4 text-primary" /> إدارة البث المباشر
                </h2>
                <LectureConnectionTips />
                {(!sections || sections.length === 0) && (
                  <div className="p-10 text-center bg-card rounded-3xl border border-border">
                    <Radio className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">لا توجد شعبة مسندة لك حتى الآن. اطلب من الإدارة إنشاء شعبة وإسنادها لك.</p>
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(sections ?? []).map((s) => (
                    <motion.div
                      key={s.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-card rounded-2xl border border-border p-5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] text-muted-foreground truncate">{s.courses?.title}</p>
                          <h3 className="font-bold text-card-foreground truncate">{s.name}</h3>
                        </div>
                        <span className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full ${s.is_live ? "bg-red-100 text-red-700" : "bg-muted text-muted-foreground"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${s.is_live ? "bg-red-600 animate-pulse" : "bg-muted-foreground"}`} />
                          {s.is_live ? "مباشر الآن" : "غير مباشر"}
                        </span>
                      </div>
                      <div className="mt-4 flex gap-2">
                        <Button disabled={openingLecture !== null} onClick={() => startJitsi(s.id)} className="flex-1 text-xs">
                          {openingLecture === s.id && <Loader2 className="h-4 w-4 animate-spin" />}
                          {s.is_live ? "ادخل المحاضرة" : "ابدأ الآن"}
                        </Button>
                        {s.is_live && (
                          <Button variant="outline" onClick={async () => {
                            if (!confirm("إنهاء المحاضرة في الموقع؟ الدخول التالي سيبدأ غرفة جديدة؛ أغلق الغرفة الحالية من داخل الاجتماع أيضًا.")) return;
                            const { error } = await supabase.from("course_sections").update({ is_live: false } as never).eq("id", s.id);
                            if (error) return toast.error("تعذر إنهاء المحاضرة");
                            toast.success("تم إنهاء المحاضرة");
                            qc.invalidateQueries({ queryKey: ["trainer-sections", userId] });
                          }} className="border-destructive text-destructive text-xs">
                            إنهاء
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </section>
            )}

            {activeTab === "sections" && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-bold text-sm inline-flex items-center gap-2">
                    <Users className="w-4 h-4 text-primary" /> شُعبي
                  </h2>
                  <button
                    onClick={() => { setEditingSection(null); setSectionForm({ ...emptySectionForm }); setSectionOpen(true); }}
                    className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
                  >
                    <Plus className="w-4 h-4" /> شعبة جديدة
                  </button>
                </div>
                {(!sections || sections.length === 0) && (
                  <div className="p-12 text-center bg-card rounded-3xl border border-border">
                    <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">لا توجد شُعب بعد. اضغط «شعبة جديدة» لإنشاء أول شعبة لك.</p>
                  </div>
                )}
                {/* Sections switcher */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(sections ?? []).map((s) => {
                    const isActive = current?.id === s.id;
                    return (
                      <motion.div
                        key={s.id}
                        whileHover={{ y: -2 }}
                        onClick={() => { setActiveSection(s.id); setExpanded(null); }}
                        className={`p-5 rounded-2xl border text-right transition-all cursor-pointer ${
                          isActive ? "border-primary bg-primary/5 shadow-sm" : "border-border bg-card hover:border-primary/50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] text-muted-foreground mb-1">{s.courses?.title}</p>
                            <p className="font-black text-card-foreground">{s.name}</p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title={`تعديل شعبة ${s.name}`}
                            aria-label={`تعديل شعبة ${s.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditingSection(s);
                              setSectionForm({
                                course_id: s.course_id ?? "",
                                name: s.name,
                                capacity: s.capacity ? String(s.capacity) : "",
                                start_date: s.start_date ?? "",
                                end_date: s.end_date ?? "",
                                notes: s.notes ?? "",
                              });
                              setSectionOpen(true);
                            }}
                            className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-primary/10 hover:text-primary"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            title={`حذف شعبة ${s.name}`}
                            aria-label={`حذف شعبة ${s.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSectionToDelete(s);
                            }}
                            className="h-8 w-8 shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <Link
                          to="#"
                          onClick={(e) => { e.preventDefault(); e.stopPropagation(); startJitsi(s.id); }}
                          className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-full bg-red-600 text-white hover:bg-red-500 transition-colors"
                        >
                          <Radio className="w-3.5 h-3.5" /> ابدأ الآن
                        </Link>
                        <div className="flex flex-wrap gap-3 mt-2 text-[11px] text-muted-foreground">
                          {s.start_date && (
                            <span className="inline-flex items-center gap-1">
                              <CalendarDays className="w-3.5 h-3.5" /> {new Date(s.start_date).toLocaleDateString("ar")}
                            </span>
                          )}
                          {s.capacity && <span>السعة: {s.capacity}</span>}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {current && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Students */}
                    <div className="bg-card rounded-3xl border border-border p-5">
                      <div className="relative mb-2">
                        <Search className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="search"
                          value={studentSearch}
                          onChange={(event) => setStudentSearch(event.target.value)}
                          placeholder="ابحث بالاسم العربي أو الإنجليزي أو الجوال"
                          maxLength={100}
                          className="w-full rounded-xl border border-border bg-background py-2 pr-9 pl-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      </div>
                      <div className="flex items-center gap-2 mb-4">
                        <Users className="w-4 h-4 text-primary" />
                        <h2 className="font-bold text-sm">طلاب {current.name}</h2>
                        <span className="text-[11px] text-muted-foreground">({students?.length || 0})</span>
                      </div>

                      {/* Add student */}
                      <div className="flex items-center gap-2 mb-4">
                        <select
                          value={pickStudent}
                          onChange={(e) => setPickStudent(e.target.value)}
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-border bg-background text-xs"
                        >
                          <option value="">اختر طالبًا لإضافته…</option>
                          {filteredCandidates.map((p) => (
                            <option key={p.user_id} value={p.user_id}>
                              {sectionCandidateName(p)}{p.full_name_en ? ` / ${p.full_name_en}` : ""}{p.phone ? ` — ${p.phone}` : ""}
                            </option>
                          ))}
                        </select>
                        <Button
                          onClick={() => pickStudent && addStudentMut.mutate(pickStudent)}
                          disabled={!pickStudent || addStudentMut.isPending}
                          size="sm"
                          className="shrink-0 gap-1 text-xs font-bold"
                        >
                          {addStudentMut.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                          إضافة
                        </Button>
                      </div>

                      {!students || students.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-8">لا يوجد طلاب في هذه الشعبة</p>
                      ) : (
                        <div className="divide-y divide-border">
                          {students.map((st) => (
                            <div key={st.user_id} className="py-2.5 flex items-center gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-card-foreground">{sectionCandidateName(st)}</p>
                                <ProgramEditor
                                  initial={st.enrolled_course_title || ""}
                                  pending={setCourseMut.isPending}
                                  onSave={(title) => setCourseMut.mutate({ studentId: st.user_id, title })}
                                />
                                {st.phone && (
                                  <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1 mt-0.5" dir="ltr">
                                    <Phone className="w-3 h-3" /> {st.phone}
                                  </p>
                                )}
                              </div>
                              <button
                                onClick={() => {
                                  if (window.confirm(`هل تريد إزالة ${sectionCandidateName(st)} من الشعبة؟`)) removeStudentMut.mutate(st.user_id);
                                }}
                                disabled={removeStudentMut.isPending}
                                title="إزالة من الشعبة"
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Sessions */}
                    <div className="lg:col-span-2 space-y-3">
                      <div className="flex items-center justify-between">
                        <h2 className="font-bold text-sm inline-flex items-center gap-2">
                          <CalendarDays className="w-4 h-4 text-primary" /> جدول {current.name}
                        </h2>
                        <button
                          onClick={() => { setEditing(null); setForm({ ...emptySession, sort_order: (sessions?.length || 0) + 1 }); setOpen(true); }}
                          className="inline-flex items-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2 rounded-xl"
                        >
                          <Plus className="w-4 h-4" /> جلسة جديدة
                        </button>
                      </div>

                      {!sessions || sessions.length === 0 ? (
                        <p className="p-10 text-center text-sm text-muted-foreground bg-card rounded-2xl border border-border">
                          لا توجد جلسات بعد
                        </p>
                      ) : (
                        sessions.map((s) => (
                          <div key={s.id} className="bg-card rounded-2xl border border-border overflow-hidden">
                            <div className="p-4 flex items-start gap-3">
                              <div className="w-10 h-10 rounded-xl gradient-primary text-white flex items-center justify-center shrink-0">
                                <CalendarDays className="w-5 h-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-card-foreground">{s.title}</p>
                                <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                                  <span className="inline-flex items-center gap-1">
                                    <CalendarDays className="w-3.5 h-3.5" /> {new Date(s.session_date).toLocaleDateString("ar")}
                                  </span>
                                  {(s.start_time || s.end_time) && (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="w-3.5 h-3.5" />
                                      {s.start_time?.slice(0, 5)}{s.end_time ? ` - ${s.end_time.slice(0, 5)}` : ""}
                                    </span>
                                  )}
                                  {s.location && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3.5 h-3.5" /> {s.location}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => {
                                    setEditing(s);
                                    setForm({
                                      title: s.title, session_date: s.session_date,
                                      start_time: s.start_time || "", end_time: s.end_time || "",
                                      location: s.location || "", sort_order: s.sort_order,
                                    });
                                    setOpen(true);
                                  }}
                                  className="p-1.5 rounded-lg hover:bg-muted text-primary"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => deleteMut.mutate(s.id)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-destructive">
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
                            {expanded === s.id && <Attendance sessionId={s.id} students={students || []} />}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>{editing ? "تعديل جلسة" : "جلسة جديدة"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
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
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="input-base" />
            </Field>
          </div>
          <DialogFooter>
            <button onClick={() => setOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => upsertMut.mutate()}
              disabled={!form.title || !form.session_date || upsertMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >حفظ</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={sectionOpen}
        onOpenChange={(isOpen) => {
          setSectionOpen(isOpen);
          if (!isOpen) {
            setEditingSection(null);
            setSectionForm({ ...emptySectionForm });
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>{editingSection ? `تعديل شعبة ${editingSection.name}` : "شعبة جديدة"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <Field label="الدورة">
              <select
                value={sectionForm.course_id}
                onChange={(e) => setSectionForm({ ...sectionForm, course_id: e.target.value })}
                className="input-base"
              >
                <option value="">اختر الدورة</option>
                {(allCourses ?? []).map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </Field>
            <Field label="اسم الشعبة">
              <input value={sectionForm.name} onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })} className="input-base" placeholder="شعبة أ" />
            </Field>
            <Field label="السعة (اختياري)">
              <input type="number" min="1" value={sectionForm.capacity} onChange={(e) => setSectionForm({ ...sectionForm, capacity: e.target.value })} className="input-base" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="تاريخ البداية">
                <input type="date" value={sectionForm.start_date} onChange={(e) => setSectionForm({ ...sectionForm, start_date: e.target.value })} className="input-base" />
              </Field>
              <Field label="تاريخ النهاية">
                <input type="date" value={sectionForm.end_date} onChange={(e) => setSectionForm({ ...sectionForm, end_date: e.target.value })} className="input-base" />
              </Field>
            </div>
            <Field label="ملاحظات (اختياري)">
              <input value={sectionForm.notes} onChange={(e) => setSectionForm({ ...sectionForm, notes: e.target.value })} className="input-base" />
            </Field>
          </div>
          <DialogFooter>
            <button onClick={() => setSectionOpen(false)} className="px-4 py-2 rounded-lg border border-border text-sm">إلغاء</button>
            <button
              onClick={() => (editingSection ? updateSectionMut.mutate() : createSectionMut.mutate())}
              disabled={!sectionForm.course_id || !sectionForm.name || createSectionMut.isPending || updateSectionMut.isPending}
              className="px-4 py-2 rounded-lg gradient-primary text-white text-sm font-bold disabled:opacity-50"
            >{editingSection ? "حفظ التعديلات" : "إنشاء"}</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!sectionToDelete} onOpenChange={(isOpen) => !isOpen && setSectionToDelete(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right sm:text-right">
            <AlertDialogTitle>حذف الشعبة؟</AlertDialogTitle>
            <AlertDialogDescription>
              سيتم حذف شعبة «{sectionToDelete?.name}» نهائيًا وإزالة الطلاب المضافين إليها. لن يتم الحذف إذا كانت مرتبطة بجلسات أو اختبارات أو واجبات أو محتوى، حفاظًا على بياناتهم.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2 sm:space-x-0">
            <AlertDialogCancel disabled={deleteSectionMut.isPending}>إلغاء</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => sectionToDelete && deleteSectionMut.mutate(sectionToDelete.id)}
              disabled={deleteSectionMut.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteSectionMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              حذف الشعبة
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const Attendance = ({ sessionId, students }: { sessionId: string; students: Student[] }) => {
  const qc = useQueryClient();
  const { data: attendance, isLoading } = useQuery({
    queryKey: ["trainer-attendance", sessionId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("session_attendance").select("user_id, status").eq("session_id", sessionId);
      if (error) throw error;
      return data as { user_id: string; status: string }[];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ userId, status }: { userId: string; status: string }) => {
      const { error } = await supabase
        .from("session_attendance")
        .upsert({ session_id: sessionId, user_id: userId, status }, { onConflict: "session_id,user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trainer-attendance", sessionId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) {
    return <div className="flex justify-center p-6 border-t border-border bg-muted/30"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>;
  }
  if (students.length === 0) {
    return <p className="p-6 text-center text-xs text-muted-foreground border-t border-border bg-muted/30">لا يوجد طلاب في الشعبة</p>;
  }

  const statusMap = new Map((attendance || []).map((a) => [a.user_id, a.status]));

  return (
    <div className="border-t border-border bg-muted/30 divide-y divide-border">
      {students.map((st) => {
        const cur = statusMap.get(st.user_id);
        return (
          <div key={st.user_id} className="flex items-center justify-between gap-3 px-4 py-2.5">
            <span className="text-xs font-medium truncate">{st.full_name || "متدرب"}</span>
            <div className="flex gap-1 shrink-0">
              {STATUS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => setStatus.mutate({ userId: st.user_id, status: s.value })}
                  className={`text-[10px] font-bold px-2 py-1 rounded-md transition-colors ${
                    cur === s.value ? s.cls : "bg-background text-muted-foreground hover:bg-muted"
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

export default TrainerDashboard;
