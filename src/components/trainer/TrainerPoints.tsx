import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Star, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

type SectionLite = { id: string; name: string; course_id: string; courses?: { title: string } | null };

type PointRow = { id: string; user_id: string; points: number; reason: string | null; created_at: string; section_id: string };

const TrainerPoints = ({ userId, sections }: { userId: string; sections: SectionLite[] }) => {
  const qc = useQueryClient();
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [studentId, setStudentId] = useState("");
  const [points, setPoints] = useState("1");
  const [reason, setReason] = useState("");

  const { data: students } = useQuery({
    queryKey: ["points-section-students", sectionId],
    enabled: !!sectionId,
    refetchInterval: 15000,
    queryFn: async () => {
      const { data, error } = await supabase.from("section_students").select("user_id").eq("section_id", sectionId);
      if (error) throw error;
      const ids = (data || []).map((r) => r.user_id as string);
      if (!ids.length) return [] as { user_id: string; full_name: string }[];
      const { data: profs } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      return (profs || []) as { user_id: string; full_name: string }[];
    },
  });

  const { data: rows, isLoading } = useQuery({
    queryKey: ["trainer-points", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("student_points").select("id, user_id, points, reason, created_at, section_id")
        .eq("trainer_id", userId).order("created_at", { ascending: false }).limit(60);
      if (error) throw error;
      return (data || []) as PointRow[];
    },
  });

  const addMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("student_points").insert({
        section_id: sectionId,
        user_id: studentId,
        trainer_id: userId,
        points: Number(points) || 1,
        reason: reason.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["trainer-points", userId] });
      toast.success("تمت إضافة النقاط التحفيزية");
      setPoints("1"); setReason("");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("student_points").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trainer-points", userId] }),
    onError: (e: Error) => toast.error(e.message),
  });

  const nameOf = (uid: string) => students?.find((s) => s.user_id === uid)?.full_name || "متدرب";

  return (
    <section className="space-y-4">
      <h2 className="font-bold text-sm inline-flex items-center gap-2">
        <Star className="w-4 h-4 text-primary" /> النقاط التحفيزية
      </h2>

      <div className="bg-card rounded-2xl border border-border p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">الشعبة</label>
          <select value={sectionId} onChange={(e) => { setSectionId(e.target.value); setStudentId(""); }} className="input-base">
            <option value="">اختر الشعبة</option>
            {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">المتدربة</label>
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className="input-base">
            <option value="">اختر المتدربة</option>
            {(students || []).map((s) => <option key={s.user_id} value={s.user_id}>{s.full_name || "متدرب"}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">النقاط</label>
          <input type="number" min={1} value={points} onChange={(e) => setPoints(e.target.value)} className="input-base" />
        </div>
        <div>
          <label className="text-xs font-semibold text-muted-foreground block mb-1.5">السبب</label>
          <input value={reason} onChange={(e) => setReason(e.target.value)} className="input-base" placeholder="تفاعل ممتاز في الحصة" />
        </div>
        <button
          onClick={() => addMut.mutate()}
          disabled={!sectionId || !studentId || addMut.isPending}
          className="inline-flex items-center justify-center gap-2 gradient-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl disabled:opacity-50"
        >
          <Plus className="w-4 h-4" /> إضافة
        </button>
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
      ) : !rows || rows.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-6">لا توجد نقاط مسجلة بعد</p>
      ) : (
        <div className="bg-card rounded-2xl border border-border divide-y divide-border">
          {rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">{nameOf(r.user_id)}</p>
                <p className="text-[10px] text-muted-foreground truncate">
                  {r.reason || "—"} • {new Date(r.created_at).toLocaleDateString("ar")}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">+{r.points}</span>
                <button onClick={() => delMut.mutate(r.id)} className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

export default TrainerPoints;
