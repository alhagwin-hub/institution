import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Users, Search, Phone, BookOpen, Trash2, Download, History, ChevronDown, ChevronUp, CalendarDays, IdCard } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface ProfileRow {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  gender: string | null;
  user_type: string | null;
  enrolled_course_title: string | null;
  enrolled_course_id: string | null;
  full_name_ar: string | null;
  full_name_en: string | null;
  national_id: string | null;
  nationality: string | null;
  date_of_birth: string | null;
  education_level: string | null;
  created_at: string;
  updated_at: string;
  roles: string[];
  change_count: number;
}

interface ChangeRow {
  id: string;
  user_id: string;
  changed_by: string | null;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
}

const FIELD_LABELS: Record<string, string> = {
  full_name_ar: "الاسم بالعربية",
  full_name_en: "الاسم بالإنجليزية",
  phone: "رقم الجوال",
  gender: "الجنس",
  national_id: "رقم الهوية",
  nationality: "الجنسية",
  date_of_birth: "تاريخ الميلاد",
  education_level: "المؤهل التعليمي",
  user_type: "حالة الحساب",
};

const displayValue = (field: string, value: string | null) => {
  if (!value) return "غير محدد";
  if (field === "user_type") return value === "student" ? "طالب" : value === "visitor" ? "زائر" : value;
  if (field === "gender") return value === "female" ? "أنثى" : value === "male" ? "ذكر" : value;
  return value;
};

