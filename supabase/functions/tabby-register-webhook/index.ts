import { requireAdmin } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
};

const TABBY_WEBHOOKS_API = "https://api.tabby.ai/api/v1/webhooks";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const auth = await requireAdmin(req);
  if (!auth.user) return auth.error;

  try {
    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
    const MERCHANT_CODE = Deno.env.get("TABBY_MERCHANT_CODE") ?? "";
    const WEBHOOK_SECRET = Deno.env.get("TABBY_WEBHOOK_SECRET") ?? "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

    if (!SECRET_KEY || !MERCHANT_CODE) {
      return json({ error: "Tabby credentials not configured" }, 500);
    }

    const authHeaders = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${SECRET_KEY}`,
      "X-Merchant-Code": MERCHANT_CODE,
    };

    const webhookUrl = `${SUPABASE_URL}/functions/v1/tabby-webhook`;
    const environment = SECRET_KEY.startsWith("sk_test_") ? "test" : "production";

    // List existing webhooks for this merchant_code + secret key pair
    const listRes = await fetch(TABBY_WEBHOOKS_API, { headers: authHeaders });
    const listRaw = await listRes.text();
    let existing: any[] = [];
    try {
      const parsed = JSON.parse(listRaw);
      existing = Array.isArray(parsed) ? parsed : (parsed?.webhooks ?? []);
    } catch { /* ignore */ }

    if (!listRes.ok) {
      console.error("List webhooks failed", listRes.status, listRaw);
    }

    // Read-only inspection
    if (req.method === "GET") {
      return json({ ok: listRes.ok, environment, webhook_url: webhookUrl, webhooks: existing });
    }

    // Remove a webhook: DELETE https://api.tabby.ai/api/v1/webhooks/{id}
    if (req.method === "DELETE") {
      let targetId = "";
      try {
        const body = await req.json();
        targetId = (body?.id ?? body?.webhook_id ?? "").toString();
      } catch { /* no body */ }
      if (!targetId) {
        return json({ error: "Missing 'id' in request body" }, 400);
      }
      const delRes = await fetch(`${TABBY_WEBHOOKS_API}/${encodeURIComponent(targetId)}`, {
        method: "DELETE",
        headers: authHeaders,
      });
      if (!delRes.ok && delRes.status !== 204) {
        const delRaw = await delRes.text();
        let delData: unknown;
        try { delData = JSON.parse(delRaw); } catch { delData = { raw: delRaw }; }
        console.error("Delete webhook failed", delRes.status, delRaw);
        return json({ error: "Delete failed", http_status: delRes.status, details: delData }, 502);
      }
      return json({ status: "ok", action: "deleted", environment, id: targetId });
    }

    // Documented body: { url, header: { title, value } }
    // is_test is deprecated — environment is determined by the secret key (sk_test_ vs sk_)
    const payload = {
      url: webhookUrl,
      header: { title: "X-Tabby-Signature", value: WEBHOOK_SECRET },
    };

    let forceCreate = false;
    try {
      const body = await req.json();
      forceCreate = body?.force_create === true;
    } catch { /* no body */ }

    const match = forceCreate ? undefined : existing.find((w) => w?.url === webhookUrl);

    // Idempotent: update the existing registration instead of creating duplicates
    if (match?.id) {
      const upRes = await fetch(`${TABBY_WEBHOOKS_API}/${encodeURIComponent(match.id)}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const upRaw = await upRes.text();
      let upData: unknown;
      try { upData = JSON.parse(upRaw); } catch { upData = { raw: upRaw }; }
      if (!upRes.ok) {
        console.error("Update webhook failed", upRes.status, upRaw);
        return json({ error: "Update failed", http_status: upRes.status, details: upData }, 502);
      }
      return json({ ok: true, action: "updated", environment, webhook_url: webhookUrl, tabby: upData });
    }

    // Tabby allows up to 4 webhooks per merchant_code + key pair
    if (existing.length >= 4) {
      return json(
        { error: "webhook_limit_reached", environment, webhooks: existing },
        409,
      );
    }

    const res = await fetch(TABBY_WEBHOOKS_API, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data: unknown;
    try { data = JSON.parse(raw); } catch { data = { raw }; }

    if (!res.ok) {
      console.error("Register webhook failed", res.status, raw);
      return json({ error: "Registration failed", http_status: res.status, details: data }, 502);
    }

    return json({ ok: true, action: "created", environment, webhook_url: webhookUrl, tabby: data });
  } catch (e) {
    return json({ error: (e as Error).message }, 500);
  }
});
