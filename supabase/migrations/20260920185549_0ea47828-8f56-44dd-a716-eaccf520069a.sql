-- 1) Assignment submissions: students can no longer alter grade/feedback or graded work
DROP POLICY IF EXISTS "Students manage own submissions" ON public.assignment_submissions;

CREATE POLICY "Students view own submissions"
ON public.assignment_submissions FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Students create own submissions"
ON public.assignment_submissions FOR INSERT TO authenticated
WITH CHECK (user_id = auth.uid() AND grade IS NULL AND feedback IS NULL);

CREATE POLICY "Students update own ungraded submissions"
ON public.assignment_submissions FOR UPDATE TO authenticated
USING (user_id = auth.uid() AND grade IS NULL)
WITH CHECK (user_id = auth.uid() AND grade IS NULL AND feedback IS NULL);

CREATE OR REPLACE FUNCTION public.protect_submission_grading()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;
  NEW.grade := OLD.grade;
  NEW.feedback := OLD.feedback;
  NEW.user_id := OLD.user_id;
  NEW.assignment_id := OLD.assignment_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS assignment_submissions_protect_grading ON public.assignment_submissions;
CREATE TRIGGER assignment_submissions_protect_grading
BEFORE UPDATE ON public.assignment_submissions
FOR EACH ROW EXECUTE FUNCTION public.protect_submission_grading();

-- 2) Violation counts: students may only read; increments go through server-side functions
DROP POLICY IF EXISTS "Students manage own assignment violations" ON public.assignment_violations;
DROP POLICY IF EXISTS "Students can manage own quiz violations" ON public.quiz_violations;

CREATE POLICY "Students view own assignment violations"
ON public.assignment_violations FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Students view own quiz violations"
ON public.quiz_violations FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.bump_assignment_violation(_assignment_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid(); v_count integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.is_assignment_visible(_assignment_id, v_user) THEN
    RAISE EXCEPTION 'assignment not available';
  END IF;
  INSERT INTO public.assignment_violations (assignment_id, user_id, count)
  VALUES (_assignment_id, v_user, 1)
  ON CONFLICT (assignment_id, user_id)
  DO UPDATE SET count = public.assignment_violations.count + 1, updated_at = now()
  RETURNING count INTO v_count;
  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.bump_quiz_violation(_quiz_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid(); v_count integer;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.is_quiz_assigned(_quiz_id, v_user) THEN
    RAISE EXCEPTION 'quiz not assigned';
  END IF;
  INSERT INTO public.quiz_violations (quiz_id, user_id, count)
  VALUES (_quiz_id, v_user, 1)
  ON CONFLICT (quiz_id, user_id)
  DO UPDATE SET count = public.quiz_violations.count + 1, updated_at = now()
  RETURNING count INTO v_count;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.bump_assignment_violation(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.bump_quiz_violation(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bump_assignment_violation(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.bump_quiz_violation(uuid) TO authenticated, service_role;