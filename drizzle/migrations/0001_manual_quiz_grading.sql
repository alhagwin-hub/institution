ALTER TABLE public.quiz_submissions ADD COLUMN IF NOT EXISTS marks jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE FUNCTION public.submit_quiz(_quiz_id uuid, _answers jsonb)
 RETURNS TABLE(score numeric, total numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_user uuid := auth.uid();
  v_total numeric := 0;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT public.is_quiz_assigned(_quiz_id, v_user) THEN RAISE EXCEPTION 'quiz not assigned'; END IF;
  IF EXISTS (SELECT 1 FROM public.quiz_submissions s WHERE s.quiz_id = _quiz_id AND s.user_id = v_user) THEN
    RAISE EXCEPTION 'already submitted';
  END IF;
  SELECT COALESCE(SUM(points),0) INTO v_total FROM public.quiz_questions WHERE quiz_id = _quiz_id;
  -- Manual grading: trainer marks each question correct/wrong later
  INSERT INTO public.quiz_submissions (quiz_id, user_id, answers, score, total, needs_review)
  VALUES (_quiz_id, v_user, _answers, 0, v_total, true);
  RETURN QUERY SELECT 0::numeric, v_total;
END;
$function$;