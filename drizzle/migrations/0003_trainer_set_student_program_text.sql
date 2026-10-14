CREATE OR REPLACE FUNCTION public.trainer_set_student_program(_student_id uuid, _title text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.is_trainer_of_student(_student_id, auth.uid())) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  IF _title IS NULL OR length(trim(_title)) = 0 OR length(_title) > 200 THEN RAISE EXCEPTION 'invalid title'; END IF;
  UPDATE public.profiles SET enrolled_course_title = trim(_title), updated_at = now() WHERE user_id = _student_id;
END $$;
REVOKE ALL ON FUNCTION public.trainer_set_student_program(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.trainer_set_student_program(uuid, text) TO authenticated;