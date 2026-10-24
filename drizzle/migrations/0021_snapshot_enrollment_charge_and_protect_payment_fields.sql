ALTER TABLE public.enrollment_forms ADD COLUMN expected_amount_cents bigint;
COMMENT ON COLUMN public.enrollment_forms.expected_amount_cents IS 'Server-owned course price snapshot in SAR minor units; paid_amount records actual receipts, never a checkout price.';
CREATE OR REPLACE FUNCTION public.set_enrollment_charge_snapshot() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE raw_price text; numeric_price text;
BEGIN
 IF TG_OP = 'INSERT' AND NEW.course_id IS NOT NULL THEN
  SELECT price INTO raw_price FROM public.courses WHERE id=NEW.course_id;
  numeric_price := translate(COALESCE(raw_price,''),'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫٬','01234567890123456789.,');
  numeric_price := btrim(regexp_replace(numeric_price,'[^0-9.,-]','','g'),'.');
  numeric_price := replace(numeric_price,',','');
  IF numeric_price ~ '^[0-9]+(\.[0-9]{1,2})?$' AND numeric_price::numeric > 0 AND numeric_price::numeric < 90000000000000 THEN
   NEW.expected_amount_cents := (numeric_price::numeric*100)::bigint;
  ELSE NEW.expected_amount_cents := NULL; END IF;
 ELSIF TG_OP = 'INSERT' THEN NEW.expected_amount_cents := NULL;
 ELSIF NEW.expected_amount_cents IS DISTINCT FROM OLD.expected_amount_cents AND OLD.expected_amount_cents IS NOT NULL THEN
  RAISE EXCEPTION 'charge snapshot is immutable';
 END IF;
 RETURN NEW;
END; $$;
CREATE TRIGGER enrollment_charge_snapshot BEFORE INSERT OR UPDATE OF expected_amount_cents ON public.enrollment_forms FOR EACH ROW EXECUTE FUNCTION public.set_enrollment_charge_snapshot();
DROP POLICY "Users can insert their own enrollment forms" ON public.enrollment_forms;
CREATE POLICY "Users can insert their own enrollment forms" ON public.enrollment_forms FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id AND (payment_status IS NULL OR payment_status='pending') AND paid_amount IS NULL AND webhook_received_at IS NULL AND tabby_payment_id IS NULL AND paymob_transaction_id IS NULL AND paymob_order_id IS NULL AND payment_provider IS NULL);
GRANT ALL ON public.enrollment_forms TO service_role;