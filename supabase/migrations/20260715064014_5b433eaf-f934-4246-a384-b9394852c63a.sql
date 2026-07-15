DROP TABLE IF EXISTS public.tabby_settings;

DROP POLICY IF EXISTS "Users can insert their own enrollment forms" ON public.enrollment_forms;

ALTER TABLE public.enrollment_forms DROP COLUMN IF EXISTS tabby_status;
ALTER TABLE public.enrollment_forms DROP COLUMN IF EXISTS tabby_payment_id;
ALTER TABLE public.enrollment_forms DROP COLUMN IF EXISTS tabby_checkout_id;

CREATE POLICY "Users can insert their own enrollment forms"
ON public.enrollment_forms
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND (payment_status IS NULL OR payment_status = 'pending')
  AND paid_amount IS NULL
  AND webhook_received_at IS NULL
);