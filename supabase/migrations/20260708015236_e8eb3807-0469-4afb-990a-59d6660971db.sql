-- Trigger-only functions must not be callable via the API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_user_as_student() FROM PUBLIC, anon, authenticated;

-- has_role is used inside RLS policies for signed-in users only; remove anon/public access
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated, service_role;

-- Remove broad public SELECT (listing) policy; public bucket flag still serves files directly
DROP POLICY IF EXISTS "Public can view course images" ON storage.objects;