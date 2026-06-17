DROP POLICY IF EXISTS "Users can update their own testimonials" ON public.testimonials;
CREATE POLICY "Users can update their own testimonials"
ON public.testimonials
FOR UPDATE
USING ((auth.uid() = user_id) AND (status = 'pending'::text))
WITH CHECK ((auth.uid() = user_id) AND (status = 'pending'::text));

DELETE FROM public.site_settings WHERE key = 'admin_password_hint';