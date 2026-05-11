ALTER TABLE public.enrollment_forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can insert enrollment forms" ON public.enrollment_forms FOR INSERT TO public WITH CHECK (true);
CREATE POLICY "Admins can view all enrollment forms" ON public.enrollment_forms FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role))