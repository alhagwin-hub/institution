import { getTabbyConfig } from "../_shared/tabbyConfig.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Only public (non-sensitive) Tabby values are returned here.
  const { publicKey, merchantCode, error } = await getTabbyConfig();

  if (error) {
    console.error("tabby-config invalid credentials", { error, merchantCode });
    return new Response(JSON.stringify({ publicKey: "", merchantCode: "", error }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ publicKey, merchantCode, error: null }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
