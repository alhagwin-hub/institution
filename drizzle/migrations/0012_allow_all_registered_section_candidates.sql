CREATE OR REPLACE FUNCTION public.get_student_candidates()
RETURNS TABLE(user_id uuid, full_name text, full_name_ar text, full_name_en text, phone text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT p.user_id, p.full_name, p.full_name_ar, p.full_name_en, p.phone
  FROM public.profiles p
  WHERE (public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin'))
    AND NOT EXISTS (
      SELECT 1 FROM public.user_roles r
      WHERE r.user_id = p.user_id AND r.role IN ('admin', 'trainer')
    )
  ORDER BY COALESCE(NULLIF(p.full_name_ar, ''), NULLIF(p.full_name_en, ''), p.full_name);
$$;
REVOKE ALL ON FUNCTION public.get_student_candidates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_candidates() TO authenticated, service_role;