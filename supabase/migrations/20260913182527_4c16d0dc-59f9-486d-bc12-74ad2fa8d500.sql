CREATE TABLE public.assignment_violations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, user_id)
);

GRANT SELECT, INSERT, UPDATE ON public.assignment_violations TO authenticated;
GRANT ALL ON public.assignment_violations TO service_role;
ALTER TABLE public.assignment_violations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students manage own assignment violations" ON public.assignment_violations
  FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Trainers view violations of own assignments" ON public.assignment_violations
  FOR SELECT TO authenticated
  USING (public.is_assignment_owner(assignment_id, auth.uid()));

CREATE POLICY "Admins view all assignment violations" ON public.assignment_violations
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER assignment_violations_set_updated_at BEFORE UPDATE ON public.assignment_violations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();