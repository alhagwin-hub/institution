CREATE TABLE public.quiz_grading_drafts (
 submission_id uuid PRIMARY KEY REFERENCES public.quiz_submissions(id) ON DELETE CASCADE,
 score numeric NOT NULL DEFAULT 0,
 marks jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT ON public.quiz_grading_drafts TO authenticated;
GRANT ALL ON public.quiz_grading_drafts TO service_role;
ALTER TABLE public.quiz_grading_drafts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Quiz owners read grading drafts" ON public.quiz_grading_drafts FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.quiz_submissions s WHERE s.id = submission_id AND public.is_quiz_owner(s.quiz_id, auth.uid())) OR public.has_role(auth.uid(), 'admin'));
CREATE OR REPLACE FUNCTION public.submit_quiz(_quiz_id uuid, _answers jsonb)
RETURNS TABLE(score numeric, total numeric) LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
 v_user uuid := auth.uid(); v_total numeric := 0; v_score numeric := 0;
 v_marks jsonb := '{}'::jsonb; v_q record; v_raw jsonb; v_text text; v_correct boolean; v_id uuid;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
 IF NOT public.is_quiz_assigned(_quiz_id, v_user) THEN RAISE EXCEPTION 'quiz not assigned'; END IF;
 IF jsonb_typeof(_answers) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'invalid answers'; END IF;
 IF EXISTS (SELECT 1 FROM public.quiz_submissions s WHERE s.quiz_id=_quiz_id AND s.user_id=v_user) THEN RAISE EXCEPTION 'already submitted'; END IF;
 FOR v_q IN SELECT * FROM public.quiz_questions WHERE quiz_id=_quiz_id LOOP
  v_total := v_total + v_q.points; v_raw := _answers->v_q.id::text; v_correct := NULL;
  IF v_q.question_type IN ('mcq','true_false') AND v_q.correct_index IS NOT NULL THEN
   v_correct := COALESCE(jsonb_typeof(v_raw)='number' AND v_raw=to_jsonb(v_q.correct_index),false);
  ELSIF v_q.question_type='short_answer' AND NULLIF(btrim(v_q.correct_text),'') IS NOT NULL THEN
   v_text := CASE WHEN jsonb_typeof(v_raw)='string' THEN v_raw #>> '{}' WHEN jsonb_typeof(v_raw)='object' THEN v_raw->>'text' ELSE NULL END;
   IF NULLIF(btrim(v_text),'') IS NOT NULL THEN
    v_correct := lower(regexp_replace(btrim(v_text),'\s+',' ','g')) = lower(regexp_replace(btrim(v_q.correct_text),'\s+',' ','g'));
   ELSIF jsonb_typeof(v_raw) IS DISTINCT FROM 'object' OR NULLIF(v_raw->>'media_url','') IS NULL THEN v_correct := false;
   END IF;
  END IF;
  IF v_correct IS NOT NULL THEN
   v_marks := v_marks || jsonb_build_object(v_q.id::text,v_correct);
   IF v_correct THEN v_score := v_score+v_q.points; END IF;
  END IF;
 END LOOP;
 INSERT INTO public.quiz_submissions(quiz_id,user_id,answers,score,total,needs_review,marks)
 VALUES(_quiz_id,v_user,_answers,0,v_total,true,'{}'::jsonb) RETURNING id INTO v_id;
 INSERT INTO public.quiz_grading_drafts(submission_id,score,marks) VALUES(v_id,v_score,v_marks);
 RETURN QUERY SELECT 0::numeric,v_total;
END;
$$;
CREATE OR REPLACE FUNCTION public.get_quiz_grading_drafts(_quiz_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_quiz_owner(_quiz_id,auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'not allowed'; END IF;
 RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('user_id',s.user_id,'score',d.score,'marks',d.marks)) FROM public.quiz_grading_drafts d JOIN public.quiz_submissions s ON s.id=d.submission_id WHERE s.quiz_id=_quiz_id AND s.needs_review),'[]'::jsonb);
END;
$$;
CREATE OR REPLACE FUNCTION public.approve_quiz_result(_quiz_id uuid,_user_id uuid,_marks jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v_id uuid; v_score numeric := 0; v_total numeric := 0; v_q record; v_clean jsonb := '{}'::jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT (public.is_quiz_owner(_quiz_id,auth.uid()) OR public.has_role(auth.uid(),'admin')) THEN RAISE EXCEPTION 'not allowed'; END IF;
 SELECT id INTO v_id FROM public.quiz_submissions WHERE quiz_id=_quiz_id AND user_id=_user_id FOR UPDATE;
 IF v_id IS NULL THEN RAISE EXCEPTION 'submission not found'; END IF;
 FOR v_q IN SELECT id,points FROM public.quiz_questions WHERE quiz_id=_quiz_id LOOP
  IF jsonb_typeof(_marks->v_q.id::text) IS DISTINCT FROM 'boolean' THEN RAISE EXCEPTION 'review all questions first'; END IF;
  v_total := v_total+v_q.points;
  v_clean := v_clean || jsonb_build_object(v_q.id::text,_marks->v_q.id::text);
  IF (_marks->>v_q.id::text)::boolean THEN v_score := v_score+v_q.points; END IF;
 END LOOP;
 UPDATE public.quiz_submissions SET score=v_score,total=v_total,marks=v_clean,needs_review=false WHERE id=v_id;
 DELETE FROM public.quiz_grading_drafts WHERE submission_id=v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.get_quiz_grading_drafts(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_quiz_grading_drafts(uuid) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.approve_quiz_result(uuid,uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.approve_quiz_result(uuid,uuid,jsonb) TO authenticated,service_role;
REVOKE ALL ON FUNCTION public.submit_quiz(uuid,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.submit_quiz(uuid,jsonb) TO authenticated,service_role;