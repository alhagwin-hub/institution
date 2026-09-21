CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  sender_role text NOT NULL CHECK (sender_role IN ('admin', 'trainer', 'student')),
  kind text NOT NULL DEFAULT 'general' CHECK (kind IN ('general', 'announcement', 'issue', 'academic', 'payment', 'technical', 'other')),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  section_id uuid REFERENCES public.course_sections(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Senders view sent notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (sender_id = auth.uid());
CREATE TABLE public.notification_recipients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
  recipient_id uuid NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, recipient_id)
);
GRANT SELECT, UPDATE ON public.notification_recipients TO authenticated;
GRANT ALL ON public.notification_recipients TO service_role;
ALTER TABLE public.notification_recipients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Recipients view own delivery rows" ON public.notification_recipients
  FOR SELECT TO authenticated
  USING (recipient_id = auth.uid());
CREATE POLICY "Senders view delivery rows" ON public.notification_recipients
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.id = notification_id AND n.sender_id = auth.uid()
  ));
CREATE POLICY "Recipients mark own notifications read" ON public.notification_recipients
  FOR UPDATE TO authenticated
  USING (recipient_id = auth.uid())
  WITH CHECK (recipient_id = auth.uid());

CREATE POLICY "Recipients view notification content" ON public.notifications
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.notification_recipients nr
    WHERE nr.notification_id = notifications.id AND nr.recipient_id = auth.uid()
  ));

CREATE INDEX idx_notifications_sender_created ON public.notifications(sender_id, created_at DESC);
CREATE INDEX idx_notification_recipients_recipient_created ON public.notification_recipients(recipient_id, created_at DESC);
CREATE INDEX idx_notification_recipients_unread ON public.notification_recipients(recipient_id, created_at DESC) WHERE read_at IS NULL;

