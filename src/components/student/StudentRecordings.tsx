import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Video, Paperclip, Play, Infinity as InfinityIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Rec = {
  id: string;
  title: string;
  created_at: string;
  duration_seconds: number;
  storage_path: string;
  attachments: any[];
};

const formatDuration = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

const StudentRecordings = ({ userId }: { userId: string }) => {
  const [playing, setPlaying] = useState<{ url: string; title: string } | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const { data: recordings = [] } = useQuery({
    queryKey: ["student-recordings", userId],
    enabled: !!userId,
    refetchInterval: 30000,
    queryFn: async (): Promise<Rec[]> => {
      const { data, error } = await supabase
        .from("lecture_recordings")
        .select("id, title, created_at, duration_seconds, storage_path")
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: atts } = await supabase
        .from("recording_attachments")
        .select("*")
        .in("recording_id", rows.map((r) => r.id));
      return rows.map((r) => ({
        ...r,
        attachments: (atts ?? []).filter((a: any) => a.recording_id === r.id),
      }));
    },
  });

  if (!recordings.length) return null;

  const open = async (rec: Rec) => {
    setLoadingId(rec.id);
    const { data, error } = await supabase.storage
      .from("lecture-recordings")
      .createSignedUrl(rec.storage_path, 60 * 10);
    setLoadingId(null);
    if (error || !data) {
      toast.error("تعذّر فتح المحاضرة");
      return;
    }
    setPlaying({ url: data.signedUrl, title: rec.title, rec } as any);
  };

  return (
    <div className="mb-8">
      <div className="card-modern p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-bold text-sm inline-flex items-center gap-2">
            <Video className="w-4 h-4 text-primary" /> المحاضرات المسجلة
          </h3>
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
            <InfinityIcon className="w-3 h-3" /> متاحة لك بشكل دائم
          </span>
        </div>

        {playing && (
          <div className="space-y-2">
            <p className="text-xs font-bold">{playing.title}</p>
            <video src={playing.url} controls autoPlay onError={async (e) => {
              // Short-lived link expired mid-playback: re-check access and resume
              const v = e.currentTarget; const t = v.currentTime; const rec = (playing as any).rec;
              if (!rec) return;
              const { data } = await supabase.storage.from("lecture-recordings").createSignedUrl(rec.storage_path, 60 * 10);
              if (!data) { toast.error("انتهت صلاحية الوصول للتسجيل"); return; }
              v.src = data.signedUrl; v.currentTime = t; v.play().catch(() => {});
            }} className="w-full rounded-xl bg-black" />
          </div>
        )}

        <div className="divide-y divide-border">
          {recordings.map((r) => (
            <div key={r.id} className="py-3 space-y-2">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <p className="text-sm font-bold">{r.title}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("ar")} • {formatDuration(r.duration_seconds)}
                  </p>
                </div>
                <button
                  onClick={() => open(r)}
                  disabled={loadingId === r.id}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg gradient-primary text-primary-foreground disabled:opacity-60"
                >
                  {loadingId === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  مشاهدة
                </button>
              </div>

              {r.attachments.length > 0 && (
                <div className="rounded-xl bg-muted/50 p-3 space-y-1.5">
                  <p className="text-[11px] font-bold inline-flex items-center gap-1.5">
                    <Paperclip className="w-3 h-3" /> مرفقات المحاضرة
                  </p>
                  {r.attachments.map((a: any) => (
                    <div key={a.id} className="text-xs">
                      <span className="font-semibold">{a.title}</span>
                      {a.note && <span className="text-muted-foreground"> — {a.note}</span>}
                      {a.file_url && (
                        <a href={a.file_url} target="_blank" rel="noreferrer" className="text-primary underline font-bold mr-2">
                          تحميل
                        </a>
                      )}
                      {a.link_url && (
                        <a href={a.link_url} target="_blank" rel="noreferrer" className="text-primary underline font-bold mr-2">
                          فتح الرابط
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default StudentRecordings;
