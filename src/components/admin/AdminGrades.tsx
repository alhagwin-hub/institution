import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, Download, Loader2, Check, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllArchiveRows, gradeKindLabel } from "@/lib/gradeHistory";

const SHOW_LIMIT = 400;

const AdminGrades = () => {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState("");
  const [showReplaced, setShowReplaced] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-grade-archive"],
    refetchInterval: 30000,
    queryFn: () =>
      fetchAllArchiveRows((from, to) =>
        supabase
          .from("grade_archive")
          .select("id, user_id, student_name, source, kind, title, score, max_score, section_id, section_name, course_title, status, graded_at")
          .order("graded_at", { ascending: false })
          .range(from, to),
      ),
  });

  const courses = useMemo(
    () => [...new Set((data || []).map((r) => r.course_title || "").filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")),
    [data],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data || []).filter((r) => {
      if (r.status === "replaced" && !showReplaced) return false;
      if (course && r.course_title !== course) return false;
      if (q && !`${r.student_name || ""} ${r.title} ${r.section_name || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [data, search, course, showReplaced]);

  const { data: notifications } = useQuery({
    queryKey: ["admin-grade-notifications"],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("admin_notifications")
        .select("*").eq("is_read", false).order("created_at", { ascending: false }).limit(20);
      if (error) throw error;
      return data as { id: string; title: string; body: string | null; created_at: string }[];
    },
  });

  const readMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("admin_notifications").update({ is_read: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-grade-notifications"] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const statusLabel = (s: string) => (s === "replaced" ? "محاولة سابقة" : s === "removed" ? "محذوفة" : "");

  const csvCell = (c: unknown) => `"${String(c ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const exportCsv = () => {
    const lines = [["الطالب", "المقرر", "الشعبة", "البند", "النوع", "الدرجة", "من", "التاريخ", "الحالة"].join(",")];
    filtered.forEach((r) =>
      lines.push([
        r.student_name || "متدرب", r.course_title || "", r.section_name || "", r.title, gradeKindLabel(r),
        Number(r.score), Number(r.max_score), new Date(r.graded_at).toLocaleDateString("ar"), statusLabel(r.status),
      ].map(csvCell).join(",")),
    );
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "grade-record.csv";
    a.click();
  };

  return (
    <div className="space-y-6">
      {notifications && notifications.length > 0 && (
        <div className="bg-card rounded-2xl border border-border p-5">
          <h3 className="font-bold text-sm inline-flex items-center gap-2 mb-3">
            <Bell className="w-4 h-4 text-primary" /> إشعارات رصد الدرجات ({notifications.length})
          </h3>
          <div className="divide-y divide-border">
            {notifications.map((n) => (
              <div key={n.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold">{n.title}</p>
                  <p className="text-[11px] text-muted-foreground truncate">{n.body}</p>
                </div>
                <button onClick={() => readMut.mutate(n.id)} className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold border border-border px-2.5 py-1.5 rounded-lg hover:bg-muted">
                  <Check className="w-3.5 h-3.5" /> تم
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-sm inline-flex items-center gap-2">
            <Award className="w-4 h-4 text-primary" /> السجل الدائم للدرجات
          </h2>
          <p className="text-[11px] text-muted-foreground mt-1">
            كل درجة نهائية تُحفظ هنا ولا تختفي، حتى لو حُذف الاختبار أو انتقلت الطالبة لشعبة أخرى أو بدأ ربع جديد.
          </p>
        </div>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 border border-border text-xs font-bold px-3 py-2.5 rounded-xl hover:bg-muted">
          <Download className="w-4 h-4" /> تصدير Excel
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث باسم الطالبة أو الاختبار أو الشعبة"
            className="input-base text-xs ps-9" />
        </div>
        <select value={course} onChange={(e) => setCourse(e.target.value)} className="input-base text-xs w-auto">
          <option value="">كل المقررات</option>
          {courses.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <input type="checkbox" checked={showReplaced} onChange={(e) => setShowReplaced(e.target.checked)} />
          إظهار المحاولات السابقة والمحذوفة
        </label>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <p className="text-sm text-muted-foreground">لا توجد درجات مطابقة.</p>
        </div>
      ) : (
        <>
          <p className="text-[11px] text-muted-foreground">
            {filtered.length} درجة{filtered.length > SHOW_LIMIT ? ` — يظهر أحدث ${SHOW_LIMIT}، والتصدير يشمل الكل` : ""}
          </p>
          <div className="bg-card rounded-2xl border border-border overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50">
                <tr>
                  {["الطالب", "المقرر / الشعبة", "البند", "النوع", "الدرجة", "التاريخ"].map((h) => (
                    <th key={h} className="text-start font-bold p-3 whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.slice(0, SHOW_LIMIT).map((r) => (
                  <tr key={r.id} className={r.status !== "active" ? "opacity-60" : ""}>
                    <td className="p-3 font-semibold whitespace-nowrap">{r.student_name || "متدرب"}</td>
                    <td className="p-3 text-muted-foreground">
                      <span className="block whitespace-nowrap">{r.course_title || "—"}</span>
                      {r.section_name && <span className="block text-[10px] whitespace-nowrap">{r.section_name}</span>}
                    </td>
                    <td className="p-3 whitespace-nowrap">
                      {r.title}
                      {statusLabel(r.status) && <span className="ms-2 text-[10px] text-muted-foreground">({statusLabel(r.status)})</span>}
                    </td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{gradeKindLabel(r)}</td>
                    <td className="p-3 font-bold whitespace-nowrap">{Number(r.score)} / {Number(r.max_score)}</td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{new Date(r.graded_at).toLocaleDateString("ar")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminGrades;
