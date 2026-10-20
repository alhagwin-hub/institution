import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const body = await req.json().catch(() => ({}));
    let email = String(body.email ?? "").trim().toLowerCase().slice(0, 200);
    const portal = ["student", "admin"].includes(String(body.portal)) ? String(body.portal) : null;
    const rawErr = String(body.error ?? "").toLowerCase();
    const errorMsg = rawErr.includes("confirm") ? "email_not_confirmed"
      : rawErr.includes("rate") || rawErr.includes("too many") ? "rate_limited"
      : rawErr.includes("role") || rawErr.includes("permission") ? "not_allowed"
      : "invalid_credentials";

    // Success is only recorded when a valid session token accompanies the request.
    let userId: string | null = null;
    const auth = req.headers.get("Authorization") ?? "";
    const token = auth.replace(/^Bearer\s+/i, "");
    if (token) {
      const { data } = await admin.auth.getUser(token);
      if (data?.user) {
        userId = data.user.id;
        email = (data.user.email ?? email).toLowerCase();
      }
    }
    if (!userId) return new Response(JSON.stringify({ ok: false }), { status: 401, headers: corsHeaders });
    if (!email || !/^[^\s@<>"']{1,64}@[^\s@<>"']{1,190}\.[a-z]{2,}$/i.test(email)) return new Response(JSON.stringify({ ok: false }), { status: 400, headers: corsHeaders });

    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() ||
      req.headers.get("cf-connecting-ip") || null;
    await admin.from("login_events").insert({
      email,
      user_id: userId,
      success: !!userId,
      portal,
      ip,
      user_agent: (req.headers.get("user-agent") ?? "").slice(0, 300),
      error: userId ? null : errorMsg,
    });
    return new Response(JSON.stringify({ ok: true }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: "unexpected" }), { status: 500, headers: corsHeaders });
  }
});
