-- 1) Revoke anon EXECUTE on SECURITY DEFINER helper functions
REVOKE EXECUTE ON FUNCTION public.is_interested_in_trainer_course(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_my_trainer(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_assignment_owner(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_assignment_visible(uuid, uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.get_student_candidates() FROM anon, public;

GRANT EXECUTE ON FUNCTION public.is_interested_in_trainer_course(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_my_trainer(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_assignment_owner(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_assignment_visible(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_student_candidates() TO authenticated, service_role;

-- 2) course_sessions: hide live-class links from the public
DROP POLICY IF EXISTS "Anyone can view course sessions" ON public.course_sessions;

CREATE POLICY "Enrolled students view their sessions"
ON public.course_sessions FOR SELECT TO authenticated
USING (
  has_role(auth.uid(), 'admin')
  OR (section_id IS NOT NULL AND (is_section_trainer(section_id, auth.uid()) OR is_student_in_section(section_id, auth.uid())))
  OR (section_id IS NULL AND EXISTS (
        SELECT 1 FROM public.section_students ss
        JOIN public.course_sections cs ON cs.id = ss.section_id
        WHERE ss.user_id = auth.uid() AND cs.course_id = course_sessions.course_id))
);

-- Public schedule without the sensitive join link
CREATE OR REPLACE VIEW public.public_course_sessions
WITH (security_invoker = off) AS
SELECT id, course_id, section_id, title, session_date, start_time, end_time, sort_order
FROM public.course_sessions;

GRANT SELECT ON public.public_course_sessions TO anon, authenticated;

-- 3) task-media: no blanket read for every authenticated user
DROP POLICY IF EXISTS "auth read task media" ON storage.objects;

CREATE POLICY "Scoped read of task media"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'task-media'
  AND (
    owner = auth.uid()
    OR has_role(auth.uid(), 'admin')
    OR public.is_trainer_of_student(owner, auth.uid())
    OR EXISTS (SELECT 1 FROM public.assignments a
               WHERE a.media_url = objects.name
                 AND (public.is_assignment_visible(a.id, auth.uid()) OR a.trainer_id = auth.uid()))
    OR EXISTS (SELECT 1 FROM public.quiz_questions qq
               WHERE qq.media_url = objects.name
                 AND (public.is_quiz_assigned(qq.quiz_id, auth.uid()) OR public.is_quiz_owner(qq.quiz_id, auth.uid())))
    OR EXISTS (SELECT 1 FROM public.assignment_submissions s
               WHERE (s.audio_url = objects.name OR s.file_url = objects.name)
                 AND (s.user_id = auth.uid() OR public.is_assignment_owner(s.assignment_id, auth.uid())))
  )
);