-- Allow trainers and admins to create admin notifications (e.g. "grading finished").
-- Students/anon cannot insert; new notifications are always unread.
CREATE POLICY "Trainers and admins can create admin notifications"
ON public.admin_notifications
FOR INSERT
TO authenticated
WITH CHECK (
  (public.has_role(auth.uid(), 'trainer') OR public.has_role(auth.uid(), 'admin'))
  AND is_read = false
);