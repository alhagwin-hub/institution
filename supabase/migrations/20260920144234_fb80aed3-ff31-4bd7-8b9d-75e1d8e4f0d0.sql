DROP VIEW IF EXISTS public.public_course_sessions;

-- Public visitors may read schedule metadata but never the live-class link (location)
CREATE POLICY "Public can view session metadata"
ON public.course_sessions FOR SELECT TO anon
USING (true);

REVOKE SELECT ON public.course_sessions FROM anon;
GRANT SELECT (id, course_id, section_id, title, session_date, start_time, end_time, sort_order)
ON public.course_sessions TO anon;