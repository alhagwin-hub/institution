import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "user" | "trainer" | "marketing";

/** Returns the roles of the currently signed-in user (server-checked). */
export const getCurrentUserRoles = async (): Promise<AppRole[]> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id);
  if (error || !data) return [];
  return data.map((r) => r.role as AppRole);
};
