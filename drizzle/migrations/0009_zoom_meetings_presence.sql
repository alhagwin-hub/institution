CREATE TABLE public.zoom_meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  trainer_id uuid NOT NULL,
  meeting_id text NOT NULL,
  meeting_uuid text,
  topic text,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);
GRANT SELECT ON public.zoom_meetings TO authenticated;
GRANT ALL ON public.zoom_meetings TO service_role;
ALTER TABLE public.zoom_meetings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trainer or admin reads meetings" ON public.zoom_meetings FOR SELECT TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()) OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.zoom_presence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_row_id uuid NOT NULL REFERENCES public.zoom_meetings(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'student',
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  total_seconds integer NOT NULL DEFAULT 0,
  UNIQUE (meeting_row_id, user_id)
);
GRANT SELECT ON public.zoom_presence TO authenticated;
GRANT ALL ON public.zoom_presence TO service_role;
ALTER TABLE public.zoom_presence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trainer admin or self reads presence" ON public.zoom_presence FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR EXISTS (
    SELECT 1 FROM public.zoom_meetings m WHERE m.id = meeting_row_id AND public.is_section_trainer(m.section_id, auth.uid())));

CREATE OR REPLACE FUNCTION public.zoom_heartbeat(_meeting_row_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _uid uuid := auth.uid(); _sec uuid; _trainer uuid; _ended timestamptz; _name text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  SELECT section_id, trainer_id, ended_at INTO _sec, _trainer, _ended FROM zoom_meetings WHERE id = _meeting_row_id;
  IF _sec IS NULL OR _ended IS NOT NULL THEN RETURN; END IF;
  IF NOT (is_student_in_section(_sec, _uid) OR _trainer = _uid OR is_section_trainer(_sec, _uid) OR has_role(_uid, 'admin')) THEN
    RAISE EXCEPTION 'not allowed';
  END IF;
  SELECT COALESCE(NULLIF(full_name_ar, ''), full_name) INTO _name FROM profiles WHERE user_id = _uid;
  INSERT INTO zoom_presence (meeting_row_id, user_id, full_name, role)
  VALUES (_meeting_row_id, _uid, _name, CASE WHEN _trainer = _uid THEN 'trainer' ELSE 'student' END)
  ON CONFLICT (meeting_row_id, user_id) DO UPDATE SET
    total_seconds = zoom_presence.total_seconds + CASE
      WHEN now() - zoom_presence.last_seen_at <= interval '120 seconds'
      THEN EXTRACT(EPOCH FROM now() - zoom_presence.last_seen_at)::int ELSE 0 END,
    last_seen_at = now();
END $$;
GRANT EXECUTE ON FUNCTION public.zoom_heartbeat(uuid) TO authenticated;