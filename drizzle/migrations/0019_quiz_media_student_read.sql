CREATE OR REPLACE FUNCTION public.can_read_quiz_media(_path text, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.quiz_questions qq
    JOIN public.quizzes z ON z.id = qq.quiz_id
    WHERE qq.media_url = _path
      AND (public.is_quiz_owner(qq.quiz_id, _user_id)
        OR (public.is_quiz_assigned(qq.quiz_id, _user_id) AND (z.starts_at IS NULL OR z.starts_at <= now())))
  )
$$;
REVOKE ALL ON FUNCTION public.can_read_quiz_media(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_quiz_media(text, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "Scoped read of task media" ON storage.objects;
CREATE POLICY "Scoped read of task media" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'task-media' AND (
  owner = auth.uid()
  OR public.has_role(auth.uid(), 'admin')
  OR public.is_trainer_of_student(owner, auth.uid())
  OR EXISTS (SELECT 1 FROM public.assignments a WHERE a.media_url = objects.name AND (public.is_assignment_visible(a.id, auth.uid()) OR a.trainer_id = auth.uid()))
  OR public.can_read_quiz_media(objects.name, auth.uid())
  OR EXISTS (SELECT 1 FROM public.assignment_submissions s WHERE (s.audio_url = objects.name OR s.file_url = objects.name) AND (s.user_id = auth.uid() OR public.is_assignment_owner(s.assignment_id, auth.uid())))
));