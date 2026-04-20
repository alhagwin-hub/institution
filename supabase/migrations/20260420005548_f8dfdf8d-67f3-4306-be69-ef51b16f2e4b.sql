ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS user_type TEXT;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, phone, gender, enrolled_course_id, enrolled_course_title, user_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    NULLIF(NEW.raw_user_meta_data->>'gender', ''),
    NULLIF(NEW.raw_user_meta_data->>'enrolled_course_id', '')::uuid,
    NULLIF(NEW.raw_user_meta_data->>'enrolled_course_title', ''),
    NULLIF(NEW.raw_user_meta_data->>'user_type', '')
  );
  RETURN NEW;
END;
$function$;