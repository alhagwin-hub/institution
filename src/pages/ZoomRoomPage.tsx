import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader2, ExternalLink, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

// Full-page Zoom (Client View): same layout as Zoom web, with chat, participants and recording controls.
const ZoomRoomPage = () => {
  const { sectionId } = useParams();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const isHost = sp.get("host") === "1";
  const [status, setStatus] = useState<"loading" | "in" | "error">("loading");
  const [msg, setMsg] = useState("");
  const [external, setExternal] = useState("");

  useEffect(() => {
    let cancelled = false;
    let beat: number | undefined;
    (async () => {
      const { data, error } = await supabase.functions.invoke(isHost ? "zoom-live" : "zoom-signature", { body: { section_id: sectionId, action: "start" } });
      if (cancelled) return;
      if (error || !data || data.error) {
        let detail = data?.error as string | undefined;
        try { detail = detail || (await (error as any)?.context?.json())?.error; } catch { /* ignore */ }
        setMsg(detail || "تعذر فتح المحاضرة، حاول مرة أخرى");
        setStatus("error");
        return;
      }
      setExternal(data.external || "");
      if (!data.signature && data.external) { window.location.href = data.external; return; }

      // Attendance time: heartbeat every 30s while the lecture page is open
      if (data.meetingRowId) {
        const ping = () => (supabase as any).rpc("zoom_heartbeat", { _meeting_row_id: data.meetingRowId });
        ping();
        beat = window.setInterval(ping, 30000);
      }

      try {
        const { ZoomMtg } = await import("@zoom/meetingsdk");
        ZoomMtg.preLoadWasm();
        ZoomMtg.prepareWebSDK();
        const leaveUrl = `${window.location.origin}${isHost ? `/trainer?endLive=${sectionId}` : "/student/dashboard"}`;
        ZoomMtg.init({
          leaveUrl, patchJsMedia: true, leaveOnPageUnload: true, disableInvite: true, isSupportChat: true,
          success: () => {
            ZoomMtg.join({
              signature: data.signature, meetingNumber: data.meetingNumber, passWord: data.password,
              userName: data.userName, ...(data.zak ? { zak: data.zak } : {}),
              success: () => { if (!cancelled) setStatus("in"); },
              error: (e: any) => { setMsg(e?.errorCode === 3000 || /other meetings in progress/i.test(e?.errorMessage || "") ? "قاعة Zoom مشغولة بمحاضرة أخرى حاليًا. يُرجى الانتظار حتى انتهائها ثم المحاولة مجددًا." : (e?.errorMessage || "تعذر الدخول للمحاضرة")); setStatus("error"); },
            } as any);
          },
          error: (e: any) => { setMsg(e?.errorMessage || "تعذر تشغيل المحاضرة"); setStatus("error"); },
        } as any);
      } catch (e: any) {
        setMsg(e?.message || "تعذر الدخول للمحاضرة داخل الموقع");
        setStatus("error");
      }
    })();
    return () => { cancelled = true; if (beat) clearInterval(beat); };
  }, [sectionId, isHost]);

  useEffect(() => {
    const el = document.getElementById("zmmtg-root");
    if (el) el.style.display = status === "error" ? "none" : "block";
  }, [status]);

  return (
    <div dir="rtl" className="min-h-screen bg-background flex flex-col items-center justify-center p-4 gap-4">
      {status === "loading" && (
        <p className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" /> جارٍ الدخول للمحاضرة...
        </p>
      )}
      {status === "error" && (
        <div className="card-modern p-6 max-w-sm text-center space-y-3 relative z-[10000]">
          <p className="font-bold">{msg}</p>
          <p className="text-xs text-muted-foreground">تأكد أن المدرب بدأ المحاضرة، أو افتحها من تطبيق الزوم.</p>
          <div className="flex gap-2 justify-center">
            {external && (
              <a href={external} className="inline-flex items-center gap-1 gradient-primary text-primary-foreground text-xs font-bold px-4 py-2 rounded-xl">
                <ExternalLink className="w-4 h-4" /> افتح في الزوم
              </a>
            )}
            <button onClick={() => nav(-1)} className="inline-flex items-center gap-1 border border-border text-xs font-bold px-4 py-2 rounded-xl">
              <ArrowRight className="w-4 h-4" /> رجوع
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ZoomRoomPage;
