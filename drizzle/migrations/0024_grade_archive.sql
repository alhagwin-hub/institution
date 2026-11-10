CREATE TABLE public.grade_archive (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  student_name text,
  source text NOT NULL CHECK (source IN ('quiz','assignment','manual')),
  source_id uuid NOT NULL,
  item_id uuid,
  title text NOT NULL,
  kind text NOT NULL,
  score numeric NOT NULL DEFAULT 0,
  max_score numeric NOT NULL DEFAULT 0,
  section_id uuid,
  section_name text,
  course_id uuid,
  course_title text,
  trainer_id uuid,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','replaced','removed')),
  graded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source, source_id)
);

COMMENT ON TABLE public.grade_archive IS 'Permanent grade record: snapshots every final grade so deleting quizzes/assignments, retakes or section changes never erase past results.';

CREATE INDEX grade_archive_user_idx ON public.grade_archive (user_id);
CREATE INDEX grade_archive_section_idx ON public.grade_archive (section_id);
CREATE INDEX grade_archive_trainer_idx ON public.grade_archive (trainer_id);

GRANT SELECT ON public.grade_archive TO authenticated;
GRANT ALL ON public.grade_archive TO service_role;

ALTER TABLE public.grade_archive ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students view own grade history" ON public.grade_archive
  FOR SELECT TO authenticated USING (user_id = auth.uid() AND status <> 'removed');
CREATE POLICY "Admins view all grade history" ON public.grade_archive
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Trainers view grade history of their items and sections" ON public.grade_archive
  FOR SELECT TO authenticated USING (
    trainer_id = auth.uid()
    OR (section_id IS NOT NULL AND public.is_section_trainer(section_id, auth.uid()))
  );

-- Quiz results (final only)
CREATE OR REPLACE FUNCTION public.archive_quiz_grade()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE q record;
BEGIN
  IF NEW.needs_review THEN RETURN NEW; END IF;
  SELECT qz.title, qz.kind, qz.trainer_id, qz.section_id, s.name AS sname,
         COALESCE(s.course_id, qz.course_id) AS cid
    INTO q
    FROM public.quizzes qz LEFT JOIN public.course_sections s ON s.id = qz.section_id
   WHERE qz.id = NEW.quiz_id;
  INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
    section_id, section_name, course_id, course_title, trainer_id, graded_at)
  VALUES (NEW.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = NEW.user_id LIMIT 1),
    'quiz', NEW.id, NEW.quiz_id, COALESCE(q.title, 'اختبار'), COALESCE(q.kind, 'quiz'), NEW.score, NEW.total,
    q.section_id, q.sname, q.cid, (SELECT c.title FROM public.courses c WHERE c.id = q.cid), q.trainer_id, NEW.submitted_at)
  ON CONFLICT (source, source_id) DO UPDATE SET
    score = EXCLUDED.score, max_score = EXCLUDED.max_score, title = EXCLUDED.title,
    section_id = COALESCE(EXCLUDED.section_id, grade_archive.section_id),
    section_name = COALESCE(EXCLUDED.section_name, grade_archive.section_name),
    course_id = COALESCE(EXCLUDED.course_id, grade_archive.course_id),
    course_title = COALESCE(EXCLUDED.course_title, grade_archive.course_title),
    status = 'active', updated_at = now();
  RETURN NEW;
END $$;

-- Assignment submissions (once graded)
CREATE OR REPLACE FUNCTION public.archive_assignment_grade()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a record;
BEGIN
  IF NEW.grade IS NULL THEN RETURN NEW; END IF;
  SELECT asg.title, asg.max_points, asg.trainer_id, asg.section_id, s.name AS sname,
         COALESCE(s.course_id, asg.course_id) AS cid
    INTO a
    FROM public.assignments asg LEFT JOIN public.course_sections s ON s.id = asg.section_id
   WHERE asg.id = NEW.assignment_id;
  INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
    section_id, section_name, course_id, course_title, trainer_id, graded_at)
  VALUES (NEW.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = NEW.user_id LIMIT 1),
    'assignment', NEW.id, NEW.assignment_id, COALESCE(a.title, 'واجب'), 'assignment', NEW.grade, COALESCE(a.max_points, 10),
    a.section_id, a.sname, a.cid, (SELECT c.title FROM public.courses c WHERE c.id = a.cid), a.trainer_id, NEW.updated_at)
  ON CONFLICT (source, source_id) DO UPDATE SET
    score = EXCLUDED.score, max_score = EXCLUDED.max_score, title = EXCLUDED.title,
    status = 'active', updated_at = now();
  RETURN NEW;
END $$;

