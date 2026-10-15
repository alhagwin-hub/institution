import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Users, Clock, Film, Loader2, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Section = { id: string; name: string };
type Presence = { user_id: string; full_name: string | null; role: string; joined_at: string; last_seen_at: string; total_seconds: number };
type Meeting = { id: string; section_id: string; topic: string | null; started_at: string; ended_at: string | null; zoom_presence: Presence[] };

const mins = (s: number) => {
  const m = Math.round(s / 60);
  return m < 60 ? `${m} دقيقة` : `${Math.floor(m / 60)} س ${m % 60} د`;
};
const fmt = (d: string) => new Date(d).toLocaleString("ar", { dateStyle: "medium", timeStyle: "short" });

const TrainerZoomReport = ({ sections }: { sections: Section[] }) => {
  const ids = sections.map((s) => s.id);
  const [open, setOpen] = useState<string | null>(null);
  const [recs, setRecs] = useState<Record<string, any[]>>({});
  const [loadingRec, setLoadingRec] = useState<string | null>(null);

  const { data: meetings, isLoading } = useQuery({
    queryKey: ["zoom-report", ids.join(",")],
    enabled: ids.length > 0,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("zoom_meetings")
        .select("id, section_id, topic, started_at, ended_at, zoom_presence(user_id, full_name, role, joined_at, last_seen_at, total_seconds)")
        .in("section_id", ids).order("started_at", { ascending: false }).limit(50);
      if (error) throw error;
      return data as Meeting[];
    },
  });

  const loadRecordings = async (sectionId: string) => {
    setLoadingRec(sectionId);
    const { data, error } = await supabase.functions.invoke("zoom-live", { body: { section_id: sectionId, action: "recordings" } });
    setLoadingRec(null);
    if (error || data?.error) return toast.error(data?.error || "تعذر جلب التسجيلات");
    const map: Record<string, any> = {};
    for (const m of data.meetings || []) map[m.id] = m;
    setRecs((r) => ({ ...r, ...map }));
  };

  const name = (id: string) => sections.find((s) => s.id === id)?.name || "";

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-sm inline-flex items-center gap-2">
        <Users className="w-4 h-4 text-primary" /> سجل المحاضرات: الحضور والتسجيلات
      </h2>
      {isLoading ? (
        <p className="text-xs text-muted-foreground">جارٍ التحميل...</p>
      ) : !meetings?.length ? (
        <p className="p-6 text-center text-xs text-muted-foreground bg-card rounded-2xl border border-border">لا توجد محاضرات بعد. اضغط «ابدأ الآن» على أي شعبة.</p>
      ) : (
        meetings.map((m) => {
          const students = (m.zoom_presence || []).filter((p) => p.role !== "trainer").sort((a, b) => b.total_seconds - a.total_seconds);
          const trainer = (m.zoom_presence || []).find((p) => p.role === "trainer");
          const live = !m.ended_at;
          const rec = recs[m.id];
          return (
            <div key={m.id} className="bg-card rounded-2xl border border-border overflow-hidden">
              <button onClick={() => setOpen(open === m.id ? null : m.id)} className="w-full p-4 flex items-center justify-between gap-3 text-right">
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{name(m.section_id)}</p>
                  <p className="text-[11px] text-muted-foreground">{fmt(m.started_at)}{live ? " — جارية الآن" : ""}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold bg-primary/10 text-primary px-2.5 py-1 rounded-full">
                    <Users className="w-3.5 h-3.5" /> {students.length} حاضر
                  </span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${open === m.id ? "rotate-180" : ""}`} />
                </div>
              </button>
              {open === m.id && (
                <div className="border-t border-border p-4 space-y-3">
                  {trainer && (
                    <p className="text-xs inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> مدة حضور المدرب: <b>{mins(trainer.total_seconds)}</b></p>
                  )}
                  {students.length === 0 ? (
                    <p className="text-xs text-muted-foreground">لم يحضر أي طالب.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead><tr className="text-muted-foreground text-right">
                          <th className="py-1.5">الطالب</th><th>دخل</th><th>آخر تواجد</th><th>مدة الحضور</th>
                        </tr></thead>
                        <tbody>
                          {students.map((p) => (
                            <tr key={p.user_id} className="border-t border-border">
                              <td className="py-1.5 font-bold">{p.full_name || "طالب"}</td>
                              <td>{new Date(p.joined_at).toLocaleTimeString("ar", { timeStyle: "short" })}</td>
                              <td>{new Date(p.last_seen_at).toLocaleTimeString("ar", { timeStyle: "short" })}</td>
                              <td className="font-bold">{mins(p.total_seconds)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <div className="pt-2 border-t border-border space-y-2">
                    {!rec ? (
                      <button disabled={loadingRec === m.section_id} onClick={() => loadRecordings(m.section_id)}
                        className="inline-flex items-center gap-1 border border-border text-xs font-bold px-3 py-2 rounded-xl">
                        {loadingRec === m.section_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Film className="w-3.5 h-3.5" />} عرض تسجيل المحاضرة
                      </button>
                    ) : rec.files?.length ? (
                      <div className="flex flex-wrap gap-2">
                        {rec.files.map((f: any, i: number) => (
                          <a key={i} href={f.play_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 gradient-primary text-primary-foreground text-xs font-bold px-3 py-2 rounded-xl">
                            <Film className="w-3.5 h-3.5" /> مشاهدة التسجيل {rec.files.length > 1 ? i + 1 : ""}
                          </a>
                        ))}
                        {rec.password && <span className="text-[11px] text-muted-foreground self-center">رمز التسجيل: {rec.password}</span>}
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {rec.status === "none" || rec.status === "ok" ? "التسجيل غير جاهز بعد — يجهز عادة بعد انتهاء المحاضرة بدقائق." : `تعذر جلب التسجيل: ${rec.status}`}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}
    </section>
  );
};

export default TrainerZoomReport;
