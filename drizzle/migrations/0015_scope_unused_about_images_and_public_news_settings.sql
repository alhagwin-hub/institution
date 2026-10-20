ALTER POLICY "Anyone reads news page settings" ON public.news_page_settings USING (id = 1);
DROP POLICY "Anyone can read about_stack_images" ON public.about_stack_images;
CREATE POLICY "Admins can read about_stack_images" ON public.about_stack_images FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));