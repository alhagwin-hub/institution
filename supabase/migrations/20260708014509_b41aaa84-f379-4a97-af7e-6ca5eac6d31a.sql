-- Explicit admin UPDATE/DELETE policies for enrollment_forms
CREATE POLICY "Admins can update enrollment forms"
ON public.enrollment_forms
FOR UPDATE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete enrollment forms"
ON public.enrollment_forms
FOR DELETE
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Explicit public read policy for the public course-images bucket
CREATE POLICY "Public can view course images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'course-images');