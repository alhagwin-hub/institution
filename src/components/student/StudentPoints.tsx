import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type PointRow = { id: string; points: number; reason: string | null; created_at: string };

const StudentPoints = ({ userId }: { userId: string }) => {
  const { data } = useQuery({
    queryKey: ["student-points", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("student_points").select("id, points, reason, created_at")
        .eq("user_id", userId).order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as PointRow[];
    },
  });

  if (!data || data.length === 0) return null;
  const total = data.reduce((s, r) => s + (Number(r.points) || 0), 0);

  return (
    <section className="mb-8">
      <h2 className="text-lg font-bold text-foreground mb-3 inline-flex items-center gap-2">
        <Star className="w-5 h-5 text-primary" /> نقاطي التحفيزية
        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">المجموع {total}</span>
      </h2>
      <div className="card-modern divide-y divide-border">
        {data.slice(0, 10).map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-bold truncate">{r.reason || "نقاط تحفيزية"}</p>
              <p className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString("ar")}</p>
            </div>
            <span className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-700">+{r.points}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default StudentPoints;
