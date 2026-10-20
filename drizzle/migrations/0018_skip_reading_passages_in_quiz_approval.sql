CREATE OR REPLACE FUNCTION public.approve_quiz_result(_quiz_id uuid,_user_id uuid,_marks jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid; v_score numeric := 0; v_total numeric := 0; v_q record; v_clean jsonb := '{}'::jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_quiz_owner(_quiz_id,auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'not allowed'; END IF;
 SELECT id INTO v_id FROM public.quiz_submissions WHERE quiz_id=_quiz_id AND user_id=_user_id FOR UPDATE;
 IF v_id IS NULL THEN RAISE EXCEPTION 'submission not found'; END IF;
 FOR v_q IN SELECT id,points FROM public.quiz_questions WHERE quiz_id=_quiz_id AND question_type <> 'passage' LOOP
  IF jsonb_typeof(_marks->v_q.id::text) IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'review all questions first'; END IF;
  v_total := v_total+v_q.points;
  v_clean := v_clean || jsonb_build_object(v_q.id::text,_marks->v_q.id::text);
  IF (_marks->>v_q.id::text)::boolean THEN v_score := v_score+v_q.points; END IF;
 END LOOP;
 UPDATE public.quiz_submissions SET score=v_score,total=v_total,marks=v_clean,needs_review=false WHERE id=v_id;
 DELETE FROM public.quiz_grading_drafts WHERE submission_id=v_id;
END;
$$;