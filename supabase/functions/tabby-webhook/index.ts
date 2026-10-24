import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { settleTabbyPayment } from "../_shared/tabbySettlement.ts";
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status, headers: {...corsHeaders, "Content-Type": "application/json"}});
Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: corsHeaders});
  if (req.method !== "POST") return json({error: "method not allowed"}, 405);
  const webhookSecret = Deno.env.get("TABBY_WEBHOOK_SECRET") ?? "";
  const secret = Deno.env.get("TABBY_SECRET_KEY") ?? "";
  if (!webhookSecret || !secret) return json({error: "not configured"}, 503);
  if (req.headers.get("x-tabby-signature") !== webhookSecret) return json({error: "invalid signature"}, 401);
  try {
    const body = await req.json();
    const id = body?.payment?.id ?? body?.id;
    if (typeof id !== "string" || !id || id.length > 100) return json({error: "invalid payment id"}, 400);
    const res = await fetch(`https://api.tabby.ai/api/v2/payments/${encodeURIComponent(id)}`, {headers: {Authorization: `Bearer ${secret}`}});
    if (!res.ok) return json({error: "verification unavailable"}, 502);
    const payment = await res.json();
    const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const result = await settleTabbyPayment(db, payment, id, secret);
    // Retry notification on capture failure, never report it as paid.
    return json({ok: result.payment_status !== "pending", ...result}, result.tabby_status === "AUTHORIZED" ? 502 : 200);
  } catch {
    return json({error: "payment requires verification or review"}, 422);
  }
});
