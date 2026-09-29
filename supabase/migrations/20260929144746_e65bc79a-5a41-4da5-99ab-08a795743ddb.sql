CREATE OR REPLACE FUNCTION public.reset_quiz_attempt(_quiz_id uuid, _user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.is_quiz_owner(_quiz_id, v_uid) OR public.has_role(v_uid, 'admin')) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  DELETE FROM public.quiz_submissions WHERE quiz_id = _quiz_id AND user_id = _user_id;
  DELETE FROM public.quiz_violations WHERE quiz_id = _quiz_id AND user_id = _user_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.reset_quiz_attempt(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reset_quiz_attempt(uuid, uuid) TO authenticated;