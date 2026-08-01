import { createClient } from "npm:@supabase/supabase-js@2";

export interface TabbyConfig {
  publicKey: string;
  merchantCode: string;
  secretKey: string;
  /** null when config is usable, otherwise a machine readable reason */
  error: string | null;
}

/** Merchant code must be plain latin/alphanumeric — Tabby rejects anything else. */
export const isValidMerchantCode = (code: string) => /^[A-Za-z0-9_-]{2,64}$/.test(code.trim());

/**
 * Resolves Tabby credentials. Values saved by an admin in `site_settings`
 * take priority over the project secrets so the dashboard is the source of truth.
 */
export async function getTabbyConfig(): Promise<TabbyConfig> {
  let publicKey = (Deno.env.get("TABBY_PUBLIC_KEY") ?? "").trim();
  let merchantCode = (Deno.env.get("TABBY_MERCHANT_CODE") ?? "").trim();
  const secretKey = (Deno.env.get("TABBY_SECRET_KEY") ?? "").trim();

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["tabby_public_key", "tabby_merchant_code"]);
    for (const row of data ?? []) {
      const value = (row.value ?? "").trim();
      if (!value) continue;
      if (row.key === "tabby_public_key") publicKey = value;
      if (row.key === "tabby_merchant_code") merchantCode = value;
    }
  } catch (_e) {
    // fall back to env values
  }

  let error: string | null = null;
  if (!publicKey || !merchantCode) error = "missing_credentials";
  else if (!isValidMerchantCode(merchantCode)) error = "invalid_merchant_code";

  return { publicKey, merchantCode, secretKey, error };
}