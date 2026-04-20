-- Auto-update user_type to 'student' when user expresses interest in a course
CREATE OR REPLACE FUNCTION public.mark_user_as_student()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.profiles
  SET user_type = 'student',
      enrolled_course_id = COALESCE(enrolled_course_id, NEW.course_id),
      updated_at = now()
  WHERE user_id = NEW.user_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_mark_user_student ON public.course_interests;
CREATE TRIGGER trg_mark_user_student
AFTER INSERT ON public.course_interests
FOR EACH ROW
EXECUTE FUNCTION public.mark_user_as_student();

-- Allow admins to view all profiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Backfill: anyone with an existing course interest is a student
UPDATE public.profiles p
SET user_type = 'student'
WHERE EXISTS (SELECT 1 FROM public.course_interests ci WHERE ci.user_id = p.user_id)
  AND (p.user_type IS NULL OR p.user_type <> 'student');

-- Default existing nulls to 'visitor'
UPDATE public.profiles SET user_type = 'visitor' WHERE user_type IS NULL;