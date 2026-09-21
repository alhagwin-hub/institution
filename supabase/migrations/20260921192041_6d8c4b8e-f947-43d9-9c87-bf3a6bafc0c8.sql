CREATE TABLE public.profile_change_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  changed_by uuid,
  field_name text NOT NULL,
  old_value text,
  new_value text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profile_change_history TO authenticated;
GRANT ALL ON public.profile_change_history TO service_role;

ALTER TABLE public.profile_change_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view their own profile history"
ON public.profile_change_history
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Admins view all profile history"
ON public.profile_change_history
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX profile_change_history_user_created_idx
ON public.profile_change_history (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.log_profile_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_field text;
  v_old text;
  v_new text;
BEGIN
  FOREACH v_field IN ARRAY ARRAY[
    'full_name_ar', 'full_name_en', 'phone', 'gender', 'national_id',
    'nationality', 'date_of_birth', 'education_level', 'user_type'
  ] LOOP
    v_old := to_jsonb(OLD) ->> v_field;
    v_new := to_jsonb(NEW) ->> v_field;
    IF v_old IS DISTINCT FROM v_new THEN
      INSERT INTO public.profile_change_history (user_id, changed_by, field_name, old_value, new_value)
      VALUES (NEW.user_id, auth.uid(), v_field, v_old, v_new);
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.log_profile_changes() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.log_profile_changes() TO service_role;

CREATE TRIGGER profiles_log_changes
AFTER UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.log_profile_changes();