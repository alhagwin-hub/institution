ALTER TABLE public.course_sections ADD COLUMN IF NOT EXISTS meet_url text;

CREATE OR REPLACE FUNCTION public.join_meet(_section_id uuid)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _url text; _trainer uuid; _name text; _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT meet_url, trainer_id INTO _url, _trainer FROM course_sections WHERE id = _section_id;
  IF _url IS NULL OR _url = '' THEN RAISE EXCEPTION 'no meeting link'; END IF;
  IF NOT (is_student_in_section(_section_id, _uid) OR _trainer = _uid OR has_role(_uid,'admin')) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  IF _trainer IS DISTINCT FROM _uid AND NOT EXISTS (
    SELECT 1 FROM live_attendance WHERE user_id = _uid AND section_id = _section_id
      AND (joined_at AT TIME ZONE 'Asia/Riyadh')::date = (now() AT TIME ZONE 'Asia/Riyadh')::date
  ) THEN
    SELECT COALESCE(NULLIF(full_name_ar,''), full_name) INTO _name FROM profiles WHERE user_id = _uid;
    INSERT INTO live_attendance(room_name, section_id, host_trainer_id, user_id, full_name, role)
    VALUES ('meet-' || _section_id, _section_id, _trainer, _uid, _name, 'student');
  END IF;
  RETURN _url;
END $$;
REVOKE EXECUTE ON FUNCTION public.join_meet(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.join_meet(uuid) TO authenticated;