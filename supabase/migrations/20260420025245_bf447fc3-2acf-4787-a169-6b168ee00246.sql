
-- Remove leftover permissive policies from earlier setup
DROP POLICY IF EXISTS "Anyone can upload course images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update course images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete course images" ON storage.objects;
DROP POLICY IF EXISTS "Public read course images" ON storage.objects;

-- Remove the broad SELECT that allows listing all files in the bucket.
-- Public buckets still serve files via direct URL without this policy.
DROP POLICY IF EXISTS "Public can read course-images" ON storage.objects;
