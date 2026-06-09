-- Use an invoker view so caller RLS applies
CREATE OR REPLACE VIEW public.public_testimonials
WITH (security_invoker = true) AS
SELECT id, full_name, comment, rating, course_title, created_at
FROM public.testimonials
WHERE status = 'approved';

GRANT SELECT ON public.public_testimonials TO anon, authenticated;

-- Allow approved rows to be read, but restrict columns via column-level grants
CREATE POLICY "Public can view approved testimonials"
ON public.testimonials
FOR SELECT
TO anon, authenticated
USING (status = 'approved');

-- Remove broad anon column access and grant only safe columns (no user_id)
REVOKE SELECT ON public.testimonials FROM anon;
GRANT SELECT (id, full_name, comment, rating, course_title, created_at, status)
ON public.testimonials TO anon;