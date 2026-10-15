import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Loader2, ExternalLink, ArrowRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const ZoomRoomPage = () => {
  const { sectionId } = useParams();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const isHost = sp.get("host") === "1";
  const root = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "in" | "error">("loading");
  const [msg, setMsg] = useState("");
  const [external, setExternal] = useState("");

  useEffect(() => {
    let cancelled = false;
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
      try {
        const ZoomMtgEmbedded = (await import("@zoom/meetingsdk/embedded")).default;
        const client = ZoomMtgEmbedded.createClient();
        const w = window.innerWidth, h = window.innerHeight;
        await client.init({
          zoomAppRoot: root.current!, language: "en-US", patchJsMedia: true, leaveOnPageUnload: true,
          customize: {
            video: { isResizable: true, popper: { disableDraggable: true }, viewSizes: { default: { width: w, height: Math.max(h - 60, 300) } } },
          },
        });
        await client.join({
          signature: data.signature, meetingNumber: data.meetingNumber,
          password: data.password, userName: data.userName, ...(data.zak ? { zak: data.zak } : {}),
        });
        if (!cancelled) setStatus("in");
      } catch (e: any) {
        setMsg(e?.reason || e?.message || "تعذر الدخول للمحاضرة داخل الموقع");
        setStatus("error");
      }
    })();
    return () => { cancelled = true; };
  }, [sectionId, isHost]);

  return (
    <div dir="rtl" className="min-h-screen bg-background flex flex-col items-center justify-center p-4 gap-4">
      {status === "loading" && (
        <p className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <Loader2 className="w-5 h-5 animate-spin" /> جارٍ الدخول للمحاضرة...
        </p>
      )}
      {status === "error" && (
        <div className="card-modern p-6 max-w-sm text-center space-y-3">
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
      <div ref={root} className={status === "in" ? "fixed inset-0 z-50 bg-background" : "w-full"} dir="ltr" />
    </div>
  );
};

export default ZoomRoomPage;
