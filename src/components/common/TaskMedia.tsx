import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Loader2, Paperclip, Upload, X, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { getTaskMediaUrl, mediaKindOf, uploadTaskMedia, type MediaKind } from "@/lib/taskMedia";
import { Button } from "@/components/ui/button";

const ExamReadingFile = lazy(() => import("./ExamReadingFile"));

/** Read-only viewer: resolves a stored path into a playable/visible element */
export const TaskMediaViewer = ({
  path,
  kind,
  className = "",
  stayInExam = false,
}: {
  path?: string | null;
  kind?: string | null;
  className?: string;
  stayInExam?: boolean;
}) => {
  const [url, setUrl] = useState<string | null>(null);
  const [readingOpen, setReadingOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    setReadingOpen(false);
    if (!path) { setUrl(null); return; }
    setUrl(null);
    getTaskMediaUrl(path).then((u) => { if (alive) setUrl(u); }).catch(() => { if (alive) toast.error("تعذّر فتح المرفق المحمي"); });
    return () => { alive = false; };
  }, [path]);

  if (!path) return null;
  if (!url) return <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />;

  const k = (kind || "file") as MediaKind;
  if (k === "image") return <img src={url} alt="مرفق" className={`rounded-xl max-h-64 w-auto ${className}`} />;
  if (k === "audio") return <audio src={url} controls className={`w-full ${className}`} />;
  if (k === "video") return <video src={url} controls className={`rounded-xl w-full max-h-72 ${className}`} />;
  if (stayInExam) return <div className="space-y-2 min-w-0">
    <Button type="button" variant="link" size="sm" onClick={() => setReadingOpen((open) => !open)} aria-expanded={readingOpen}>
      <Paperclip /> {readingOpen ? "إغلاق المرفق" : "فتح المرفق"}
    </Button>
    {readingOpen && <Suspense fallback={<Loader2 className="size-4 animate-spin text-muted-foreground" />}>
      <ExamReadingFile url={url} path={path} />
    </Suspense>}
  </div>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary underline">
      <Paperclip className="w-3.5 h-3.5" /> فتح المرفق
    </a>
  );
};

/** Upload field: pick an image / audio / video / file and return its storage path */
export const TaskMediaUpload = ({
  folder,
  value,
  kind,
  onChange,
  label = "مرفق (صورة أو صوت أو فيديو)",
}: {
  folder: string;
  value: string | null;
  kind: string | null;
  onChange: (path: string | null, kind: MediaKind | null) => void;
  label?: string;
}) => {
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const pick = async (file: File) => {
    setBusy(true);
    try {
      const path = await uploadTaskMedia(file, folder);
      onChange(path, mediaKindOf(file.type));
      toast.success("تم رفع المرفق");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <label className="text-xs font-semibold text-muted-foreground block mb-1.5">{label}</label>
      {value ? (
        <div className="space-y-2 border border-border rounded-xl p-3 bg-muted/20">
          <TaskMediaViewer path={value} kind={kind} />
          <button
            type="button"
            onClick={() => onChange(null, null)}
            className="inline-flex items-center gap-1 text-[11px] font-bold text-destructive"
          >
            <X className="w-3.5 h-3.5" /> إزالة المرفق
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 border border-border rounded-xl px-4 py-2.5 text-xs font-bold hover:bg-muted disabled:opacity-50"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          {busy ? "جارٍ الرفع…" : "اختيار ملف"}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*,audio/*,video/*,.pdf,.doc,.docx"
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }}
      />
    </div>
  );
};

/** Voice recorder for speaking tasks — returns the uploaded storage path */
export const VoiceRecorder = ({
  folder,
  value,
  onChange,
}: {
  folder: string;
  value: string | null;
  onChange: (path: string | null) => void;
}) => {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setBusy(true);
        try {
          const path = await uploadTaskMedia(blob, folder, "recording.webm");
          onChange(path);
          toast.success("تم حفظ التسجيل الصوتي");
        } catch (e) {
          toast.error((e as Error).message);
        } finally {
          setBusy(false);
        }
      };
      rec.start();
      recRef.current = rec;
      setRecording(true);
    } catch {
      toast.error("تعذّر الوصول إلى الميكروفون");
    }
  };

  const stop = () => {
    recRef.current?.stop();
    recRef.current = null;
    setRecording(false);
  };

  return (
    <div className="space-y-2">
      {value && <TaskMediaViewer path={value} kind="audio" />}
      <div className="flex items-center gap-2">
        {recording ? (
          <button type="button" onClick={stop} className="inline-flex items-center gap-2 bg-destructive text-white text-xs font-bold px-4 py-2 rounded-xl">
            <Square className="w-3.5 h-3.5" /> إيقاف التسجيل
          </button>
        ) : (
          <button type="button" disabled={busy} onClick={start} className="inline-flex items-center gap-2 border border-border text-xs font-bold px-4 py-2 rounded-xl hover:bg-muted disabled:opacity-50">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
            {busy ? "جارٍ الحفظ…" : value ? "إعادة التسجيل" : "تسجيل صوتي"}
          </button>
        )}
        {value && !recording && (
          <button type="button" onClick={() => onChange(null)} className="text-[11px] font-bold text-destructive">حذف التسجيل</button>
        )}
      </div>
    </div>
  );
};
