import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export type AuthResult =
  | { user: { id: string }; supabase: SupabaseClient; admin: boolean }
  | { user: null; error: Response; supabase: null; admin: false };

export async function requireAuth(req: Request): Promise<AuthResult> {
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { user: null, error: json({ error: "missing authorization header" }, 401), supabase: null, admin: false };
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return { user: null, error: json({ error: "invalid or expired token" }, 401), supabase: null, admin: false };
  }

  return { user, supabase, admin: false };
}

export async function requireAdmin(req: Request): Promise<AuthResult> {
  const auth = await requireAuth(req);
  if (!auth.user) return auth;

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: rows } = await adminClient
    .from("user_roles")
    .select("role")
    .eq("user_id", auth.user.id)
    .eq("role", "admin")
    .maybeSingle();

  if (!rows) {
    return { user: null, error: json({ error: "admin role required" }, 403), supabase: null, admin: false };
  }

  return { user: auth.user, supabase: adminClient, admin: true };
}

export async function requireOwnerOrAdmin(
  req: Request,
  enrollmentId: string,
): Promise<AuthResult & { enrollment?: Record<string, unknown> }> {
  const auth = await requireAuth(req);
  if (!auth.user) return { ...auth, enrollment: undefined };

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const { data: enrollment, error } = await adminClient
    .from("enrollment_forms")
    .select("id, user_id")
    .eq("id", enrollmentId)
    .maybeSingle();

  if (error || !enrollment) {
    return { user: null, error: json({ error: "enrollment not found" }, 404), supabase: null, admin: false, enrollment: undefined };
  }

  const { data: isAdmin } = await adminClient.rpc("has_role", { _user_id: auth.user.id, _role: "admin" });
  const userId = enrollment.user_id;
  if (!isAdmin && userId && userId !== auth.user.id) {
    return { user: null, error: json({ error: "forbidden" }, 403), supabase: null, admin: false, enrollment: undefined };
  }

  return { user: auth.user, supabase: adminClient, admin: !!isAdmin, enrollment: enrollment as Record<string, unknown> };
}

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
