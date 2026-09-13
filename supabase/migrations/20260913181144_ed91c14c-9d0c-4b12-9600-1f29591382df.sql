CREATE POLICY "Trainers can create own sections"
ON public.course_sections
FOR INSERT
TO authenticated
WITH CHECK (trainer_id = auth.uid() AND public.has_role(auth.uid(), 'trainer'));

CREATE POLICY "Trainers can delete own sections"
ON public.course_sections
FOR DELETE
TO authenticated
USING (trainer_id = auth.uid());