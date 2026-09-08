
-- QUIZZES
CREATE TABLE public.quizzes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id uuid NOT NULL,
  section_id uuid REFERENCES public.course_sections(id) ON DELETE SET NULL,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  duration_minutes integer,
  due_at timestamptz,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quizzes TO authenticated;
GRANT ALL ON public.quizzes TO service_role;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.quiz_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question text NOT NULL,
  options jsonb NOT NULL DEFAULT '[]'::jsonb,
  correct_index integer NOT NULL DEFAULT 0,
  points integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_questions TO authenticated;
GRANT ALL ON public.quiz_questions TO service_role;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.quiz_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quiz_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_assignments TO authenticated;
GRANT ALL ON public.quiz_assignments TO service_role;
ALTER TABLE public.quiz_assignments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.quiz_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id uuid NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  score numeric NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (quiz_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quiz_submissions TO authenticated;
GRANT ALL ON public.quiz_submissions TO service_role;
ALTER TABLE public.quiz_submissions ENABLE ROW LEVEL SECURITY;

-- helpers
CREATE OR REPLACE FUNCTION public.is_quiz_owner(_quiz_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.quizzes q WHERE q.id = _quiz_id AND q.trainer_id = _user_id)
$$;

CREATE OR REPLACE FUNCTION public.is_quiz_assigned(_quiz_id uuid, _user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.quiz_assignments a
    JOIN public.quizzes q ON q.id = a.quiz_id
    WHERE a.quiz_id = _quiz_id AND a.user_id = _user_id AND q.is_published
  )
$$;

-- POLICIES: quizzes
CREATE POLICY "Trainers manage own quizzes" ON public.quizzes FOR ALL TO authenticated
  USING (trainer_id = auth.uid()) WITH CHECK (trainer_id = auth.uid());
CREATE POLICY "Admins manage all quizzes" ON public.quizzes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students view assigned quizzes" ON public.quizzes FOR SELECT TO authenticated
  USING (is_published AND public.is_quiz_assigned(id, auth.uid()));

-- POLICIES: questions
CREATE POLICY "Trainers manage own quiz questions" ON public.quiz_questions FOR ALL TO authenticated
  USING (public.is_quiz_owner(quiz_id, auth.uid())) WITH CHECK (public.is_quiz_owner(quiz_id, auth.uid()));
CREATE POLICY "Admins manage all quiz questions" ON public.quiz_questions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- POLICIES: assignments
CREATE POLICY "Trainers manage own quiz assignments" ON public.quiz_assignments FOR ALL TO authenticated
  USING (public.is_quiz_owner(quiz_id, auth.uid())) WITH CHECK (public.is_quiz_owner(quiz_id, auth.uid()));
CREATE POLICY "Admins manage all quiz assignments" ON public.quiz_assignments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students view own quiz assignments" ON public.quiz_assignments FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- POLICIES: submissions
CREATE POLICY "Trainers view own quiz submissions" ON public.quiz_submissions FOR SELECT TO authenticated
  USING (public.is_quiz_owner(quiz_id, auth.uid()));
CREATE POLICY "Admins manage all quiz submissions" ON public.quiz_submissions FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students view own quiz submissions" ON public.quiz_submissions FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- student-safe question reader (no correct answers)
CREATE OR REPLACE FUNCTION public.get_quiz_questions_for_student(_quiz_id uuid)
RETURNS TABLE (id uuid, question text, options jsonb, points integer, sort_order integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT q.id, q.question, q.options, q.points, q.sort_order
  FROM public.quiz_questions q
  WHERE q.quiz_id = _quiz_id
    AND public.is_quiz_assigned(_quiz_id, auth.uid())
  ORDER BY q.sort_order, q.created_at
$$;

-- server-side grading
CREATE OR REPLACE FUNCTION public.submit_quiz(_quiz_id uuid, _answers jsonb)
RETURNS TABLE (score numeric, total numeric)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid := auth.uid();
  v_score numeric := 0;
  v_total numeric := 0;
  r record;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.is_quiz_assigned(_quiz_id, v_user) THEN RAISE EXCEPTION 'quiz not assigned'; END IF;
  IF EXISTS (SELECT 1 FROM public.quiz_submissions s WHERE s.quiz_id = _quiz_id AND s.user_id = v_user) THEN
    RAISE EXCEPTION 'already submitted';
  END IF;

  FOR r IN SELECT qq.id, qq.correct_index, qq.points FROM public.quiz_questions qq WHERE qq.quiz_id = _quiz_id LOOP
    v_total := v_total + r.points;
    IF (_answers ->> r.id::text) IS NOT NULL
       AND (_answers ->> r.id::text)::int = r.correct_index THEN
      v_score := v_score + r.points;
    END IF;
  END LOOP;

  INSERT INTO public.quiz_submissions (quiz_id, user_id, answers, score, total)
  VALUES (_quiz_id, v_user, _answers, v_score, v_total);

  RETURN QUERY SELECT v_score, v_total;
END;
$$;

CREATE TRIGGER quizzes_set_updated_at BEFORE UPDATE ON public.quizzes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER quiz_questions_set_updated_at BEFORE UPDATE ON public.quiz_questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER quiz_submissions_set_updated_at BEFORE UPDATE ON public.quiz_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
