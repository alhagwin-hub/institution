ALTER TABLE public.enrollment_forms
  ADD COLUMN diploma_form_accepted_at timestamptz;

COMMENT ON COLUMN public.enrollment_forms.diploma_form_accepted_at IS
  'Time the trainee acknowledged and accepted the diploma registration form; required before diploma checkout.';