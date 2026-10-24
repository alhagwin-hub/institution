import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { requireAuth } from "../_shared/auth.ts";
import { settleTabbyPayment } from "../_shared/tabbySettlement.ts";

const TABBY_PAYMENTS_API = "https://api.tabby.ai/api/v2/payments";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const auth = await requireAuth(req);
    if (!auth.user) return auth.error;

    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
    if (!SECRET_KEY) return json({ error: "Tabby credentials not configured" }, 500);

    const body = await req.json().catch(() => ({}));
    const paymentId: string | undefined = body?.payment_id;
    if (!paymentId || typeof paymentId !== "string" || paymentId.length > 100) {
      return json({ error: "payment_id is required" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Enforce ownership/admin access BEFORE contacting Tabby.
    const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
    const { data: owned } = await supabase
      .from("enrollment_forms")
      .select("id, user_id")
      .eq("tabby_payment_id", paymentId)
      .maybeSingle();
    if (!isAdmin && (!owned || owned.user_id !== auth.user.id)) {
      return json({ error: "forbidden" }, 403);
    }

    const res = await fetch(`${TABBY_PAYMENTS_API}/${encodeURIComponent(paymentId)}`, {
      headers: { Authorization: `Bearer ${SECRET_KEY}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.error("Tabby retrieve payment failed", res.status, JSON.stringify(data));
      return json({ error: "Unable to verify payment" }, 502);
    }

    const result = await settleTabbyPayment(supabase, data, paymentId, SECRET_KEY);
    return json(result);

  } catch (e) {
    console.error("tabby-verify error", e);
    return json({ error: "Unexpected error" }, 500);
  }
});
