import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Play, Trash2, Video, RefreshCw, User, Clock, Calendar } from "lucide-react";
import { toast } from "sonner";

type Recording = {
  id: string;
  title: string;
  room_name: string;
  storage_path: string | null;
  video_url: string | null;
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
  const [playingTitle, setPlayingTitle] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const { data: recordings = [], isLoading, refetch, isFetching } = useQuery({
    queryKey: ["admin-lecture-recordings"],
    queryFn: async (): Promise<Recording[]> => {
      const { data, error } = await supabase
        .from("lecture_recordings")
        .select("id, title, room_name, storage_path, video_url, duration_seconds, created_at, trainer_id, section_id")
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
      if (rec.storage_path) {
        const { error: storageErr } = await supabase.storage
          .from("lecture-recordings")
          .remove([rec.storage_path]);
        if (storageErr) throw storageErr;
      }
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
    if (rec.video_url) {
      window.open(rec.video_url, "_blank", "noopener,noreferrer");
      return;
    }
    if (!rec.storage_path) return;
    setLoadingId(rec.id);
    try {
      const { data, error } = await supabase.storage
        .from("lecture-recordings")
        .createSignedUrl(rec.storage_path, 60 * 60);
      if (error || !data?.signedUrl) throw error;
      setPlayingTitle(rec.title);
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
    <div className="space-y-6">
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
            <span className="text-sm font-semibold text-card-foreground">{playingTitle ?? "مشاهدة التسجيل"}</span>
            <Button variant="ghost" size="sm" onClick={() => { setPlayingUrl(null); setPlayingTitle(null); }}>إغلاق</Button>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {recordings.map((rec) => (
            <Card key={rec.id} className="overflow-hidden flex flex-col">
              <CardHeader className="p-0">
                <button
                  type="button"
                  onClick={() => playRecording(rec)}
                  disabled={loadingId === rec.id}
                  className="relative w-full aspect-video bg-black flex items-center justify-center group cursor-pointer disabled:cursor-default"
                >
                  {loadingId === rec.id ? (
                    <Loader2 className="w-8 h-8 animate-spin text-white/80" />
                  ) : (
                    <>
                      <Video className="w-10 h-10 text-white/60 group-hover:text-white/90 transition-colors" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <div className="bg-primary/90 text-primary-foreground rounded-full p-2.5">
                          <Play className="w-5 h-5 fill-current" />
                        </div>
                      </div>
                    </>
                  )}
                </button>
              </CardHeader>
              <CardContent className="p-4 space-y-2 flex-1">
                <CardTitle className="text-base leading-snug line-clamp-2" title={rec.title}>
                  {rec.title}
                </CardTitle>
                <div className="space-y-1.5">
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <User className="w-3.5 h-3.5" />
                    <span className="text-muted-foreground">المدرب:</span>
                    <span className="font-medium text-foreground">{rec.trainerName}</span>
                  </CardDescription>
                  <div className="flex items-center gap-2 flex-wrap">
                    {rec.sectionName ? (
                      <Badge variant="secondary" className="text-xs font-normal">
                        {rec.sectionName}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs font-normal">
                        بث شخصي
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-4 pt-0 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1" dir="ltr">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDuration(rec.duration_seconds)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(rec.created_at).toLocaleDateString("ar-SA", { dateStyle: "short" })}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    disabled={deleteMut.isPending}
                    onClick={() => {
                      if (confirm("حذف هذا التسجيل نهائيًا؟")) deleteMut.mutate(rec);
                    }}
                    title="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminRecordings;
