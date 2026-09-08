CREATE TABLE public.quiz_violations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    count integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now(),
    UNIQUE (quiz_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_violations TO authenticated;
GRANT ALL ON public.quiz_violations TO service_role;

ALTER TABLE public.quiz_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can manage own quiz violations"
ON public.quiz_violations
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Trainers can view violations for their quizzes"
ON public.quiz_violations
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.quizzes
    WHERE id = quiz_violations.quiz_id AND trainer_id = auth.uid()
  )
);

CREATE POLICY "Admins can manage all quiz violations"
ON public.quiz_violations
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_quiz_violations_updated_at
BEFORE UPDATE ON public.quiz_violations
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();