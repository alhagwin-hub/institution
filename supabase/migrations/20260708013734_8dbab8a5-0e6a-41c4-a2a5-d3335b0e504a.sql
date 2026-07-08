ALTER TABLE public.enrollment_forms
  ADD COLUMN IF NOT EXISTS tabby_status text,
  ADD COLUMN IF NOT EXISTS webhook_received_at timestamptz;