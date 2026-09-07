import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Loader2, Play, Trash2, Video, RefreshCw } from "lucide-react";
import { toast } from "sonner";

type Recording = {
  id: string;
  title: string;
  room_name: string;
  storage_path: string;
  duration_seconds: number;
  created_at: string;
  trainer_id: string;
  section_id: string | null;
  trainerName: string;
  sectionName: string | null;
};

const formatDuration = (s: number) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

const AdminRecordings = () => {
  const queryClient = useQueryClient();
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const { data: recordings = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-lecture-recordings"],
    queryFn: async (): Promise<Recording[]> => {
      const { data, error } = await supabase
        .from("lecture_recordings")
        .select("id, title, room_name, storage_path, duration_seconds, created_at, trainer_id, section_id")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data ?? [];

      const trainerIds = [...new Set(rows.map((r) => r.trainer_id))];
      const sectionIds = [...new Set(rows.map((r) => r.section_id).filter(Boolean))] as string[];

      const [{ data: profiles }, { data: sections }] = await Promise.all([
        trainerIds.length
          ? supabase.from("profiles").select("user_id, full_name").in("user_id", trainerIds)
          : Promise.resolve({ data: [] as { user_id: string; full_name: string }[] }),
        sectionIds.length
          ? supabase.from("course_sections").select("id, name").in("id", sectionIds)
          : Promise.resolve({ data: [] as { id: string; name: string }[] }),
      ]);

      const trainerMap = new Map((profiles ?? []).map((p) => [p.user_id, p.full_name]));
      const sectionMap = new Map((sections ?? []).map((s) => [s.id, s.name]));

      return rows.map((r) => ({
        ...r,
        trainerName: trainerMap.get(r.trainer_id) ?? "مدرب",
        sectionName: r.section_id ? sectionMap.get(r.section_id) ?? null : null,
      }));
    },
    refetchInterval: 15000,
  });

  const deleteMut = useMutation({
    mutationFn: async (rec: Recording) => {
      const { error: storageErr } = await supabase.storage
        .from("lecture-recordings")
        .remove([rec.storage_path]);
      if (storageErr) throw storageErr;
      const { error } = await supabase.from("lecture_recordings").delete().eq("id", rec.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تم حذف التسجيل");
      queryClient.invalidateQueries({ queryKey: ["admin-lecture-recordings"] });
    },
    onError: () => toast.error("تعذر حذف التسجيل"),
  });

  const playRecording = async (rec: Recording) => {
    setLoadingId(rec.id);
    try {
      const { data, error } = await supabase.storage
        .from("lecture-recordings")
        .createSignedUrl(rec.storage_path, 60 * 60);
      if (error || !data?.signedUrl) throw error;
      setPlayingUrl(data.signedUrl);
    } catch {
      toast.error("تعذر تشغيل التسجيل");
    } finally {
      setLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-foreground">تسجيلات المحاضرات</h2>
          <p className="text-xs text-muted-foreground">كل التسجيلات تظهر هنا تلقائيًا فور حفظها من قبل المدرب</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching} className="gap-2">
          {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          تحديث
        </Button>
      </div>

      {playingUrl && (
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-card-foreground">مشاهدة التسجيل</span>
            <Button variant="ghost" size="sm" onClick={() => setPlayingUrl(null)}>إغلاق</Button>
          </div>
          <video src={playingUrl} controls autoPlay className="w-full rounded-xl bg-black max-h-[480px]" />
        </div>
      )}

      {recordings.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 rounded-2xl border border-dashed border-border text-muted-foreground">
          <Video className="w-10 h-10" />
          <p className="text-sm">لا توجد تسجيلات بعد — أي تسجيل جديد من المدرب سيظهر هنا تلقائيًا</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-right font-semibold">العنوان</th>
                  <th className="px-4 py-3 text-right font-semibold">المدرب</th>
                  <th className="px-4 py-3 text-right font-semibold">الشعبة</th>
                  <th className="px-4 py-3 text-right font-semibold">المدة</th>
                  <th className="px-4 py-3 text-right font-semibold">التاريخ</th>
                  <th className="px-4 py-3 text-right font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {recordings.map((rec) => (
                  <tr key={rec.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium text-foreground">{rec.title}</td>
                    <td className="px-4 py-3 text-muted-foreground">{rec.trainerName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{rec.sectionName ?? "بث شخصي"}</td>
                    <td className="px-4 py-3 text-muted-foreground" dir="ltr">{formatDuration(rec.duration_seconds)}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(rec.created_at).toLocaleDateString("ar-SA", { dateStyle: "medium" })}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          disabled={loadingId === rec.id}
                          onClick={() => playRecording(rec)}
                        >
                          {loadingId === rec.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                          تشغيل
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive hover:text-destructive"
                          disabled={deleteMut.isPending}
                          onClick={() => {
                            if (confirm("حذف هذا التسجيل نهائيًا؟")) deleteMut.mutate(rec);
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRecordings;
