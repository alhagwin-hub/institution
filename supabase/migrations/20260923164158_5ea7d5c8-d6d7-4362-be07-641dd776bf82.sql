CREATE OR REPLACE FUNCTION public.delete_section(_section_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'NOT_AUTHENTICATED' USING ERRCODE = '42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.course_sections WHERE id = _section_id) THEN
    RAISE EXCEPTION 'SECTION_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF NOT (
    public.has_role(_uid, 'admin')
    OR EXISTS (SELECT 1 FROM public.course_sections WHERE id = _section_id AND trainer_id = _uid)
  ) THEN
    RAISE EXCEPTION 'NOT_ALLOWED' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (SELECT 1 FROM public.course_sessions WHERE section_id = _section_id)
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
    RAISE EXCEPTION 'SECTION_HAS_LINKED_DATA' USING ERRCODE = '23503';
  END IF;

  DELETE FROM public.section_students WHERE section_id = _section_id;
  DELETE FROM public.course_sections WHERE id = _section_id;
END;
$$;

REVOKE ALL ON FUNCTION public.delete_section(uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_section(uuid) TO authenticated;