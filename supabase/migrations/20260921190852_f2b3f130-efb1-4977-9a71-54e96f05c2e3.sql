CREATE OR REPLACE FUNCTION public.delete_empty_course_section(_section_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _trainer_id uuid;
BEGIN
  SELECT trainer_id
  INTO _trainer_id
  FROM public.course_sections
  WHERE id = _section_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SECTION_NOT_FOUND';
  END IF;

  IF auth.uid() IS NULL OR (_trainer_id IS DISTINCT FROM auth.uid() AND NOT public.has_role(auth.uid(), 'admin')) THEN
    RAISE EXCEPTION 'SECTION_DELETE_FORBIDDEN';
  END IF;

  IF EXISTS (SELECT 1 FROM public.section_students WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.course_sessions WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.quizzes WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.assignments WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.grade_entries WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.study_plan_items WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.worksheets WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.announcements WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.student_highlights WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.skill_progress WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.student_points WHERE section_id = _section_id)
    OR EXISTS (SELECT 1 FROM public.lecture_recordings WHERE section_id = _section_id)
  THEN
    RAISE EXCEPTION 'SECTION_HAS_LINKED_DATA';
  END IF;

  DELETE FROM public.course_sections WHERE id = _section_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_empty_course_section(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_empty_course_section(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.delete_empty_course_section(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_empty_course_section(uuid) TO service_role;