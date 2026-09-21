REVOKE UPDATE ON public.notification_recipients FROM authenticated;
GRANT UPDATE (read_at) ON public.notification_recipients TO authenticated;