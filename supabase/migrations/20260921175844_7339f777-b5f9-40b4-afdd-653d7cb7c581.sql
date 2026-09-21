ALTER TABLE public.quiz_questions
  ADD COLUMN IF NOT EXISTS question_type text NOT NULL DEFAULT 'mcq',
  ADD COLUMN IF NOT EXISTS correct_text text;

ALTER TABLE public.quiz_questions
  ADD CONSTRAINT quiz_questions_type_check
  CHECK (question_type IN ('mcq','true_false','short_answer','essay'));

ALTER TABLE public.quiz_questions ALTER COLUMN correct_index DROP NOT NULL;

ALTER TABLE public.quiz_submissions
  ADD COLUMN IF NOT EXISTS needs_review boolean NOT NULL DEFAULT false;

CREATE POLICY "Trainers grade their quiz submissions"
ON public.quiz_submissions FOR UPDATE TO authenticated
USING (public.is_quiz_owner(quiz_id, auth.uid()))
WITH CHECK (public.is_quiz_owner(quiz_id, auth.uid()));

DROP FUNCTION IF EXISTS public.get_quiz_questions_for_student(uuid);
CREATE FUNCTION public.get_quiz_questions_for_student(_quiz_id uuid)
RETURNS TABLE(id uuid, question text, options jsonb, points integer, sort_order integer, media_url text, media_kind text, question_type text)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT q.id, q.question, q.options, q.points, q.sort_order, q.media_url, q.media_kind, q.question_type
  FROM public.quiz_questions q
  WHERE q.quiz_id = _quiz_id
    AND public.is_quiz_assigned(_quiz_id, auth.uid())
  ORDER BY q.sort_order, q.created_at
$$;
REVOKE EXECUTE ON FUNCTION public.get_quiz_questions_for_student(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_questions_for_student(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_quiz(_quiz_id uuid, _answers jsonb)
RETURNS TABLE(score numeric, total numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_score numeric := 0;
  v_total numeric := 0;
  v_review boolean := false;
  v_ans text;
  r record;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.is_quiz_assigned(_quiz_id, v_user) THEN RAISE EXCEPTION 'quiz not assigned'; END IF;
  IF EXISTS (SELECT 1 FROM public.quiz_submissions s WHERE s.quiz_id = _quiz_id AND s.user_id = v_user) THEN
    RAISE EXCEPTION 'already submitted';
  END IF;

  FOR r IN SELECT qq.id, qq.correct_index, qq.correct_text, qq.points, qq.question_type
           FROM public.quiz_questions qq WHERE qq.quiz_id = _quiz_id LOOP
    v_total := v_total + r.points;
    v_ans := _answers ->> r.id::text;

    IF r.question_type = 'essay' THEN
      v_review := true;
    ELSIF r.question_type = 'short_answer' THEN
      IF v_ans IS NOT NULL AND r.correct_text IS NOT NULL
         AND lower(btrim(v_ans)) = lower(btrim(r.correct_text)) THEN
        v_score := v_score + r.points;
      END IF;
    ELSE
      IF v_ans IS NOT NULL AND v_ans ~ '^[0-9]+$'
         AND v_ans::int = r.correct_index THEN
        v_score := v_score + r.points;
      END IF;
    END IF;
  END LOOP;

  INSERT INTO public.quiz_submissions (quiz_id, user_id, answers, score, total, needs_review)
  VALUES (_quiz_id, v_user, _answers, v_score, v_total, v_review);

  RETURN QUERY SELECT v_score, v_total;
END;
$$;