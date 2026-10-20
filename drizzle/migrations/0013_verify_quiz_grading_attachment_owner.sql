CREATE OR REPLACE FUNCTION public.quiz_grading_attachment_owned(_path text, _owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT auth.role() = 'service_role' AND EXISTS (
    SELECT 1 FROM storage.objects o
    WHERE o.bucket_id = 'task-media'
      AND o.name = _path
      AND (o.owner = _owner_id OR o.owner_id = _owner_id::text)
  );
$$;
REVOKE ALL ON FUNCTION public.quiz_grading_attachment_owned(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.quiz_grading_attachment_owned(text, uuid) TO authenticated, service_role;