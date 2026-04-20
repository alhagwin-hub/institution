import { supabase } from "@/integrations/supabase/client";

/**
 * Server-side admin check using the user_roles table.
 * Returns true only if the currently signed-in user has the 'admin' role.
 */
export const isCurrentUserAdmin = async (): Promise<boolean> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return false;

  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (error) return false;
  return !!data;
};

export const adminLogout = async () => {
  await supabase.auth.signOut();
};
