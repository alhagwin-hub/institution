
CREATE TABLE public.tabby_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id = true),
  merchant_code TEXT,
  public_key TEXT,
  secret_key TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tabby_settings TO authenticated;
GRANT ALL ON public.tabby_settings TO service_role;

ALTER TABLE public.tabby_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view tabby settings"
  ON public.tabby_settings FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert tabby settings"
  ON public.tabby_settings FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update tabby settings"
  ON public.tabby_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.tabby_settings (id) VALUES (true) ON CONFLICT DO NOTHING;
