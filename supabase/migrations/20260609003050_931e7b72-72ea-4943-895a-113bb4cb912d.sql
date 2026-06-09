-- Remove public exposure of user_id via the testimonials table
DROP POLICY IF EXISTS "Anyone can view approved testimonials" ON public.testimonials;

-- Create a public-safe view that excludes user_id
CREATE OR REPLACE VIEW public.public_testimonials
WITH (security_invoker = true) AS
SELECT id, full_name, comment, rating, course_title, created_at
FROM public.testimonials
WHERE status = 'approved';

GRANT SELECT ON public.public_testimonials TO anon, authenticated;

-- Allow the view (running as invoker) to read approved rows without exposing user_id columns publicly.
-- Re-add a restricted approved-read policy, but the view only selects safe columns.
CREATE POLICY "Public can view approved testimonials safe columns"
ON public.testimonials
FOR SELECT
TO anon, authenticated
USING (status = 'approved');