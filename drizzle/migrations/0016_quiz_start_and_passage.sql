ALTER TABLE public.quizzes ADD COLUMN IF NOT EXISTS starts_at timestamptz;
ALTER TABLE public.quiz_questions DROP CONSTRAINT quiz_questions_type_check;
ALTER TABLE public.quiz_questions ADD CONSTRAINT quiz_questions_type_check CHECK (question_type = ANY (ARRAY['mcq','true_false','short_answer','essay','passage']));
CREATE OR REPLACE FUNCTION public.get_quiz_questions_for_student(_quiz_id uuid)
 RETURNS TABLE(id uuid, question text, options jsonb, points integer, sort_order integer, media_url text, media_kind text, question_type text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT q.id, q.question, q.options, q.points, q.sort_order, q.media_url, q.media_kind, q.question_type
  FROM public.quiz_questions q
  WHERE q.quiz_id = _quiz_id
    AND public.is_quiz_assigned(_quiz_id, auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.quizzes z WHERE z.id = _quiz_id AND z.starts_at IS NOT NULL AND z.starts_at > now())
  ORDER BY q.sort_order, q.created_at
$function$;