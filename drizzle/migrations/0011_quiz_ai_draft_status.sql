ALTER TABLE public.quiz_grading_drafts ADD COLUMN grading_status text NOT NULL DEFAULT 'pending', ADD COLUMN grading_error text, ADD COLUMN feedback jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE OR REPLACE FUNCTION public.save_quiz_ai_draft(_submission_id uuid,_marks jsonb,_feedback jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_quiz uuid; v_review boolean; v_score numeric := 0; v_q record; v_clean jsonb := '{}'::jsonb;
BEGIN
 SELECT quiz_id,needs_review INTO v_quiz,v_review FROM public.quiz_submissions WHERE id=_submission_id FOR UPDATE;
 IF NOT COALESCE(v_review,false) THEN RETURN; END IF;
 FOR v_q IN SELECT id,points FROM public.quiz_questions WHERE quiz_id=v_quiz LOOP
  IF jsonb_typeof(_marks->v_q.id::text)='boolean' THEN
   v_clean:=v_clean||jsonb_build_object(v_q.id::text,_marks->v_q.id::text);
   IF (_marks->>v_q.id::text)::boolean THEN v_score:=v_score+v_q.points; END IF;
  END IF;
 END LOOP;
 UPDATE public.quiz_grading_drafts SET marks=v_clean,score=v_score,feedback=_feedback,grading_status='completed',grading_error=NULL WHERE submission_id=_submission_id;
END; $$;
REVOKE ALL ON FUNCTION public.save_quiz_ai_draft(uuid,jsonb,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_quiz_ai_draft(uuid,jsonb,jsonb) TO service_role;
CREATE OR REPLACE FUNCTION public.get_quiz_grading_drafts(_quiz_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_quiz_owner(_quiz_id,auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'not allowed'; END IF;
 RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('user_id',s.user_id,'score',d.score,'marks',d.marks,'grading_status',d.grading_status,'grading_error',d.grading_error,'feedback',d.feedback)) FROM public.quiz_grading_drafts d JOIN public.quiz_submissions s ON s.id=d.submission_id WHERE s.quiz_id=_quiz_id AND s.needs_review),'[]'::jsonb);
END; $$;