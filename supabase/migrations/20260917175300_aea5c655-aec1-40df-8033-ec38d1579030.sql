CREATE TABLE public.grade_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  trainer_id uuid NOT NULL,
  title text NOT NULL,
  kind text NOT NULL DEFAULT 'exam',
  score numeric NOT NULL DEFAULT 0,
  max_score numeric NOT NULL DEFAULT 100,
  notes text,
  graded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.grade_entries TO authenticated;
GRANT ALL ON public.grade_entries TO service_role;
ALTER TABLE public.grade_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage all grades" ON public.grade_entries
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Trainers manage grades in their sections" ON public.grade_entries
  FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (public.is_section_trainer(section_id, auth.uid()));

CREATE POLICY "Students view own grades" ON public.grade_entries
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE TRIGGER grade_entries_set_updated_at
  BEFORE UPDATE ON public.grade_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'grade',
  title text NOT NULL,
  body text,
  ref_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, UPDATE, DELETE ON public.admin_notifications TO authenticated;
GRANT ALL ON public.admin_notifications TO service_role;
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins read notifications" ON public.admin_notifications
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update notifications" ON public.admin_notifications
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete notifications" ON public.admin_notifications
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER admin_notifications_set_updated_at
  BEFORE UPDATE ON public.admin_notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.notify_admin_on_grade()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_student text;
BEGIN
  SELECT full_name INTO v_student FROM public.profiles WHERE user_id = NEW.user_id;
  INSERT INTO public.admin_notifications (kind, title, body, ref_id)
  VALUES (
    'grade',
    'رصد درجة جديدة',
    COALESCE(v_student, 'طالب') || ' — ' || NEW.title || ': ' || NEW.score || '/' || NEW.max_score,
    NEW.id
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER grade_entries_notify_admin
  AFTER INSERT ON public.grade_entries
  FOR EACH ROW EXECUTE FUNCTION public.notify_admin_on_grade();