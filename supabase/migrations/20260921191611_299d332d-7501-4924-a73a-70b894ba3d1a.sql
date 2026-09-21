CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_name_ar text := btrim(COALESCE(NEW.raw_user_meta_data->>'full_name_ar', NEW.raw_user_meta_data->>'full_name', ''));
  v_name_en text := btrim(COALESCE(NEW.raw_user_meta_data->>'full_name_en', ''));
  v_user_type text := NULLIF(NEW.raw_user_meta_data->>'user_type', '');
BEGIN
  IF v_user_type IN ('student', 'visitor') THEN
    IF cardinality(regexp_split_to_array(v_name_ar, '\s+')) < 3 OR v_name_ar !~ '^[ء-ي][ء-ي[:space:]ـ-]*$' THEN
      RAISE EXCEPTION 'ARABIC_TRIPLE_NAME_REQUIRED';
    END IF;
    IF cardinality(regexp_split_to_array(v_name_en, '\s+')) < 3 OR v_name_en !~ '^[A-Za-z][A-Za-z[:space:]''-]*$' THEN
      RAISE EXCEPTION 'ENGLISH_TRIPLE_NAME_REQUIRED';
    END IF;
  END IF;

  INSERT INTO public.profiles (
    user_id, full_name, full_name_ar, full_name_en, phone, gender,
    enrolled_course_id, enrolled_course_title, user_type
  )
  VALUES (
    NEW.id,
    COALESCE(NULLIF(v_name_ar, ''), NULLIF(v_name_en, ''), ''),
    NULLIF(v_name_ar, ''),
    NULLIF(v_name_en, ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NULLIF(NEW.raw_user_meta_data->>'gender', ''),
    NULLIF(NEW.raw_user_meta_data->>'enrolled_course_id', '')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'enrolled_course_title', ''),
    v_user_type
  );
  RETURN NEW;
END;
$function$;

DROP FUNCTION IF EXISTS public.get_student_candidates();
CREATE FUNCTION public.get_student_candidates()
RETURNS TABLE(user_id uuid, full_name text, full_name_ar text, full_name_en text, phone text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT p.user_id, p.full_name, p.full_name_ar, p.full_name_en, p.phone
  FROM public.profiles p
  WHERE (
    public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin')
  )
  AND p.user_type = 'student'
  AND NOT EXISTS (
    SELECT 1 FROM public.user_roles r
    WHERE r.user_id = p.user_id AND r.role IN ('admin','trainer')
  )
  ORDER BY COALESCE(NULLIF(p.full_name_ar, ''), NULLIF(p.full_name_en, ''), p.full_name);
$function$;
REVOKE ALL ON FUNCTION public.get_student_candidates() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_student_candidates() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.validate_enrollment_triple_names()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  NEW.full_name_ar := btrim(COALESCE(NEW.full_name_ar, ''));
  NEW.full_name_en := btrim(COALESCE(NEW.full_name_en, ''));

  IF cardinality(regexp_split_to_array(NEW.full_name_ar, '\s+')) < 3
     OR NEW.full_name_ar !~ '^[ء-ي][ء-ي[:space:]ـ-]*$' THEN
    RAISE EXCEPTION 'ARABIC_TRIPLE_NAME_REQUIRED';
  END IF;
  IF cardinality(regexp_split_to_array(NEW.full_name_en, '\s+')) < 3
     OR NEW.full_name_en !~ '^[A-Za-z][A-Za-z[:space:]''-]*$' THEN
    RAISE EXCEPTION 'ENGLISH_TRIPLE_NAME_REQUIRED';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS enrollment_forms_validate_triple_names ON public.enrollment_forms;
CREATE TRIGGER enrollment_forms_validate_triple_names
BEFORE INSERT OR UPDATE OF full_name_ar, full_name_en ON public.enrollment_forms
FOR EACH ROW EXECUTE FUNCTION public.validate_enrollment_triple_names();

REVOKE ALL ON FUNCTION public.validate_enrollment_triple_names() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_enrollment_triple_names() TO service_role;