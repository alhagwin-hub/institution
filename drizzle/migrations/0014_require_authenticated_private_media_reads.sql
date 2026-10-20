CREATE POLICY "Private media signatures require ownership or staff"
ON storage.objects AS RESTRICTIVE FOR SELECT TO authenticated
USING (
  bucket_id NOT IN ('lecture-recordings', 'task-media')
  OR NOT storage.allow_any_operation(ARRAY['object.sign', 'object.sign_many', 'render.image_sign'])
  OR public.has_role(auth.uid(), 'admin')
  OR (bucket_id = 'lecture-recordings' AND (storage.foldername(name))[1] = auth.uid()::text)
  OR (bucket_id = 'task-media' AND (owner = auth.uid() OR owner_id = auth.uid()::text))
);