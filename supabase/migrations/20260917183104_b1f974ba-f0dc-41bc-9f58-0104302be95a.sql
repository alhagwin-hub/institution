ALTER TABLE public.quiz_questions ADD COLUMN IF NOT EXISTS media_url text, ADD COLUMN IF NOT EXISTS media_kind text;
ALTER TABLE public.assignments ADD COLUMN IF NOT EXISTS media_url text, ADD COLUMN IF NOT EXISTS media_kind text;
ALTER TABLE public.assignment_submissions ADD COLUMN IF NOT EXISTS audio_url text, ADD COLUMN IF NOT EXISTS student_note text;

DROP FUNCTION IF EXISTS public.get_quiz_questions_for_student(uuid);
CREATE OR REPLACE FUNCTION public.get_quiz_questions_for_student(_quiz_id uuid)
 RETURNS TABLE(id uuid, question text, options jsonb, points integer, sort_order integer, media_url text, media_kind text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT q.id, q.question, q.options, q.points, q.sort_order, q.media_url, q.media_kind
  FROM public.quiz_questions q
  WHERE q.quiz_id = _quiz_id
    AND public.is_quiz_assigned(_quiz_id, auth.uid())
  ORDER BY q.sort_order, q.created_at
$function$;

CREATE TABLE IF NOT EXISTS public.student_points (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.course_sections(id) on delete cascade,
  user_id uuid not null,
  trainer_id uuid not null,
  points integer not null default 1,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_points TO authenticated;
GRANT ALL ON public.student_points TO service_role;
ALTER TABLE public.student_points ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trainer manages points in own section" ON public.student_points
  FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "student views own points" ON public.student_points
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "admin manages points" ON public.student_points
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER student_points_set_updated_at BEFORE UPDATE ON public.student_points
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();