import { useState } from "react";
import { toast } from "sonner";
import { Video, ExternalLink } from "lucide-react";
import { withLectureConfig, getLectureName } from "@/lib/jitsi";
import { supabase } from "@/integrations/supabase/client";

const MeetLinkEditor = ({ sectionId, initial, initialPasscode, onSaved }: { sectionId: string; initial: string | null; initialPasscode?: string | null; onSaved: () => void }) => {
  const [url, setUrl] = useState(initial || "");
  const [pass, setPass] = useState(initialPasscode || "");
  const [busy, setBusy] = useState(false);
  const isZoom = /zoom\.us\//i.test(url);

  const makeJitsi = () => {
    const rand = crypto.getRandomValues(new Uint32Array(2));
    const room = `BBF-${sectionId.slice(0, 8)}-${rand[0].toString(36)}${rand[1].toString(36)}`;
    const link = `https://meet.jit.si/${room}`;
    setUrl(link);
    save(link);
  };

  const save = async (value: string | null) => {
    if (value && !/^https:\/\/(meet\.google\.com|teams\.microsoft\.com|teams\.live\.com|meet\.jit\.si)\//i.test(value)) {
      toast.error("ألصقي رابط اجتماع صحيح ");
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("course_sections")
      .update({ meet_url: value, meet_passcode: value ? pass.trim() || null : null } as never).eq("id", sectionId);
    setBusy(false);
    if (error) return toast.error(error.message);
    if (!value) { setUrl(""); setPass(""); }
    toast.success(value ? "تم حفظ رابط المحاضرة — يظهر للطلاب الآن" : "تم إخفاء رابط المحاضرة");
    onSaved();
  };

  return (
    <div className="mt-4 space-y-2">
      <label className="text-[11px] font-bold text-muted-foreground inline-flex items-center gap-1">
        <Video className="w-3.5 h-3.5" /> رابط المحاضرة 
      </label>
      <input dir="ltr" value={url} onChange={(e) => setUrl(e.target.value.trim())}
        placeholder="https://meet.jit.si/..."
        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs" />
      {isZoom && (
        <input dir="ltr" value={pass} onChange={(e) => setPass(e.target.value)}
          placeholder="رمز المرور (Passcode) للاجتماع"
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs" />
      )}
      <button type="button" disabled={busy} onClick={makeJitsi} className="w-full border border-primary text-primary text-xs font-bold px-4 py-2.5 rounded-xl disabled:opacity-50">
        إنشاء غرفة محاضرة مجانية للشعبة
      </button>
      <div className="flex gap-2">
        <button disabled={busy || !url} onClick={() => save(url)} className="flex-1 gradient-primary text-primary-foreground text-xs font-bold px-4 py-2.5 rounded-xl disabled:opacity-50">
          حفظ وإظهار للطلاب
        </button>
        {initial && (
          <>
            <a href={initial} onClick={async (e) => {
              e.preventDefault();
              // Open the tab inside the tap itself: phone browsers block tabs opened after a wait.
              const win = window.open("about:blank", "_blank");
              const go = withLectureConfig(initial, "trainer", await getLectureName(supabase));
              if (win) win.location.href = go; else window.location.href = go;
            }} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border border-border text-xs font-bold px-3 py-2.5 rounded-xl">
              <ExternalLink className="w-3.5 h-3.5" /> فتح
            </a>
            <button disabled={busy} onClick={() => save(null)} className="border border-destructive text-destructive text-xs font-bold px-3 py-2.5 rounded-xl">
              إخفاء
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default MeetLinkEditor;