-- Manually recorded grades
CREATE OR REPLACE FUNCTION public.archive_manual_grade()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s record;
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE public.grade_archive SET status = 'removed', updated_at = now()
     WHERE source = 'manual' AND source_id = OLD.id;
    RETURN OLD;
  END IF;
  SELECT cs.name, cs.course_id INTO s FROM public.course_sections cs WHERE cs.id = NEW.section_id;
  INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
    section_id, section_name, course_id, course_title, trainer_id, graded_at)
  VALUES (NEW.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = NEW.user_id LIMIT 1),
    'manual', NEW.id, NULL, NEW.title, NEW.kind, NEW.score, NEW.max_score,
    NEW.section_id, s.name, s.course_id, (SELECT c.title FROM public.courses c WHERE c.id = s.course_id), NEW.trainer_id, NEW.graded_at)
  ON CONFLICT (source, source_id) DO UPDATE SET
    score = EXCLUDED.score, max_score = EXCLUDED.max_score, title = EXCLUDED.title, kind = EXCLUDED.kind,
    status = 'active', updated_at = now();
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.archive_quiz_grade() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.archive_assignment_grade() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.archive_manual_grade() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER archive_quiz_grade_aiu AFTER INSERT OR UPDATE ON public.quiz_submissions
  FOR EACH ROW EXECUTE FUNCTION public.archive_quiz_grade();
CREATE TRIGGER archive_assignment_grade_aiu AFTER INSERT OR UPDATE ON public.assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.archive_assignment_grade();
CREATE TRIGGER archive_manual_grade_aiud AFTER INSERT OR UPDATE OR DELETE ON public.grade_entries
  FOR EACH ROW EXECUTE FUNCTION public.archive_manual_grade();

-- A deliberate retake marks the old attempt as replaced (kept in history, excluded from totals)
CREATE OR REPLACE FUNCTION public.reset_quiz_attempt(_quiz_id uuid, _user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.is_quiz_owner(_quiz_id, v_uid) OR public.has_role(v_uid, 'admin')) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  UPDATE public.grade_archive SET status = 'replaced', updated_at = now()
   WHERE source = 'quiz' AND source_id IN (
     SELECT id FROM public.quiz_submissions WHERE quiz_id = _quiz_id AND user_id = _user_id);
  DELETE FROM public.quiz_submissions WHERE quiz_id = _quiz_id AND user_id = _user_id;
  DELETE FROM public.quiz_violations WHERE quiz_id = _quiz_id AND user_id = _user_id;
END;
$function$;

-- Backfill existing final grades
INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
  section_id, section_name, course_id, course_title, trainer_id, graded_at)
SELECT qs.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = qs.user_id LIMIT 1),
  'quiz', qs.id, qs.quiz_id, qz.title, qz.kind, qs.score, qs.total,
  qz.section_id, s.name, COALESCE(s.course_id, qz.course_id),
  (SELECT c.title FROM public.courses c WHERE c.id = COALESCE(s.course_id, qz.course_id)), qz.trainer_id, qs.submitted_at
FROM public.quiz_submissions qs
JOIN public.quizzes qz ON qz.id = qs.quiz_id
LEFT JOIN public.course_sections s ON s.id = qz.section_id
WHERE NOT qs.needs_review
ON CONFLICT (source, source_id) DO NOTHING;

INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
  section_id, section_name, course_id, course_title, trainer_id, graded_at)
SELECT sub.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = sub.user_id LIMIT 1),
  'assignment', sub.id, sub.assignment_id, a.title, 'assignment', sub.grade, a.max_points,
  a.section_id, s.name, COALESCE(s.course_id, a.course_id),
  (SELECT c.title FROM public.courses c WHERE c.id = COALESCE(s.course_id, a.course_id)), a.trainer_id, sub.updated_at
FROM public.assignment_submissions sub
JOIN public.assignments a ON a.id = sub.assignment_id
LEFT JOIN public.course_sections s ON s.id = a.section_id
WHERE sub.grade IS NOT NULL
ON CONFLICT (source, source_id) DO NOTHING;

INSERT INTO public.grade_archive (user_id, student_name, source, source_id, item_id, title, kind, score, max_score,
  section_id, section_name, course_id, course_title, trainer_id, graded_at)
SELECT g.user_id, (SELECT p.full_name FROM public.profiles p WHERE p.user_id = g.user_id LIMIT 1),
  'manual', g.id, NULL, g.title, g.kind, g.score, g.max_score,
  g.section_id, s.name, s.course_id, (SELECT c.title FROM public.courses c WHERE c.id = s.course_id), g.trainer_id, g.graded_at
FROM public.grade_entries g
LEFT JOIN public.course_sections s ON s.id = g.section_id
ON CONFLICT (source, source_id) DO NOTHING;