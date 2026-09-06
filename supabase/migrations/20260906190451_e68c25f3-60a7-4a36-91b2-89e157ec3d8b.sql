
CREATE TABLE public.course_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  name text NOT NULL,
  trainer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  capacity integer,
  start_date date,
  end_date date,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.section_students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (section_id, user_id)
);

ALTER TABLE public.course_sessions ADD COLUMN IF NOT EXISTS section_id uuid REFERENCES public.course_sections(id) ON DELETE CASCADE;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.course_sections TO authenticated;
GRANT SELECT ON public.course_sections TO anon;
GRANT ALL ON public.course_sections TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.section_students TO authenticated;
GRANT ALL ON public.section_students TO service_role;

ALTER TABLE public.course_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.section_students ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_section_trainer(_section_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.course_sections s WHERE s.id = _section_id AND s.trainer_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_student_in_section(_section_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.section_students ss WHERE ss.section_id = _section_id AND ss.user_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_trainer_of_student(_student_id uuid, _trainer_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.section_students ss
    JOIN public.course_sections s ON s.id = ss.section_id
    WHERE ss.user_id = _student_id AND s.trainer_id = _trainer_id
  )
$$;

CREATE OR REPLACE FUNCTION public.session_belongs_to_trainer(_session_id uuid, _trainer_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_sessions cs
    JOIN public.course_sections s ON s.id = cs.section_id
    WHERE cs.id = _session_id AND s.trainer_id = _trainer_id
  )
$$;

-- course_sections policies
CREATE POLICY "Anyone can view sections" ON public.course_sections FOR SELECT USING (true);
CREATE POLICY "Admins manage sections" ON public.course_sections FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Trainers update their sections" ON public.course_sections FOR UPDATE TO authenticated
  USING (trainer_id = auth.uid()) WITH CHECK (trainer_id = auth.uid());

-- section_students policies
CREATE POLICY "Admins manage section students" ON public.section_students FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Students view their section rows" ON public.section_students FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Trainers view their section students" ON public.section_students FOR SELECT TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()));

-- profiles: trainers can view their students' profiles
CREATE POLICY "Trainers can view their students profiles" ON public.profiles FOR SELECT TO authenticated
  USING (public.is_trainer_of_student(user_id, auth.uid()));

-- course_sessions: trainers manage sessions of their sections
CREATE POLICY "Trainers insert sessions for their sections" ON public.course_sessions FOR INSERT TO authenticated
  WITH CHECK (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Trainers update sessions of their sections" ON public.course_sessions FOR UPDATE TO authenticated
  USING (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Trainers delete sessions of their sections" ON public.course_sessions FOR DELETE TO authenticated
  USING (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()));

-- attendance: trainers manage attendance of their sections' sessions
CREATE POLICY "Trainers view attendance of their sessions" ON public.session_attendance FOR SELECT TO authenticated
  USING (public.session_belongs_to_trainer(session_id, auth.uid()));
CREATE POLICY "Trainers insert attendance of their sessions" ON public.session_attendance FOR INSERT TO authenticated
  WITH CHECK (public.session_belongs_to_trainer(session_id, auth.uid()));
CREATE POLICY "Trainers update attendance of their sessions" ON public.session_attendance FOR UPDATE TO authenticated
  USING (public.session_belongs_to_trainer(session_id, auth.uid()))
  WITH CHECK (public.session_belongs_to_trainer(session_id, auth.uid()));

CREATE TRIGGER set_updated_at_course_sections BEFORE UPDATE ON public.course_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX idx_course_sections_course ON public.course_sections(course_id);
CREATE INDEX idx_course_sections_trainer ON public.course_sections(trainer_id);
CREATE INDEX idx_section_students_user ON public.section_students(user_id);
CREATE INDEX idx_course_sessions_section ON public.course_sessions(section_id);
