-- Study plans
CREATE TABLE public.study_plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL,
  day_date date,
  day_label text,
  title text NOT NULL,
  content text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.study_plan_items TO authenticated;
GRANT ALL ON public.study_plan_items TO service_role;
ALTER TABLE public.study_plan_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage study plan" ON public.study_plan_items FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Trainers manage own section plan" ON public.study_plan_items FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid())) WITH CHECK (public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Students view their section plan" ON public.study_plan_items FOR SELECT TO authenticated
  USING (public.is_student_in_section(section_id, auth.uid()));
CREATE TRIGGER study_plan_items_set_updated_at BEFORE UPDATE ON public.study_plan_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Worksheets library
CREATE TABLE public.worksheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  section_id uuid REFERENCES public.course_sections(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  title text NOT NULL,
  level text,
  audience text NOT NULL DEFAULT 'adults',
  source text,
  description text,
  file_url text,
  link_url text,
  audio_url text,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.worksheets TO authenticated;
GRANT ALL ON public.worksheets TO service_role;
ALTER TABLE public.worksheets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage worksheets" ON public.worksheets FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Trainers manage own worksheets" ON public.worksheets FOR ALL TO authenticated
  USING (created_by = auth.uid()) WITH CHECK (created_by = auth.uid());
CREATE POLICY "Signed in users view shared worksheets" ON public.worksheets FOR SELECT TO authenticated
  USING (is_public OR (section_id IS NOT NULL AND public.is_student_in_section(section_id, auth.uid())));
CREATE TRIGGER worksheets_set_updated_at BEFORE UPDATE ON public.worksheets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Announcements
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid REFERENCES public.course_sections(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  author_id uuid NOT NULL,
  title text NOT NULL,
  body text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage announcements" ON public.announcements FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Trainers manage own section announcements" ON public.announcements FOR ALL TO authenticated
  USING (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Students view their section announcements" ON public.announcements FOR SELECT TO authenticated
  USING (section_id IS NOT NULL AND public.is_student_in_section(section_id, auth.uid()));
CREATE TRIGGER announcements_set_updated_at BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Student of the week
CREATE TABLE public.student_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  trainer_id uuid NOT NULL,
  week_start date NOT NULL DEFAULT (current_date - EXTRACT(DOW FROM current_date)::int),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.student_highlights TO authenticated;
GRANT ALL ON public.student_highlights TO service_role;
ALTER TABLE public.student_highlights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage highlights" ON public.student_highlights FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Trainers manage own section highlights" ON public.student_highlights FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid())) WITH CHECK (public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Students view their section highlights" ON public.student_highlights FOR SELECT TO authenticated
  USING (public.is_student_in_section(section_id, auth.uid()));

-- Skill progress
CREATE TABLE public.skill_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  trainer_id uuid NOT NULL,
  skill text NOT NULL,
  percent integer NOT NULL DEFAULT 0,
  week_start date NOT NULL DEFAULT (current_date - EXTRACT(DOW FROM current_date)::int),
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.skill_progress TO authenticated;
GRANT ALL ON public.skill_progress TO service_role;
ALTER TABLE public.skill_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage skill progress" ON public.skill_progress FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "Trainers manage own section progress" ON public.skill_progress FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid())) WITH CHECK (public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Students view own progress" ON public.skill_progress FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE TRIGGER skill_progress_set_updated_at BEFORE UPDATE ON public.skill_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();