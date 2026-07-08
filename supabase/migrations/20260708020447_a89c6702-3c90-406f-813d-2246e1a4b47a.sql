DROP POLICY IF EXISTS "Users can insert their own enrollment forms" ON public.enrollment_forms;

CREATE POLICY "Users can insert their own enrollment forms"
ON public.enrollment_forms
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id
  AND (payment_status IS NULL OR payment_status = 'pending')
  AND paid_amount IS NULL
  AND tabby_payment_id IS NULL
  AND tabby_status IS NULL
  AND webhook_received_at IS NULL
);