const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const SECRET_KEY = Deno.env.get("TABBY_SECRET_KEY") ?? "";
    const MERCHANT_CODE = Deno.env.get("TABBY_MERCHANT_CODE") ?? "";
    const WEBHOOK_SECRET = Deno.env.get("TABBY_WEBHOOK_SECRET") ?? "";
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";

    if (!SECRET_KEY || !MERCHANT_CODE) {
      return new Response(
        JSON.stringify({ error: "Tabby credentials not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const webhookUrl = `${SUPABASE_URL}/functions/v1/tabby-webhook`;

    const payload = {
      url: webhookUrl,
      header: {
        title: "X-Tabby-Signature",
        value: WEBHOOK_SECRET,
      },
    };

    const res = await fetch("https://api.tabby.ai/api/v1/webhooks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SECRET_KEY}`,
        "X-Merchant-Code": MERCHANT_CODE,
      },
      body: JSON.stringify(payload),
    });

    const raw = await res.text();
    let data: unknown;
    try { data = JSON.parse(raw); } catch { data = { raw }; }

    if (!res.ok) {
      console.error("Register webhook failed", res.status, raw);
      return new Response(
        JSON.stringify({ error: "Registration failed", http_status: res.status, details: data }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, webhook_url: webhookUrl, tabby: data }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: (e as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});