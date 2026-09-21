CREATE OR REPLACE FUNCTION public.can_view_notification(_notification_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.id = _notification_id AND n.sender_id = _user_id
  ) OR EXISTS (
    SELECT 1 FROM public.notification_recipients nr
    WHERE nr.notification_id = _notification_id AND nr.recipient_id = _user_id
  )
$$;
REVOKE ALL ON FUNCTION public.can_view_notification(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_view_notification(uuid, uuid) TO authenticated, service_role;

DROP POLICY "Senders view sent notifications" ON public.notifications;
DROP POLICY "Recipients view notification content" ON public.notifications;
CREATE POLICY "Users view accessible notifications" ON public.notifications
  FOR SELECT TO authenticated
  USING (public.can_view_notification(id, auth.uid()));

DROP POLICY "Senders view delivery rows" ON public.notification_recipients;
CREATE POLICY "Senders view delivery rows" ON public.notification_recipients
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.notifications n
    WHERE n.id = notification_id AND n.sender_id = auth.uid()
  ));