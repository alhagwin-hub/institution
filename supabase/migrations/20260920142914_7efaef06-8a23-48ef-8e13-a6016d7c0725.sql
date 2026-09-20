CREATE OR REPLACE FUNCTION public.get_student_candidates()
RETURNS TABLE(user_id uuid, full_name text, phone text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.user_id, p.full_name, p.phone
  FROM public.profiles p
  WHERE (
    public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin')
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles r
    WHERE r.user_id = p.user_id AND r.role IN ('admin','trainer')
  )
  ORDER BY p.full_name
$$;

REVOKE ALL ON FUNCTION public.get_student_candidates() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_student_candidates() TO authenticated;