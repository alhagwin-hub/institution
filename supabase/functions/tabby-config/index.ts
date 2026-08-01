const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve((req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Only public (non-sensitive) Tabby values are returned here.
  const publicKey = Deno.env.get("TABBY_PUBLIC_KEY") ?? "";
  const merchantCode = Deno.env.get("TABBY_MERCHANT_CODE") ?? "";

  return new Response(JSON.stringify({ publicKey, merchantCode }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
