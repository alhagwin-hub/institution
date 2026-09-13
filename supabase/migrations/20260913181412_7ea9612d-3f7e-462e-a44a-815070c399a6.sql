
-- Trainer can add/remove students in their own sections
CREATE POLICY "Trainers add students to their sections"
ON public.section_students FOR INSERT TO authenticated
WITH CHECK (public.is_section_trainer(section_id, auth.uid()));

CREATE POLICY "Trainers remove students from their sections"
ON public.section_students FOR DELETE TO authenticated
USING (public.is_section_trainer(section_id, auth.uid()));

-- Trainer can view profiles of users who expressed interest in a course they teach
CREATE OR REPLACE FUNCTION public.is_interested_in_trainer_course(_user_id uuid, _trainer_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.course_interests ci
    JOIN public.course_sections s ON s.course_id = ci.course_id
    WHERE ci.user_id = _user_id AND s.trainer_id = _trainer_id
  )
$$;

CREATE POLICY "Trainers view interested students profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_interested_in_trainer_course(user_id, auth.uid()));

-- Student can view their section trainer's profile (name/contact)
CREATE OR REPLACE FUNCTION public.is_my_trainer(_profile_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.section_students ss
    JOIN public.course_sections s ON s.id = ss.section_id
    WHERE ss.user_id = auth.uid() AND s.trainer_id = _profile_user_id
  )
$$;

CREATE POLICY "Students view their trainers profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_my_trainer(user_id));