const AdminUsers = () => {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "student" | "visitor">("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [historyProfile, setHistoryProfile] = useState<ProfileRow | null>(null);
  const [allHistoryOpen, setAllHistoryOpen] = useState(false);
  const [changes, setChanges] = useState<ChangeRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const handleDelete = async (userId: string, name: string) => {
    setDeletingId(userId);
    const { error } = await supabase.functions.invoke("delete-user", {
      body: { user_id: userId },
    });
    setDeletingId(null);
    if (error) {
      toast.error("فشل حذف المستخدم");
      return;
    }
    toast.success(`تم حذف ${name}`);
    setProfiles((prev) => prev.filter((p) => p.user_id !== userId));
  };

  const handleSetPassword = async (userId: string, name: string) => {
    const password = window.prompt(`كلمة السر الجديدة لـ ${name} (8 أحرف على الأقل). أرسليها لرقمها المسجّل فقط بعد التحقق من هويتها:`);
    if (!password) return;
    if (password.length < 8) { toast.error("كلمة السر لازم تكون 8 أحرف على الأقل"); return; }
    const { data, error } = await supabase.functions.invoke("admin-set-password", { body: { user_id: userId, password } });
    if (error || data?.error) { toast.error(data?.error || "تعذر تغيير كلمة السر"); return; }
    toast.success(`تم تعيين كلمة سر جديدة لـ ${name} وتأكيد بريدها`);
  };

  const load = async () => {
    setLoading(true);
    const [{ data, error }, rolesResult, countsResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,user_id,full_name,full_name_ar,full_name_en,phone,gender,user_type,enrolled_course_title,enrolled_course_id,national_id,nationality,date_of_birth,education_level,created_at,updated_at")
        .order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id,role"),
      supabase.from("profile_change_history").select("user_id"),
    ]);

    if (!error && data) {
      const roleMap = new Map<string, string[]>();
      for (const role of rolesResult.data || []) {
        roleMap.set(role.user_id, [...(roleMap.get(role.user_id) || []), role.role]);
      }
      const changeCounts = new Map<string, number>();
      for (const row of countsResult.data || []) {
        changeCounts.set(row.user_id, (changeCounts.get(row.user_id) || 0) + 1);
      }
      setProfiles(data.map((profile) => ({
        ...profile,
        roles: roleMap.get(profile.user_id) || [],
        change_count: changeCounts.get(profile.user_id) || 0,
      })) as ProfileRow[]);
    }
    setLoading(false);
  };

  const openHistory = async (profile: ProfileRow) => {
    setHistoryProfile(profile);
    setHistoryLoading(true);
    const { data, error } = await supabase
      .from("profile_change_history")
      .select("id,user_id,changed_by,field_name,old_value,new_value,created_at")
      .eq("user_id", profile.user_id)
      .order("created_at", { ascending: false });
    if (error) toast.error("تعذر تحميل سجل التغييرات");
    setChanges((data || []) as ChangeRow[]);
    setHistoryLoading(false);
  };

  const openAllHistory = async () => {
    setAllHistoryOpen(true);
    setHistoryLoading(true);
    const { data, error } = await supabase
      .from("profile_change_history")
      .select("id,user_id,changed_by,field_name,old_value,new_value,created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) toast.error("تعذر تحميل سجل التغييرات");
    setChanges((data || []) as ChangeRow[]);
    setHistoryLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const students = profiles.filter((p) => p.user_type === "student").length;
    return {
      all: profiles.length,
      student: students,
      visitor: profiles.length - students,
    };
  }, [profiles]);

  const filtered = useMemo(() => {
    return profiles.filter((p) => {
      const isStudent = p.user_type === "student";
      if (filter === "student" && !isStudent) return false;
      if (filter === "visitor" && isStudent) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          p.full_name?.toLowerCase().includes(q) ||
          p.full_name_ar?.toLowerCase().includes(q) ||
          p.full_name_en?.toLowerCase().includes(q) ||
          p.phone?.toLowerCase().includes(q) ||
          (p.enrolled_course_title || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [profiles, filter, search]);

  const exportCsv = () => {
    const header = ["الاسم بالعربية", "الاسم بالإنجليزية", "الجوال", "الجنس", "نوع الحساب", "الدورة المسجلة", "رقم الهوية", "الجنسية", "تاريخ الميلاد", "المؤهل", "حالة التعديل", "آخر تحديث"];
    const rows = filtered.map((p) => [
      p.full_name_ar || p.full_name || "",
      p.full_name_en || "",
      p.phone || "",
      p.gender === "female" ? "أنثى" : p.gender === "male" ? "ذكر" : "",
      p.roles.includes("trainer") ? "مدرب" : p.user_type === "student" ? "طالب" : "زائر",
      p.enrolled_course_title || "",
      p.national_id || "",
      p.nationality || "",
      p.date_of_birth || "",
      p.education_level || "",
      p.change_count > 0 ? "تم التعديل" : "لم يعدل",
      new Date(p.updated_at).toLocaleString("ar-SA"),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `المسجلون-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تصدير الملف");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(["all", "student", "visitor"] as const).map((key) => {
          const labels = { all: "كل المستخدمين", student: "الطلاب", visitor: "الزوار" };
          const isActive = filter === key;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`p-4 rounded-2xl border text-right transition-all ${
                isActive
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border bg-card hover:border-primary/50"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-muted-foreground">{labels[key]}</span>
                <Users className="w-4 h-4 text-primary" />
              </div>
              <span className="text-2xl font-black text-foreground">{counts[key]}</span>
            </button>
          );
        })}
      </div>

      {/* Search + export */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث بالاسم أو الجوال أو الدورة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-10"
          />
        </div>
        <button
          onClick={exportCsv}
          className="inline-flex items-center justify-center gap-2 border border-border rounded-xl px-4 py-2.5 text-xs font-bold hover:bg-muted"
        >
          <Download className="w-4 h-4" /> تصدير Excel
        </button>
        <Button type="button" variant="outline" onClick={openAllHistory}>
          <History className="h-4 w-4" /> سجل التغييرات
        </Button>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">لا يوجد مستخدمون</div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {filtered.map((p) => {
              const isTrainer = p.roles.includes("trainer");
              const isStudent = p.user_type === "student";
              const accountLabel = isTrainer ? "مدرب" : isStudent ? "طالب" : "زائر";
              const isExpanded = expandedId === p.user_id;
              return (
                <div
                  key={p.id}
                  className="p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-foreground">{p.full_name_ar || p.full_name || "—"}</h3>
                      <Badge
                        variant={isStudent || isTrainer ? "default" : "secondary"}
                        className={isStudent || isTrainer ? "bg-primary text-primary-foreground" : ""}
                      >
                        {accountLabel}
                      </Badge>
                      <Badge variant={p.change_count > 0 ? "outline" : "secondary"}>
                        {p.change_count > 0 ? `عُدّل (${p.change_count})` : "لم يُعدّل"}
                      </Badge>
                      {p.gender && (
                        <span className="text-[10px] text-muted-foreground border border-border rounded-full px-2 py-0.5">
                          {p.gender === "male" ? "ذكر" : p.gender === "female" ? "أنثى" : p.gender}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground flex-wrap">
                      <span className="flex items-center gap-1.5" dir="ltr">
                        <Phone className="w-3.5 h-3.5" />
                        {p.phone || "—"}
                      </span>
                      {p.enrolled_course_title && (
                        <span className="flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          {p.enrolled_course_title}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap sm:justify-end">
                    <div className="text-[10px] text-muted-foreground">
                      آخر تحديث: {new Date(p.updated_at).toLocaleString("ar-SA")}
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => setExpandedId(isExpanded ? null : p.user_id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      المعلومات
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => openHistory(p)}>
                      <History className="h-4 w-4" /> السجل
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => handleSetPassword(p.user_id, p.full_name)}>
                      كلمة سر جديدة
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button
                          disabled={deletingId === p.user_id}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-destructive border border-destructive/30 hover:bg-destructive/10 transition-colors disabled:opacity-50"
                        >
                          {deletingId === p.user_id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                          حذف
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent dir="rtl">
                        <AlertDialogHeader>
                          <AlertDialogTitle>تأكيد حذف المستخدم</AlertDialogTitle>
                          <AlertDialogDescription>
                            سيتم حذف <span className="font-bold text-foreground">{p.full_name}</span> نهائياً مع كل بياناته (الاهتمامات والآراء). يستطيع التسجيل من جديد بنفس البريد لاحقاً.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="gap-2">
                          <AlertDialogCancel>إلغاء</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(p.user_id, p.full_name)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            حذف نهائي
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                  </div>
                  {isExpanded && (
                    <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-border bg-muted/20 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                      <div><span className="text-muted-foreground">الاسم بالإنجليزية</span><p className="mt-1 font-semibold" dir="ltr">{p.full_name_en || "—"}</p></div>
                      <div><span className="text-muted-foreground">رقم الهوية</span><p className="mt-1 font-semibold" dir="ltr">{p.national_id || "—"}</p></div>
                      <div><span className="text-muted-foreground">الجنسية</span><p className="mt-1 font-semibold">{p.nationality || "—"}</p></div>
                      <div><span className="text-muted-foreground">تاريخ الميلاد</span><p className="mt-1 font-semibold">{p.date_of_birth || "—"}</p></div>
                      <div><span className="text-muted-foreground">المؤهل التعليمي</span><p className="mt-1 font-semibold">{p.education_level || "—"}</p></div>
                      <div><span className="text-muted-foreground">الجنس</span><p className="mt-1 font-semibold">{p.gender === "female" ? "أنثى" : p.gender === "male" ? "ذكر" : "—"}</p></div>
                      <div><span className="text-muted-foreground">تاريخ التسجيل</span><p className="mt-1 flex items-center gap-1 font-semibold"><CalendarDays className="h-3.5 w-3.5" />{new Date(p.created_at).toLocaleDateString("ar-SA")}</p></div>
                      <div><span className="text-muted-foreground">حالة البيانات</span><p className="mt-1 flex items-center gap-1 font-semibold"><IdCard className="h-3.5 w-3.5" />{p.change_count > 0 ? "سبق تعديلها" : "البيانات الأصلية"}</p></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog open={Boolean(historyProfile)} onOpenChange={(next) => { if (!next) setHistoryProfile(null); }}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto" dir="rtl">
          <DialogHeader>
            <DialogTitle>سجل تغييرات {historyProfile?.full_name_ar || historyProfile?.full_name}</DialogTitle>
          </DialogHeader>
          {historyLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : changes.length === 0 ? (
            <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">لم تُجرَ أي تعديلات على هذا الحساب.</div>
          ) : (
            <div className="space-y-3">
              {changes.map((change) => (
                <div key={change.id} className="rounded-lg border border-border p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-bold text-foreground">تعديل {FIELD_LABELS[change.field_name] || change.field_name}</p>
                    <time className="shrink-0 text-[11px] text-muted-foreground">{new Date(change.created_at).toLocaleString("ar-SA")}</time>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div className="rounded-md bg-muted p-3"><span className="text-[10px] text-muted-foreground">قبل</span><p className="mt-1 text-sm">{displayValue(change.field_name, change.old_value)}</p></div>
                    <div className="rounded-md bg-primary/5 p-3"><span className="text-[10px] text-muted-foreground">بعد</span><p className="mt-1 text-sm font-semibold text-primary">{displayValue(change.field_name, change.new_value)}</p></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={allHistoryOpen} onOpenChange={setAllHistoryOpen}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto" dir="rtl">
          <DialogHeader><DialogTitle>سجل تغييرات الحسابات</DialogTitle></DialogHeader>
          {historyLoading ? (
            <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : changes.length === 0 ? (
            <div className="rounded-lg border border-border p-8 text-center text-sm text-muted-foreground">لا توجد تعديلات مسجلة حتى الآن.</div>
          ) : (
            <div className="space-y-3">
              {changes.map((change) => {
                const owner = profiles.find((profile) => profile.user_id === change.user_id);
                const role = owner?.roles.includes("trainer") ? "المدرب" : owner?.user_type === "student" ? "الطالب" : "الزائر";
                return (
                  <div key={change.id} className="rounded-lg border border-border p-4">
                    <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-start">
                      <p className="font-bold text-foreground">
                        {role} {owner?.full_name_ar || owner?.full_name || "مستخدم"} عدّل {FIELD_LABELS[change.field_name] || change.field_name}
                      </p>
                      <time className="shrink-0 text-[11px] text-muted-foreground">{new Date(change.created_at).toLocaleString("ar-SA")}</time>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      من «{displayValue(change.field_name, change.old_value)}» إلى «{displayValue(change.field_name, change.new_value)}»
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;
