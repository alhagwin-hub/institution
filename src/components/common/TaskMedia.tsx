import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Loader2, Paperclip, Upload, X, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { getTaskMediaUrl, mediaKindOf, uploadTaskMedia, TASK_MEDIA_BUCKET, type MediaKind } from "@/lib/taskMedia";
import { fetchPrivateMediaBlob } from "@/lib/privateMedia";
import { allowExamSystemPicker, endExamSystemPicker } from "@/lib/examFocus";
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
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [readingOpen, setReadingOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    let objectUrl: string | null = null;
    setReadingOpen(false);
    setFailed(false);
    if (!path) { setUrl(null); return; }
    setUrl(null);
    (async () => {
      const isLink = /^https?:\/\//.test(path);
      // Audio and images load in full from the page with the signed-in session,
      // so they play on every device even when the background helper is blocked.
      if (!isLink && (kind === "audio" || kind === "image")) {
        for (let i = 0; i < 2 && alive; i++) {
          try {
            const blob = await fetchPrivateMediaBlob(TASK_MEDIA_BUCKET, path);
            if (!alive) return;
            objectUrl = URL.createObjectURL(blob);
            setUrl(objectUrl);
            return;
          } catch { /* retry, then fall back to the helper address */ }
        }
      }
      const u = await getTaskMediaUrl(path);
      if (!alive) return;
      if (!u) { setFailed(true); return; }
      setUrl(u);
    })().catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path, kind, attempt]);

  if (!path) return null;
  if (failed) return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-destructive">
      <span>تعذّر تحميل المرفق.</span>
      <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>إعادة المحاولة</Button>
    </div>
  );
  if (!url) return <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />;

  const k = (kind || "file") as MediaKind;
  if (k === "image") return <img src={url} alt="مرفق" className={`rounded-xl max-h-64 w-auto ${className}`} />;
  if (k === "audio") return <SafeAudio src={url} className={`w-full ${className}`} />;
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
        accept="image/*,audio/*,video/*,.pdf,.docx"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          // Students read files inside the exam, which supports PDF and DOCX only.
          if (/\.doc$/i.test(f.name)) { toast.error("صيغة .doc القديمة غير مدعومة. احفظي الملف بصيغة PDF أو DOCX ثم ارفعيه."); return; }
          pick(f);
        }}
      />
    </div>
  );
};

// MP4/AAC first: it plays on iPhone, iPad, Mac and Android alike. WebM recorded by
// Safari often refuses to play back on Apple devices ("Error" in the player).
export const RECORDING_TYPES = ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/aac", "audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus"];

/** Audio player that explains a playback failure instead of showing a bare "Error". */
export const SafeAudio = ({ src, className = "", preload }: { src: string; className?: string; preload?: string }) => {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  if (broken) return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 p-3 text-xs">
      <span className="text-muted-foreground">التسجيل محفوظ، لكن هذا المتصفح لا يستطيع تشغيله هنا.</span>
      <a href={src} download className="font-bold text-primary underline">تنزيل التسجيل</a>
    </div>
  );
  return <audio src={src} controls preload={preload} onError={() => setBroken(true)} className={className || "w-full"} />;
};

/** Explain why the browser refused the microphone, in the student's terms. */
export const microphoneErrorMessage = (error: unknown) => {
  const name = (error as { name?: string })?.name;
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "المتصفح رفض استخدام الميكروفون. اسمحي للموقع باستخدام الميكروفون من إعدادات المتصفح (رمز القفل بجانب العنوان) ثم أعيدي المحاولة، أو ارفعي ملفًا صوتيًا.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") return "لم يُعثر على ميكروفون في هذا الجهاز. يمكنك رفع ملف صوتي بدلًا من ذلك.";
  if (name === "NotReadableError" || name === "AbortError") return "الميكروفون مستخدم في تطبيق آخر. أغلقي التطبيق الآخر ثم أعيدي المحاولة.";
  if (name === "unsupported") return "هذا المتصفح لا يدعم التسجيل. افتحي الموقع في Safari أو Chrome مباشرة (وليس من داخل واتساب أو سناب)، أو ارفعي ملفًا صوتيًا.";
  return "تعذّر بدء التسجيل. أعيدي المحاولة أو ارفعي ملفًا صوتيًا.";
};

/** Voice recorder for speaking tasks — returns the uploaded storage path */
export const VoiceRecorder = ({
  folder,
  value,
  onChange,
  allowFileUpload = false,
}: {
  folder: string;
  value: string | null;
  onChange: (path: string | null) => void;
  allowFileUpload?: boolean;
}) => {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  // The recorder finishes asynchronously; always report to the latest parent state.
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  // Play a fresh recording straight from the device so the student hears it at once.
  const [local, setLocal] = useState<{ path: string; url: string } | null>(null);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local.url); }, [local]);

  const save = async (blob: Blob, name: string) => {
    setBusy(true);
    try {
      const path = await uploadTaskMedia(blob, folder, name);
      setLocal({ path, url: URL.createObjectURL(blob) });
      onChangeRef.current(path);
      toast.success("تم حفظ التسجيل الصوتي");
    } catch (e) {
      toast.error((e as Error).message || "تعذّر حفظ التسجيل");
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        throw Object.assign(new Error("unsupported"), { name: "unsupported" });
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = RECORDING_TYPES.find((t) => MediaRecorder.isTypeSupported?.(t));
      const rec = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = (rec.mimeType || mimeType || "audio/webm").split(";")[0];
        const blob = new Blob(chunksRef.current, { type });
        if (!blob.size) { toast.error("التسجيل فارغ، أعيدي المحاولة"); return; }
        const ext = type.includes("mp4") || type.includes("aac") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        void save(blob, `recording.${ext}`);
      };
      rec.start(1000);
      recRef.current = rec;
      setRecording(true);
    } catch (e) {
      console.error("voice recording failed", e);
      toast.error(microphoneErrorMessage(e), { duration: 10000 });
    }
  };

  const stop = () => {
    recRef.current?.stop();
    recRef.current = null;
    setRecording(false);
  };

  return (
    <div className="space-y-2">
      {value && (local?.path === value
        ? <SafeAudio src={local.url} preload="auto" />
        : <TaskMediaViewer path={value} kind="audio" />)}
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
        {allowFileUpload && !recording && (
          <button
            type="button"
            disabled={busy}
            onClick={() => { allowExamSystemPicker(60_000); fileRef.current?.click(); }}
            className="inline-flex items-center gap-2 border border-border text-xs font-bold px-4 py-2 rounded-xl hover:bg-muted disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5" /> رفع ملف صوتي
          </button>
        )}
        {value && !recording && (
          <button type="button" onClick={() => onChange(null)} className="text-[11px] font-bold text-destructive">حذف التسجيل</button>
        )}
      </div>
      {allowFileUpload && (
        <input
          ref={fileRef}
          type="file"
          accept="audio/*"
          className="hidden"
          {...({ onCancel: endExamSystemPicker } as Record<string, unknown>)}
          onChange={(e) => {
            endExamSystemPicker();
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (!f.type.startsWith("audio/") && !/\.(m4a|mp3|wav|aac|ogg|webm|caf|amr)$/i.test(f.name)) { toast.error("اختاري ملفًا صوتيًا"); return; }
            void save(f, f.name);
          }}
        />
      )}
    </div>
  );
};
