import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const b64url = (data: Uint8Array | string) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
};

const sign = async (payload: Record<string, unknown>, secret: string) => {
  const head = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = b64url(JSON.stringify(payload));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${head}.${body}`)));
  return `${head}.${body}.${b64url(sig)}`;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const sdkKey = (Deno.env.get("ZOOM_SDK_CLIENT_ID") ?? "").trim();
    const sdkSecret = (Deno.env.get("ZOOM_SDK_CLIENT_SECRET") ?? "").trim();
    if (!sdkKey || !sdkSecret) return json({ error: "خدمة الزوم غير مهيأة" }, 503);

    const body = await req.json().catch(() => null);
    const section_id = body?.section_id;
    if (typeof section_id !== "string" || section_id.length > 60) return json({ error: "section_id required" }, 400);

    const authHeader = req.headers.get("Authorization") ?? "";
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: claims } = token ? await userClient.auth.getClaims(token) : { data: null };
    if (!claims?.claims?.sub || claims.claims.role !== "authenticated") return json({ error: "Unauthorized" }, 401);

    // Records attendance and returns the link (enforces the same access rules as the join button)
    const { data: url, error } = await userClient.rpc("join_meet", { _section_id: section_id });
    if (error || !url) return json({ error: "لا توجد محاضرة متاحة الآن" }, 403);

    const u = new URL(String(url));
    if (!/zoom\.us$/i.test(u.hostname)) return json({ external: String(url) });
    const mn = (u.pathname.match(/\/(?:j|wc\/join|s)\/(\d{9,12})/) || [])[1];
    if (!mn) return json({ external: String(url) });

    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { data: sec } = await admin.from("course_sections").select("meet_passcode").eq("id", section_id).maybeSingle();
    const { data: prof } = await admin.from("profiles").select("full_name").eq("user_id", claims.claims.sub).maybeSingle();

    const iat = Math.floor(Date.now() / 1000) - 30;
    const exp = iat + 2 * 3600;
    const signature = await sign({ appKey: sdkKey, sdkKey, mn, role: 0, iat, exp, tokenExp: exp }, sdkSecret);
    const { data: zm } = await admin.from("zoom_meetings").select("id").eq("section_id", section_id).is("ended_at", null)
      .order("started_at", { ascending: false }).limit(1).maybeSingle();
    return json({
      meetingRowId: zm?.id || null,
      signature, sdkKey, meetingNumber: mn,
      password: (sec as { meet_passcode?: string } | null)?.meet_passcode || u.searchParams.get("pwd") || "",
      userName: (prof as { full_name?: string } | null)?.full_name || (claims.claims.email as string) || "طالب",
      external: String(url),
    });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
