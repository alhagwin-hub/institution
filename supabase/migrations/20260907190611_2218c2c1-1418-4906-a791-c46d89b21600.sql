ALTER TABLE public.course_sections ADD COLUMN IF NOT EXISTS is_live boolean NOT NULL DEFAULT false;

-- Trainers can toggle live status on their own sections
DROP POLICY IF EXISTS "Trainers can update own section live status" ON public.course_sections;
CREATE POLICY "Trainers can update own section live status"
ON public.course_sections FOR UPDATE TO authenticated
USING (trainer_id = auth.uid())
WITH CHECK (trainer_id = auth.uid());