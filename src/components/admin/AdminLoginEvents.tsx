import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, RefreshCw } from "lucide-react";

type Ev = {
  id: string; email: string; success: boolean; portal: string | null;
  ip: string | null; user_agent: string | null; error: string | null; created_at: string;
};

const portalLabel: Record<string, string> = { student: "دخول الطلاب", admin: "دخول الإدارة/المدربين" };

function device(ua: string | null) {
  if (!ua) return "—";
  const os = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "أخرى";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "";
  return `${os}${br ? " · " + br : ""}`;
}

export default function AdminLoginEvents() {
  const [rows, setRows] = useState<Ev[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "ok" | "fail">("all");

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("login_events" as any).select("*").order("created_at", { ascending: false }).limit(500);
    setRows((data as any as Ev[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => rows.filter((r) =>
    (filter === "all" || (filter === "ok" ? r.success : !r.success)) &&
    (!q || r.email.includes(q.toLowerCase()) || (r.ip ?? "").includes(q))
  ), [rows, q, filter]);

  const fails = rows.filter((r) => !r.success).length;

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center gap-2 justify-between">
        <div>
          <h2 className="text-xl font-bold">تسجيلات الدخول</h2>
          <p className="text-sm text-muted-foreground">آخر 500 محاولة · ناجحة {rows.length - fails} · فاشلة {fails}</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-2"><RefreshCw className="w-4 h-4" />تحديث</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Input placeholder="بحث بالإيميل أو عنوان الجهاز" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
        {(["all", "ok", "fail"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
            {f === "all" ? "الكل" : f === "ok" ? "ناجحة" : "فاشلة"}
          </Button>
        ))}
      </div>
      {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr className="text-right">
                <th className="p-2">الوقت</th><th className="p-2">الإيميل</th><th className="p-2">النتيجة</th>
                <th className="p-2">الصفحة</th><th className="p-2">الجهاز</th><th className="p-2">عنوان الجهاز</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-2 whitespace-nowrap">{new Date(r.created_at).toLocaleString("ar-SA-u-nu-latn", { timeZone: "Asia/Riyadh" })}</td>
                  <td className="p-2" dir="ltr">{r.email}</td>
                  <td className="p-2">{r.success ? <Badge>ناجح</Badge> : <Badge variant="destructive">فاشل</Badge>}</td>
                  <td className="p-2">{portalLabel[r.portal ?? ""] ?? "—"}</td>
                  <td className="p-2">{device(r.user_agent)}</td>
                  <td className="p-2" dir="ltr">{r.ip ?? "—"}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">لا توجد محاولات بعد</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
