import { useEffect, useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Video, Paperclip, Plus, Trash2, Infinity as InfinityIcon, Upload, Loader2, Link2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { MAX_UPLOAD_BYTES, resumableUpload, UploadCancelledError } from "@/lib/resumableUpload";
import { compressLectureVideo, CompressionCancelledError } from "@/lib/videoCompress";
import { normalizeRecordingLink } from "@/lib/recordingLink";

const emptyForm = { title: "", note: "", file_url: "", link_url: "" };

// Some phones never report video metadata; never let that block the upload.
const videoDuration = (file: File) =>
  new Promise<number>((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    const url = URL.createObjectURL(file);
    let done = false;
    const finish = (n: number) => { if (done) return; done = true; clearTimeout(timer); URL.revokeObjectURL(url); v.removeAttribute("src"); resolve(n); };
    const timer = setTimeout(() => finish(0), 8000);
    v.onloadedmetadata = () => finish(Number.isFinite(v.duration) ? Math.round(v.duration) : 0);
    v.onerror = () => finish(0);
    v.src = url;
  });

const fmtMB = (b: number) => (b / 1048576 >= 1024 ? `${(b / 1073741824).toFixed(2)} GB` : `${Math.round(b / 1048576)} MB`);

const TrainerRecordings = ({ userId }: { userId: string }) => {
  const qc = useQueryClient();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showUpload, setShowUpload] = useState(false);
  const [showLink, setShowLink] = useState(false);
  const [lkTitle, setLkTitle] = useState("");
  const [lkSection, setLkSection] = useState("");
  const [lkUrl, setLkUrl] = useState("");
  const [upTitle, setUpTitle] = useState("");
  const [upSection, setUpSection] = useState("");
  const [upFile, setUpFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ sent: number; total: number } | null>(null);
  const [compressPct, setCompressPct] = useState<number | null>(null);
  const [compress, setCompress] = useState(true);
  const cancelRef = useRef<(() => void) | null>(null);
  const skipCompressRef = useRef(false);

  // Warn before closing the page mid-upload; the same file can still resume later.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  const { data: sections = [] } = useQuery({
    queryKey: ["trainer-rec-sections", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data } = await supabase.from("course_sections").select("id, name").eq("trainer_id", userId).order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const uploadExternal = async () => {
    if (!upFile) return toast.error("اختر ملف الفيديو");
    if (!upTitle.trim()) return toast.error("أدخل عنوان المحاضرة");
    if (!upSection) return toast.error("اختر الشعبة");
    if (upFile.size > MAX_UPLOAD_BYTES && !compress) return toast.error("حجم الملف أكبر من 5 جيجابايت. فعّلي خيار الضغط");
    setUploading(true);
    try {
      const durationP = videoDuration(upFile);
      let file = upFile;
      if (compress) {
        setCompressPct(0);
        skipCompressRef.current = false;
        const c = compressLectureVideo(upFile, (f) => setCompressPct(Math.floor(f * 100)));
        cancelRef.current = c.cancel;
        let smaller: File | null = null;
        try {
          smaller = await c.promise;
        } catch (err) {
          // "Skip compression" continues with the original file; "Stop" ends everything.
          if (!(err instanceof CompressionCancelledError && skipCompressRef.current)) throw err;
        }
        setCompressPct(null);
        if (smaller) {
          file = smaller;
          toast.success(`تم ضغط الفيديو من ${fmtMB(upFile.size)} إلى ${fmtMB(smaller.size)}`);
        } else if (upFile.size <= MAX_UPLOAD_BYTES) {
          toast.message("ما احتاج الفيديو ضغط أو المتصفح لا يدعمه، سيُرفع كما هو");
        }
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        throw new Error("too-large-after-compress");
      }
      setProgress({ sent: 0, total: file.size });
      const ext = (file.name.includes(".") ? file.name.split(".").pop() : "mp4")!.toLowerCase().replace(/[^a-z0-9]/g, "") || "mp4";
      const prefix = `${userId}/external/`;
      const handle = resumableUpload({
        bucket: "lecture-recordings",
        prefix,
        newPath: `${prefix}${crypto.randomUUID()}.${ext}`,
        file,
        contentType: file.type || "video/mp4",
        onProgress: (sent, total) => setProgress({ sent, total }),
      });
      cancelRef.current = handle.cancel;
      const path = await handle.promise;
      const duration = await durationP;
      const { error } = await supabase.from("lecture_recordings").insert({
        trainer_id: userId, section_id: upSection, room_name: "external",
        title: upTitle.trim(), storage_path: path, duration_seconds: duration,
      });
      if (error) { await supabase.storage.from("lecture-recordings").remove([path]); throw error; }
      toast.success("تم رفع المحاضرة وأصبحت متاحة لطلاب الشعبة");
      setUpTitle(""); setUpSection(""); setUpFile(null); setShowUpload(false);
      qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] });
    } catch (e: any) {
      if (e instanceof CompressionCancelledError) toast.message("أُوقف ضغط الفيديو");
      else if (e?.message === "too-large-after-compress") toast.error("ما اكتمل ضغط الفيديو والملف الأصلي أكبر من 5 جيجابايت. سكّري البرامج الثانية وجرّبي مرة ثانية من Chrome، أو قسّمي التسجيل لجزأين", { duration: 12000 });
      else if (e instanceof UploadCancelledError) toast.message("أُوقف الرفع. اختاري نفس الملف لاحقًا ليكمل من حيث توقف");
      else if (/size|exceed|large|413/i.test(e?.message ?? "")) toast.error("حجم الملف أكبر من المسموح");
      else toast.error("انقطع الاتصال أثناء الرفع. اضغطي «رفع» بنفس الملف ليكمل من حيث توقف");
    } finally {
      cancelRef.current = null;
      setUploading(false);
      setProgress(null);
      setCompressPct(null);
    }
  };

  const { data: recordings = [] } = useQuery({
    queryKey: ["trainer-recordings", userId],
    enabled: !!userId,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lecture_recordings")
        .select("id, title, created_at, duration_seconds, video_url, storage_path")
        .eq("trainer_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: atts } = await supabase
        .from("recording_attachments")
        .select("*")
        .in("recording_id", rows.map((r) => r.id));
      return rows.map((r) => ({ ...r, attachments: (atts ?? []).filter((a: any) => a.recording_id === r.id) }));
    },
  });

  const linkMut = useMutation({
    mutationFn: async () => {
      if (!lkTitle.trim()) throw new Error("أدخلي اسم المحاضرة");
      if (!lkSection) throw new Error("اختاري الشعبة");
      const url = normalizeRecordingLink(lkUrl);
      if (!url) throw new Error("الرابط غير صحيح. انسخي رابط المقطع كاملًا من يوتيوب أو درايف");
      const { error } = await supabase.from("lecture_recordings").insert({
        trainer_id: userId, section_id: lkSection, room_name: "link",
        title: lkTitle.trim(), video_url: url, storage_path: null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تمت إضافة المحاضرة وصارت تظهر للطالبات كزر باسمها");
      setLkTitle(""); setLkSection(""); setLkUrl(""); setShowLink(false);
      qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] });
    },
    onError: (e: any) => toast.error(e.message || "تعذّرت الإضافة"),
  });

  const delRecMut = useMutation({
    mutationFn: async (r: any) => {
      const { error } = await supabase.from("lecture_recordings").delete().eq("id", r.id);
      if (error) throw error;
      if (r.storage_path) await supabase.storage.from("lecture-recordings").remove([r.storage_path]);
    },
    onSuccess: () => {
      toast.success("تم حذف المحاضرة");
      qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] });
    },
    onError: () => toast.error("تعذّر حذف المحاضرة"),
  });

  const addMut = useMutation({
    mutationFn: async (recordingId: string) => {
      if (!form.title.trim()) throw new Error("أدخل عنوان المرفق");
      const { error } = await supabase.from("recording_attachments").insert({
        recording_id: recordingId,
        created_by: userId,
        title: form.title.trim(),
        note: form.note.trim() || null,
        file_url: form.file_url.trim() || null,
        link_url: form.link_url.trim() || null,
        kind: form.link_url.trim() ? "link" : "file",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("تمت إضافة المرفق");
      setForm(emptyForm);
      setOpenFor(null);
      qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] });
    },
    onError: (e: any) => toast.error(e.message || "تعذّرت الإضافة"),
  });

  const delMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("recording_attachments").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] }),
  });

  return (
    <div className="card-modern p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="font-bold text-sm inline-flex items-center gap-2">
          <Video className="w-4 h-4 text-primary" /> المحاضرات المسجلة ومرفقاتها
        </h3>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-muted text-muted-foreground">
            <InfinityIcon className="w-3 h-3" /> الإتاحة دائمة للمتدربات
          </span>
          <button
            onClick={() => { setShowLink((s) => !s); setShowUpload(false); }}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg gradient-primary text-primary-foreground"
          >
            <Link2 className="w-3.5 h-3.5" /> إضافة رابط محاضرة
          </button>
          <button
            onClick={() => { setShowUpload((s) => !s); setShowLink(false); }}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
          >
            <Upload className="w-3.5 h-3.5" /> رفع ملف فيديو
          </button>
        </div>
      </div>

      {showLink && (
        <div className="space-y-2 rounded-xl border border-primary/30 p-3 bg-primary/5">
          <p className="text-[11px] text-muted-foreground">
            ارفعي المحاضرة على يوتيوب (غير مدرج) أو Google Drive أو OneDrive، وانسخي رابطها هنا. يظهر للطالبات زر باسم المحاضرة يفتح المقطع مباشرة.
          </p>
          <input className="input-base" placeholder="اسم المحاضرة (مثال: المحاضرة الثالثة — الأجور)" value={lkTitle} onChange={(e) => setLkTitle(e.target.value)} />
          <select className="input-base" value={lkSection} onChange={(e) => setLkSection(e.target.value)}>
            <option value="">اختر الشعبة</option>
            {sections.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input className="input-base" dir="ltr" inputMode="url" placeholder="https://youtu.be/..." value={lkUrl} onChange={(e) => setLkUrl(e.target.value)} />
          <button
            onClick={() => linkMut.mutate()}
            disabled={linkMut.isPending}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg gradient-primary text-primary-foreground disabled:opacity-60"
          >
            {linkMut.isPending && <Loader2 className="w-3.5 h-3.5 animate-spin" />} حفظ
          </button>
        </div>
      )}

      {showUpload && (
        <div className="space-y-2 rounded-xl border border-border p-3 bg-muted/20">
          <input className="input-base" placeholder="عنوان المحاضرة" value={upTitle} onChange={(e) => setUpTitle(e.target.value)} />
          <select className="input-base" value={upSection} onChange={(e) => setUpSection(e.target.value)}>
            <option value="">اختر الشعبة</option>
            {sections.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input type="file" accept="video/*" className="input-base" disabled={uploading} onChange={(e) => setUpFile(e.target.files?.[0] ?? null)} />
          {upFile && !uploading && <p className="text-[11px] text-muted-foreground">حجم الملف: {fmtMB(upFile.size)}</p>}
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={compress} disabled={uploading} onChange={(e) => setCompress(e.target.checked)} />
            ضغط الفيديو قبل الرفع لتصغير حجمه (يُنصح به)
          </label>
          {uploading && compressPct !== null && (
            <div className="space-y-1">
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full gradient-primary transition-all" style={{ width: `${compressPct}%` }} />
              </div>
              <p className="text-[11px] text-muted-foreground">جارٍ ضغط الفيديو {compressPct}%… خلّي الصفحة مفتوحة، بعدها يبدأ الرفع تلقائيًا.</p>
            </div>
          )}
          {uploading && compressPct === null && progress && (
            <div className="space-y-1">
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full gradient-primary transition-all" style={{ width: `${progress.total ? Math.min(100, (progress.sent / progress.total) * 100) : 0}%` }} />
              </div>
              <p className="text-[11px] text-muted-foreground">
                {progress.total ? Math.floor((progress.sent / progress.total) * 100) : 0}% — {fmtMB(progress.sent)} من {fmtMB(progress.total)}. لو انقطع النت يكمل تلقائيًا من حيث توقف.
              </p>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              onClick={uploadExternal}
              disabled={uploading}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg gradient-primary text-primary-foreground disabled:opacity-60"
            >
              {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {uploading ? (compressPct !== null ? "جارٍ الضغط… لا تغلق الصفحة" : "جارٍ الرفع… لا تغلق الصفحة") : "رفع"}
            </button>
            {uploading && compressPct !== null && upFile && upFile.size <= MAX_UPLOAD_BYTES && (
              <button
                onClick={() => { skipCompressRef.current = true; cancelRef.current?.(); }}
                className="text-xs font-bold px-3 py-2 rounded-lg border border-border text-muted-foreground"
              >
                تخطّي الضغط ورفع الملف كما هو
              </button>
            )}
            {uploading && (
              <button onClick={() => cancelRef.current?.()} className="text-xs font-bold px-3 py-2 rounded-lg border border-border text-muted-foreground">
                إيقاف
              </button>
            )}
          </div>
        </div>
      )}

      {!recordings.length && <p className="text-xs text-muted-foreground">لا توجد محاضرات مسجلة بعد.</p>}

      <div className="divide-y divide-border">
        {recordings.map((r: any) => (
          <div key={r.id} className="py-3 space-y-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                {r.video_url ? (
                  <a href={r.video_url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-primary inline-flex items-center gap-1 hover:underline">
                    {r.title} <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <p className="text-sm font-bold">{r.title}</p>
                )}
                <p className="text-[10px] text-muted-foreground">
                  {new Date(r.created_at).toLocaleDateString("ar")}{r.video_url ? " • رابط" : ""}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
              <button
                onClick={() => { if (confirm(`حذف «${r.title}»؟ ستختفي من صفحة الطالبات.`)) delRecMut.mutate(r); }}
                disabled={delRecMut.isPending}
                className="inline-flex items-center text-xs px-2 py-1.5 rounded-lg border border-border text-destructive hover:bg-muted"
                title="حذف المحاضرة"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => { setOpenFor(openFor === r.id ? null : r.id); setForm(emptyForm); }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
              >
                <Plus className="w-3.5 h-3.5" /> مرفق
              </button>
              </div>
            </div>

            {r.attachments.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between gap-2 text-xs bg-muted/50 rounded-lg px-3 py-2">
                <span>
                  <Paperclip className="w-3 h-3 inline ml-1" />
                  <span className="font-semibold">{a.title}</span>
                  {a.note && <span className="text-muted-foreground"> — {a.note}</span>}
                </span>
                <button onClick={() => delMut.mutate(a.id)} className="text-destructive">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}

            {openFor === r.id && (
              <div className="space-y-2 rounded-xl border border-border p-3">
                <input className="input-base" placeholder="عنوان المرفق (أسئلة المحاضرة...)" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                <input className="input-base" placeholder="ملاحظة (اختياري)" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
                <input className="input-base" placeholder="رابط ملف (اختياري)" value={form.file_url} onChange={(e) => setForm({ ...form, file_url: e.target.value })} />
                <input className="input-base" placeholder="رابط خارجي (اختياري)" value={form.link_url} onChange={(e) => setForm({ ...form, link_url: e.target.value })} />
                <button
                  onClick={() => addMut.mutate(r.id)}
                  disabled={addMut.isPending}
                  className="text-xs font-bold px-4 py-2 rounded-lg gradient-primary text-primary-foreground disabled:opacity-60"
                >
                  حفظ المرفق
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TrainerRecordings;
