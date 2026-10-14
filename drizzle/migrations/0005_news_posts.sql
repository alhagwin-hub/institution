CREATE TABLE public.news_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('community-service','free-courses','community-partnership','awareness-events','competitions')),
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  image_url text,
  event_date date,
  is_published boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_posts TO authenticated;
GRANT ALL ON public.news_posts TO service_role;
ALTER TABLE public.news_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads published news" ON public.news_posts FOR SELECT TO anon, authenticated USING (is_published);
CREATE POLICY "Marketing/admin read all news" ON public.news_posts FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Marketing/admin insert news" ON public.news_posts FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Marketing/admin update news" ON public.news_posts FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Marketing/admin delete news" ON public.news_posts FOR DELETE TO authenticated USING (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER news_posts_updated BEFORE UPDATE ON public.news_posts FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE POLICY "Marketing/admin upload news images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='news-images' AND (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin')));
CREATE POLICY "Marketing/admin delete news images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id='news-images' AND (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin')));