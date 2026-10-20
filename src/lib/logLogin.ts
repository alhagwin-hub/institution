import { supabase } from "@/integrations/supabase/client";

/** Records a login attempt for the admin login log. Never throws. */
export async function logLogin(email: string, portal: string, error?: string | null) {
  if (error) return;
  try {
    await supabase.functions.invoke("log-login", { body: { email, portal, error: error ?? null } });
  } catch {
    /* ignore */
  }
}
