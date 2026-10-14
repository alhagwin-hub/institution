CREATE OR REPLACE FUNCTION public.trainer_set_student_course(_student_id uuid, _course_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _title text;
BEGIN
  IF NOT (public.has_role(auth.uid(),'admin') OR public.is_trainer_of_student(_student_id, auth.uid())) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  SELECT title INTO _title FROM public.courses WHERE id = _course_id;
  IF _title IS NULL THEN RAISE EXCEPTION 'course not found'; END IF;
  UPDATE public.profiles SET enrolled_course_id = _course_id, enrolled_course_title = _title, updated_at = now()
  WHERE user_id = _student_id;
END $$;
REVOKE ALL ON FUNCTION public.trainer_set_student_course(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.trainer_set_student_course(uuid, uuid) TO authenticated;