CREATE TRIGGER notifications_set_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER notification_recipients_set_updated_at
  BEFORE UPDATE ON public.notification_recipients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.send_notification(
  _recipient_id uuid,
  _title text,
  _body text,
  _kind text DEFAULT 'general',
  _section_id uuid DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_sender_role text;
  v_notification_id uuid;
  v_title text := btrim(COALESCE(_title, ''));
  v_body text := btrim(COALESCE(_body, ''));
BEGIN
  IF v_sender IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF _recipient_id IS NULL OR _recipient_id = v_sender THEN RAISE EXCEPTION 'invalid recipient'; END IF;
  IF char_length(v_title) NOT BETWEEN 1 AND 120 OR char_length(v_body) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'invalid notification content';
  END IF;
  IF _kind NOT IN ('general', 'announcement', 'issue', 'academic', 'payment', 'technical', 'other') THEN
    RAISE EXCEPTION 'invalid notification kind';
  END IF;

  IF public.has_role(v_sender, 'admin') THEN
    v_sender_role := 'admin';
  ELSIF public.has_role(v_sender, 'trainer') THEN
    IF NOT public.is_trainer_of_student(_recipient_id, v_sender) THEN
      RAISE EXCEPTION 'recipient is not your student';
    END IF;
    IF _section_id IS NOT NULL AND NOT (
      public.is_section_trainer(_section_id, v_sender)
      AND public.is_student_in_section(_section_id, _recipient_id)
    ) THEN
      RAISE EXCEPTION 'invalid section recipient';
    END IF;
    v_sender_role := 'trainer';
  ELSE
    IF NOT public.is_my_trainer(_recipient_id) THEN
      RAISE EXCEPTION 'recipient is not your trainer';
    END IF;
    IF _kind NOT IN ('issue', 'technical', 'academic', 'payment', 'other') THEN
      RAISE EXCEPTION 'students can only send issue messages';
    END IF;
    v_sender_role := 'student';
  END IF;

  INSERT INTO public.notifications (sender_id, sender_role, kind, title, body, section_id)
  VALUES (v_sender, v_sender_role, _kind, v_title, v_body, _section_id)
  RETURNING id INTO v_notification_id;

  INSERT INTO public.notification_recipients (notification_id, recipient_id)
  VALUES (v_notification_id, _recipient_id);

  RETURN v_notification_id;
END;
$$;
REVOKE ALL ON FUNCTION public.send_notification(uuid, text, text, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_notification(uuid, text, text, text, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.send_section_notification(
  _section_id uuid,
  _title text,
  _body text,
  _kind text DEFAULT 'announcement'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_notification_id uuid;
  v_count integer;
  v_title text := btrim(COALESCE(_title, ''));
  v_body text := btrim(COALESCE(_body, ''));
BEGIN
  IF v_sender IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF NOT (public.has_role(v_sender, 'admin') OR public.is_section_trainer(_section_id, v_sender)) THEN
    RAISE EXCEPTION 'section not available';
  END IF;
  IF char_length(v_title) NOT BETWEEN 1 AND 120 OR char_length(v_body) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'invalid notification content';
  END IF;
  IF _kind NOT IN ('general', 'announcement', 'academic', 'other') THEN
    RAISE EXCEPTION 'invalid notification kind';
  END IF;

  INSERT INTO public.notifications (sender_id, sender_role, kind, title, body, section_id)
  VALUES (v_sender, CASE WHEN public.has_role(v_sender, 'admin') THEN 'admin' ELSE 'trainer' END, _kind, v_title, v_body, _section_id)
  RETURNING id INTO v_notification_id;

  INSERT INTO public.notification_recipients (notification_id, recipient_id)
  SELECT v_notification_id, ss.user_id
  FROM public.section_students ss
  WHERE ss.section_id = _section_id
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    DELETE FROM public.notifications WHERE id = v_notification_id;
    RAISE EXCEPTION 'section has no students';
  END IF;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.send_section_notification(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_section_notification(uuid, text, text, text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.send_admin_notification(
  _audience text,
  _recipient_id uuid,
  _title text,
  _body text,
  _kind text DEFAULT 'general'
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sender uuid := auth.uid();
  v_notification_id uuid;
  v_count integer;
  v_title text := btrim(COALESCE(_title, ''));
  v_body text := btrim(COALESCE(_body, ''));
BEGIN
  IF v_sender IS NULL OR NOT public.has_role(v_sender, 'admin') THEN RAISE EXCEPTION 'admin only'; END IF;
  IF _audience NOT IN ('all', 'trainers', 'students', 'individual') THEN RAISE EXCEPTION 'invalid audience'; END IF;
  IF _audience = 'individual' AND _recipient_id IS NULL THEN RAISE EXCEPTION 'recipient required'; END IF;
  IF char_length(v_title) NOT BETWEEN 1 AND 120 OR char_length(v_body) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'invalid notification content';
  END IF;
  IF _kind NOT IN ('general', 'announcement', 'academic', 'payment', 'technical', 'other') THEN
    RAISE EXCEPTION 'invalid notification kind';
  END IF;

  INSERT INTO public.notifications (sender_id, sender_role, kind, title, body)
  VALUES (v_sender, 'admin', _kind, v_title, v_body)
  RETURNING id INTO v_notification_id;

  IF _audience = 'individual' THEN
    INSERT INTO public.notification_recipients (notification_id, recipient_id)
    SELECT v_notification_id, p.user_id FROM public.profiles p
    WHERE p.user_id = _recipient_id AND p.user_id <> v_sender;
  ELSIF _audience = 'trainers' THEN
    INSERT INTO public.notification_recipients (notification_id, recipient_id)
    SELECT DISTINCT v_notification_id, ur.user_id FROM public.user_roles ur
    WHERE ur.role = 'trainer' AND ur.user_id <> v_sender;
  ELSIF _audience = 'students' THEN
    INSERT INTO public.notification_recipients (notification_id, recipient_id)
    SELECT DISTINCT v_notification_id, p.user_id FROM public.profiles p
    WHERE p.user_type = 'student' AND p.user_id <> v_sender;
  ELSE
    INSERT INTO public.notification_recipients (notification_id, recipient_id)
    SELECT DISTINCT v_notification_id, p.user_id FROM public.profiles p
    WHERE p.user_id <> v_sender;
  END IF;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count = 0 THEN
    DELETE FROM public.notifications WHERE id = v_notification_id;
    RAISE EXCEPTION 'no recipients found';
  END IF;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.send_admin_notification(text, uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_admin_notification(text, uuid, text, text, text) TO authenticated, service_role;

ALTER PUBLICATION supabase_realtime ADD TABLE public.notification_recipients;