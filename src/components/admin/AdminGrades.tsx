import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Award, Bell, Download, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type Row = {
  id: string;
  title: string;
  kind: string;
  score: number;
  max_score: number;
  graded_at: string;
  user_id: string;
  section_id: string;
};

const KIND_LABEL: Record<string, string> = {
  exam: "اختبار حضوري",
  oral: "اختبار محادثة",
  listening: "اختبار استماع",
  participation: "مشاركة",
  other: "أخرى",
};

const AdminGrades = () => {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-grades"],
    refetchInterval: 20000,
    queryFn: async () => {
      const { data: grades, error } = await supabase
        .from("grade_entries")
        .select("id, title, kind, score, max_score, graded_at, user_id, section_id")
        .order("graded_at", { ascending: false })
        .limit(500);
      if (error) throw error;
      const rows = (grades || []) as Row[];
      const userIds = [...new Set(rows.map((r) => r.user_id))];
      const sectionIds = [...new Set(rows.map((r) => r.section_id))];
      const [{ data: profs }, { data: secs }] = await Promise.all([
        userIds.length ? supabase.from("profiles").select("user_id, full_name").in("user_id", userIds) : Promise.resolve({ data: [] as any[] }),
        sectionIds.length ? supabase.from("course_sections").select("id, name, courses(title)").in("id", sectionIds) : Promise.resolve({ data: [] as any[] }),
      ]);
      const names = new Map((profs || []).map((p: any) => [p.user_id, p.full_name]));
      const sections = new Map((secs || []).map((s: any) => [s.id, `${s.name}${s.courses?.title ? " — " + s.courses.title : ""}`]));
      return rows.map((r) => ({
        ...r,
        student: names.get(r.user_id) || "متدرب",
        section: sections.get(r.section_id) || "—",
      }));
    },
  });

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

  const csvCell = (c: unknown) => `"${String(c ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const exportCsv = () => {
    const lines = [["الطالب", "الشعبة", "البند", "النوع", "الدرجة", "من", "التاريخ"].join(",")];
    (data || []).forEach((r) =>
      lines.push([r.student, r.section, r.title, KIND_LABEL[r.kind] || r.kind, r.score, r.max_score, new Date(r.graded_at).toLocaleDateString("ar")].map(csvCell).join(",")),
    );
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "all-grades.csv";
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

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-sm inline-flex items-center gap-2">
          <Award className="w-4 h-4 text-primary" /> كل الدرجات المرصودة
        </h2>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 border border-border text-xs font-bold px-3 py-2.5 rounded-xl hover:bg-muted">
          <Download className="w-4 h-4" /> تصدير Excel
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : !data || data.length === 0 ? (
        <div className="p-10 text-center bg-card rounded-3xl border border-border">
          <p className="text-sm text-muted-foreground">لا توجد درجات مرصودة بعد.</p>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-muted/50">
              <tr>
                {["الطالب", "الشعبة", "البند", "النوع", "الدرجة", "التاريخ"].map((h) => (
                  <th key={h} className="text-start font-bold p-3 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-semibold whitespace-nowrap">{r.student}</td>
                  <td className="p-3 text-muted-foreground whitespace-nowrap">{r.section}</td>
                  <td className="p-3 whitespace-nowrap">{r.title}</td>
                  <td className="p-3 text-muted-foreground whitespace-nowrap">{KIND_LABEL[r.kind] || r.kind}</td>
                  <td className="p-3 font-bold whitespace-nowrap">{r.score} / {r.max_score}</td>
                  <td className="p-3 text-muted-foreground whitespace-nowrap">{new Date(r.graded_at).toLocaleDateString("ar")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminGrades;
