DROP POLICY IF EXISTS "Anyone can read site_settings" ON public.site_settings;

CREATE POLICY "Public can read public site settings"
ON public.site_settings
FOR SELECT
TO anon, authenticated
USING (
  key IN (
    'site_name',
    'site_tagline',
    'institute_address',
    'institute_email',
    'institute_phone',
    'institute_whatsapp',
    'institute_instagram',
    'institute_twitter',
    'institute_hours',
    'institute_logo_url',
    'hero_image_1',
    'hero_image_2',
    'theme_primary_color'
  )
);

CREATE POLICY "Admins can read all site settings"
ON public.site_settings
FOR SELECT
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));