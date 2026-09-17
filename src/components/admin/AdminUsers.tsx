import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Users, Search, Phone, BookOpen, Trash2, Download } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  created_at: string;
}

const AdminUsers = () => {
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "student" | "visitor">("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id,user_id,full_name,phone,gender,user_type,enrolled_course_title,enrolled_course_id,created_at")
      .order("created_at", { ascending: false });

    if (!error && data) setProfiles(data as ProfileRow[]);
    setLoading(false);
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
          p.phone?.toLowerCase().includes(q) ||
          (p.enrolled_course_title || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [profiles, filter, search]);

  const exportCsv = () => {
    const header = ["الاسم", "الجوال", "النوع", "الحالة", "الدورة المسجلة", "تاريخ التسجيل"];
    const rows = filtered.map((p) => [
      p.full_name || "",
      p.phone || "",
      p.gender === "female" ? "أنثى" : p.gender === "male" ? "ذكر" : "",
      p.user_type === "student" ? "طالب" : "زائر",
      p.enrolled_course_title || "",
      new Date(p.created_at).toLocaleDateString("ar"),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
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
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">لا يوجد مستخدمون</div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {filtered.map((p) => {
              const isStudent = p.user_type === "student";
              return (
                <div
                  key={p.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-foreground">{p.full_name || "—"}</h3>
                      <Badge
                        variant={isStudent ? "default" : "secondary"}
                        className={isStudent ? "bg-primary text-primary-foreground" : ""}
                      >
                        {isStudent ? "طالب" : "زائر"}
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
                  <div className="flex items-center gap-3 sm:flex-col sm:items-end">
                    <div className="text-[10px] text-muted-foreground">
                      {new Date(p.created_at).toLocaleDateString("ar-SA")}
                    </div>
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
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
