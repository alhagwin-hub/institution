CREATE TABLE public.lecture_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid REFERENCES public.course_sections(id) ON DELETE SET NULL,
  trainer_id uuid NOT NULL,
  room_name text NOT NULL,
  title text NOT NULL DEFAULT '',
  storage_path text NOT NULL,
  duration_seconds integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lecture_recordings TO authenticated;
GRANT ALL ON public.lecture_recordings TO service_role;

ALTER TABLE public.lecture_recordings ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER set_updated_at_lecture_recordings
BEFORE UPDATE ON public.lecture_recordings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "Admins manage all recordings"
ON public.lecture_recordings FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Trainers insert own recordings"
ON public.lecture_recordings FOR INSERT TO authenticated
WITH CHECK (trainer_id = auth.uid());

CREATE POLICY "Trainers view own recordings"
ON public.lecture_recordings FOR SELECT TO authenticated
USING (trainer_id = auth.uid());

CREATE POLICY "Trainers update own recordings"
ON public.lecture_recordings FOR UPDATE TO authenticated
USING (trainer_id = auth.uid())
WITH CHECK (trainer_id = auth.uid());

CREATE POLICY "Trainers delete own recordings"
ON public.lecture_recordings FOR DELETE TO authenticated
USING (trainer_id = auth.uid());

CREATE POLICY "Students view their section recordings"
ON public.lecture_recordings FOR SELECT TO authenticated
USING (section_id IS NOT NULL AND public.is_student_in_section(section_id, auth.uid()));

-- Storage policies for the private lecture-recordings bucket
CREATE POLICY "Trainers upload own lecture recordings"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'lecture-recordings'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Trainers read own lecture recordings"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'lecture-recordings'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Trainers delete own lecture recordings"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'lecture-recordings'
  AND ((storage.foldername(name))[1] = auth.uid()::text OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Students read their section lecture recordings"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'lecture-recordings'
  AND EXISTS (
    SELECT 1 FROM public.lecture_recordings r
    WHERE r.storage_path = storage.objects.name
      AND r.section_id IS NOT NULL
      AND public.is_student_in_section(r.section_id, auth.uid())
  )
);