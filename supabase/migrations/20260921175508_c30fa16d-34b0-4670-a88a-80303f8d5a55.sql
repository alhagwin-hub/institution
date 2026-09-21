CREATE POLICY "Trainers view their own sections"
ON public.course_sections FOR SELECT TO authenticated
USING (trainer_id = auth.uid());

CREATE POLICY "Students view sections they belong to"
ON public.course_sections FOR SELECT TO authenticated
USING (public.is_student_in_section(id, auth.uid()));

CREATE POLICY "Admins view all sections"
ON public.course_sections FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));