ALTER TABLE public.lecture_recordings ALTER COLUMN storage_path DROP NOT NULL;
ALTER TABLE public.lecture_recordings ADD COLUMN IF NOT EXISTS video_url text;

ALTER TABLE public.lecture_recordings
  ADD CONSTRAINT lecture_recordings_source_present
  CHECK (storage_path IS NOT NULL OR video_url IS NOT NULL);

ALTER TABLE public.lecture_recordings
  ADD CONSTRAINT lecture_recordings_video_url_https
  CHECK (video_url IS NULL OR (video_url ~* '^https://[^\s/]+\.[^\s]+$' AND length(video_url) <= 2000));

DROP POLICY IF EXISTS "Trainers insert own recordings" ON public.lecture_recordings;
CREATE POLICY "Trainers insert own recordings"
ON public.lecture_recordings FOR INSERT TO authenticated
WITH CHECK (
  trainer_id = auth.uid()
  AND (
    video_url IS NULL
    OR (section_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.course_sections s WHERE s.id = section_id AND s.trainer_id = auth.uid()
    ))
  )
);

DROP POLICY IF EXISTS "Trainers update own recordings" ON public.lecture_recordings;
CREATE POLICY "Trainers update own recordings"
ON public.lecture_recordings FOR UPDATE TO authenticated
USING (trainer_id = auth.uid())
WITH CHECK (
  trainer_id = auth.uid()
  AND (
    video_url IS NULL
    OR (section_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.course_sections s WHERE s.id = section_id AND s.trainer_id = auth.uid()
    ))
  )
);