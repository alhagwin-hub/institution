import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { UserCheck } from "lucide-react";

type Row = { id: string; room_name: string; section_id: string | null; user_id: string; full_name: string | null; role: string; joined_at: string };

const fmtDay = (d: string) => new Date(d).toLocaleDateString("ar-SA", { timeZone: "Asia/Riyadh", weekday: "long", year: "numeric", month: "long", day: "numeric" });
const fmtTime = (d: string) => new Date(d).toLocaleTimeString("ar-SA", { timeZone: "Asia/Riyadh", hour: "2-digit", minute: "2-digit" });

const TrainerLiveAttendance = ({ userId }: { userId: string }) => {
  const [open, setOpen] = useState<string | null>(null);
  const { data: rows = [] } = useQuery({
    queryKey: ["live-attendance", userId],
    enabled: !!userId,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("live_attendance")
        .select("id, room_name, section_id, user_id, full_name, role, joined_at")
        .eq("host_trainer_id", userId).neq("user_id", userId)
        .order("joined_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });
  const { data: sections = [] } = useQuery({
    queryKey: ["att-sections", userId],
    enabled: !!userId,
    queryFn: async () => (await supabase.from("course_sections").select("id, name").eq("trainer_id", userId)).data ?? [],
  });

  const groups = useMemo(() => {
    const m = new Map<string, { key: string; day: string; label: string; people: Map<string, Row> }>();
    for (const r of rows) {
      const day = new Date(r.joined_at).toLocaleDateString("en-CA", { timeZone: "Asia/Riyadh" });
      const key = `${day}|${r.room_name}`;
      const label = r.section_id ? (sections.find((s: any) => s.id === r.section_id)?.name ?? "شعبة") : "غرفتي الشخصية";
      if (!m.has(key)) m.set(key, { key, day: r.joined_at, label, people: new Map() });
      const g = m.get(key)!;
      const prev = g.people.get(r.user_id);
      if (!prev || prev.joined_at > r.joined_at) g.people.set(r.user_id, r); // keep first join
    }
    return [...m.values()];
  }, [rows, sections]);

  return (
    <div className="card-modern p-5 space-y-3">
      <h3 className="font-bold text-sm inline-flex items-center gap-2">
        <UserCheck className="w-4 h-4 text-primary" /> حضور المحاضرات المباشرة
      </h3>
      <p className="text-[11px] text-muted-foreground">يُسجَّل الحضور تلقائيًا بمجرد دخول المتدرب/ة للبث.</p>
      {!groups.length && <p className="text-xs text-muted-foreground">لا يوجد حضور مسجّل بعد.</p>}
      <div className="divide-y divide-border">
        {groups.map((g) => (
          <div key={g.key} className="py-2">
            <button onClick={() => setOpen(open === g.key ? null : g.key)} className="w-full flex items-center justify-between gap-2 text-right">
              <span className="text-sm font-bold">{g.label} <span className="text-xs font-normal text-muted-foreground">— {fmtDay(g.day)}</span></span>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-muted">{g.people.size} حاضر</span>
            </button>
            {open === g.key && (
              <ul className="mt-2 space-y-1">
                {[...g.people.values()].sort((a, b) => a.joined_at.localeCompare(b.joined_at)).map((p) => (
                  <li key={p.id} className="flex items-center justify-between text-xs bg-muted/50 rounded-lg px-3 py-2">
                    <span className="font-semibold">{p.full_name || "بدون اسم"}</span>
                    <span className="text-muted-foreground">دخل {fmtTime(p.joined_at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrainerLiveAttendance;
