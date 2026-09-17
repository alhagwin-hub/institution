CREATE POLICY "auth read task media" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'task-media');
CREATE POLICY "auth upload task media" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'task-media' AND owner = auth.uid());
CREATE POLICY "auth update own task media" ON storage.objects
  FOR UPDATE TO authenticated USING (bucket_id = 'task-media' AND owner = auth.uid());
CREATE POLICY "auth delete own task media" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'task-media' AND owner = auth.uid());