
CREATE POLICY "Admins can list course-images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'));
