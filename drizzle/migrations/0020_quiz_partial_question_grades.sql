CREATE OR REPLACE FUNCTION public.approve_quiz_result(_quiz_id uuid, _user_id uuid, _marks jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $function$
DECLARE v_id uuid; v_score numeric := 0; v_total numeric := 0; v_q record; v_clean jsonb := '{}'::jsonb; v_mark jsonb; v_points numeric;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_quiz_owner(_quiz_id,auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'not allowed'; END IF;
 SELECT id INTO v_id FROM public.quiz_submissions WHERE quiz_id=_quiz_id AND user_id=_user_id FOR UPDATE;
 IF v_id IS NULL THEN RAISE EXCEPTION 'submission not found'; END IF;
 FOR v_q IN SELECT id,points FROM public.quiz_questions WHERE quiz_id=_quiz_id AND question_type <> 'passage' LOOP
  v_mark := _marks->v_q.id::text;
  IF jsonb_typeof(v_mark) = 'boolean' THEN
   v_points := CASE WHEN (v_mark #>> '{}')::boolean THEN v_q.points ELSE 0 END;
  ELSIF jsonb_typeof(v_mark) = 'number' THEN
   v_points := (v_mark #>> '{}')::numeric;
   IF v_points < 0 OR v_points > v_q.points THEN RAISE EXCEPTION 'question grade must be between zero and maximum points'; END IF;
  ELSE RAISE EXCEPTION 'review all questions first';
  END IF;
  v_total := v_total+v_q.points;
  v_clean := v_clean || jsonb_build_object(v_q.id::text,v_mark);
  v_score := v_score+v_points;
 END LOOP;
 UPDATE public.quiz_submissions SET score=v_score,total=v_total,marks=v_clean,needs_review=false WHERE id=v_id;
 DELETE FROM public.quiz_grading_drafts WHERE submission_id=v_id;
END;
$function$;