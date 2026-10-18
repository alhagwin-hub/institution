import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Video, Paperclip, Plus, Trash2, Infinity as InfinityIcon, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";

const emptyForm = { title: "", note: "", file_url: "", link_url: "" };

const videoDuration = (file: File) =>
  new Promise<number>((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    const url = URL.createObjectURL(file);
    v.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : 0); };
    v.onerror = () => { URL.revokeObjectURL(url); resolve(0); };
    v.src = url;
  });

const TrainerRecordings = ({ userId }: { userId: string }) => {
  const qc = useQueryClient();
  const [openFor, setOpenFor] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showUpload, setShowUpload] = useState(false);
  const [upTitle, setUpTitle] = useState("");
  const [upSection, setUpSection] = useState("");
  const [upFile, setUpFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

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
    setUploading(true);
    try {
      const ext = upFile.name.includes(".") ? upFile.name.split(".").pop() : "mp4";
      const path = `${userId}/external/${crypto.randomUUID()}.${ext}`;
      const duration = await videoDuration(upFile);
      const { error: upErr } = await supabase.storage.from("lecture-recordings").upload(path, upFile, { contentType: upFile.type || "video/mp4", upsert: false });
      if (upErr) throw upErr;
      const { error } = await supabase.from("lecture_recordings").insert({
        trainer_id: userId, section_id: upSection, room_name: "external",
        title: upTitle.trim(), storage_path: path, duration_seconds: duration,
      });
      if (error) { await supabase.storage.from("lecture-recordings").remove([path]); throw error; }
      toast.success("تم رفع المحاضرة وأصبحت متاحة لطلاب الشعبة");
      setUpTitle(""); setUpSection(""); setUpFile(null); setShowUpload(false);
      qc.invalidateQueries({ queryKey: ["trainer-recordings", userId] });
    } catch (e: any) {
      toast.error(/size|exceed|large/i.test(e?.message ?? "") ? "حجم الملف أكبر من المسموح" : "تعذّر رفع المحاضرة");
    } finally {
      setUploading(false);
    }
  };

  const { data: recordings = [] } = useQuery({
    queryKey: ["trainer-recordings", userId],
    enabled: !!userId,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lecture_recordings")
        .select("id, title, created_at, duration_seconds")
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
            onClick={() => setShowUpload((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg gradient-primary text-primary-foreground"
          >
            <Upload className="w-3.5 h-3.5" /> رفع محاضرة مسجلة
          </button>
        </div>
      </div>

      {showUpload && (
        <div className="space-y-2 rounded-xl border border-border p-3 bg-muted/20">
          <input className="input-base" placeholder="عنوان المحاضرة" value={upTitle} onChange={(e) => setUpTitle(e.target.value)} />
          <select className="input-base" value={upSection} onChange={(e) => setUpSection(e.target.value)}>
            <option value="">اختر الشعبة</option>
            {sections.map((s: any) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <input type="file" accept="video/*" className="input-base" onChange={(e) => setUpFile(e.target.files?.[0] ?? null)} />
          <button
            onClick={uploadExternal}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-4 py-2 rounded-lg gradient-primary text-primary-foreground disabled:opacity-60"
          >
            {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            {uploading ? "جارٍ الرفع… لا تغلق الصفحة" : "رفع"}
          </button>
        </div>
      )}

      {!recordings.length && <p className="text-xs text-muted-foreground">لا توجد محاضرات مسجلة بعد.</p>}

      <div className="divide-y divide-border">
        {recordings.map((r: any) => (
          <div key={r.id} className="py-3 space-y-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <p className="text-sm font-bold">{r.title}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(r.created_at).toLocaleDateString("ar")}</p>
              </div>
              <button
                onClick={() => { setOpenFor(openFor === r.id ? null : r.id); setForm(emptyForm); }}
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border border-border hover:bg-muted"
              >
                <Plus className="w-3.5 h-3.5" /> مرفق
              </button>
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
