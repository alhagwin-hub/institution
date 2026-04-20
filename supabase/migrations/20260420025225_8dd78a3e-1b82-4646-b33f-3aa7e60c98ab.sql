
-- Drop broad public listing policies if they exist
DROP POLICY IF EXISTS "Public bucket listing" ON storage.objects;
DROP POLICY IF EXISTS "Public Access" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access" ON storage.objects;
DROP POLICY IF EXISTS "Public read access" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can read objects" ON storage.objects;
DROP POLICY IF EXISTS "Give users access to own folder" ON storage.objects;
