ALTER TABLE public.enrollment_forms
  ADD COLUMN IF NOT EXISTS paymob_transaction_id text,
  ADD COLUMN IF NOT EXISTS paymob_order_id text,
  ADD COLUMN IF NOT EXISTS payment_provider text;

CREATE UNIQUE INDEX IF NOT EXISTS enrollment_forms_paymob_transaction_id_uidx
  ON public.enrollment_forms (paymob_transaction_id)
  WHERE paymob_transaction_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS enrollment_forms_paymob_order_id_idx
  ON public.enrollment_forms (paymob_order_id)
  WHERE paymob_order_id IS NOT NULL;