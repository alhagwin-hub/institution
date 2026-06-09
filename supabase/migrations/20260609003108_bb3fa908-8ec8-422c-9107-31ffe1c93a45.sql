-- Remove the policy that still exposed user_id when querying the table directly
DROP POLICY IF EXISTS "Public can view approved testimonials safe columns" ON public.testimonials;

-- Recreate the view as a definer view so it can read approved rows
-- while the public cannot reach the table (and its user_id) directly.
CREATE OR REPLACE VIEW public.public_testimonials
WITH (security_invoker = false) AS
SELECT id, full_name, comment, rating, course_title, created_at
FROM public.testimonials
WHERE status = 'approved';

GRANT SELECT ON public.public_testimonials TO anon, authenticated;