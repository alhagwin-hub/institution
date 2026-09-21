DROP FUNCTION IF EXISTS public.delete_empty_course_section(uuid);

CREATE OR REPLACE FUNCTION public.protect_course_section_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.section_students WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.course_sessions WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.quizzes WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.assignments WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.grade_entries WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.study_plan_items WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.worksheets WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.announcements WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.student_highlights WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.skill_progress WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.student_points WHERE section_id = OLD.id)
    OR EXISTS (SELECT 1 FROM public.lecture_recordings WHERE section_id = OLD.id)
  THEN
    RAISE EXCEPTION 'SECTION_HAS_LINKED_DATA' USING ERRCODE = '23503';
  END IF;
  RETURN OLD;
END;
$$;

REVOKE ALL ON FUNCTION public.protect_course_section_history() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.protect_course_section_history() FROM anon;
REVOKE ALL ON FUNCTION public.protect_course_section_history() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.protect_course_section_history() TO service_role;

DROP TRIGGER IF EXISTS protect_course_section_history_before_delete ON public.course_sections;
CREATE TRIGGER protect_course_section_history_before_delete
BEFORE DELETE ON public.course_sections
FOR EACH ROW
EXECUTE FUNCTION public.protect_course_section_history();