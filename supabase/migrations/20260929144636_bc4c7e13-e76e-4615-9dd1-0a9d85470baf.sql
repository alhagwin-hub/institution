CREATE TABLE public.quiz_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id uuid NOT NULL,
  kind text NOT NULL DEFAULT 'quiz' CHECK (kind IN ('quiz','assignment')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  description text,
  duration_minutes integer,
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_templates TO authenticated;
GRANT ALL ON public.quiz_templates TO service_role;
ALTER TABLE public.quiz_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Trainers manage own templates" ON public.quiz_templates FOR ALL TO authenticated
  USING (trainer_id = auth.uid() OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (trainer_id = auth.uid() AND (public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin')));
CREATE INDEX quiz_templates_trainer_idx ON public.quiz_templates (trainer_id, kind);
CREATE TRIGGER quiz_templates_set_updated_at BEFORE UPDATE ON public.quiz_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();