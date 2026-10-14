CREATE TABLE public.news_categories (
  id text PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'Newspaper',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_categories TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_categories TO authenticated;
GRANT ALL ON public.news_categories TO service_role;
ALTER TABLE public.news_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads news categories" ON public.news_categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Marketing/admin manage news categories" ON public.news_categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
CREATE TRIGGER news_categories_updated BEFORE UPDATE ON public.news_categories FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
INSERT INTO public.news_categories (id,title,description,icon,sort_order) VALUES
('community-service','خدمة مجتمعية','مبادرات يقدّمها المعهد لخدمة المجتمع المحلي وأفراده.','HeartHandshake',1),
('free-courses','دورات مجانية','دورات تدريبية مجانية لتمكين أفراد المجتمع وتطوير مهاراتهم.','GraduationCap',2),
('community-partnership','شراكة مجتمعية','شراكات مع الجهات والمؤسسات لخدمة المجتمع والتنمية.','Handshake',3),
('awareness-events','فعاليات توعوية','فعاليات وحملات توعوية في مختلف المجالات.','Megaphone',4),
('competitions','مسابقات تشجيعية','مسابقات تحفّز المتدربين وتكرّم المتميزين منهم.','Trophy',5);
ALTER TABLE public.news_posts DROP CONSTRAINT news_posts_category_check;

CREATE TABLE public.news_page_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hero_title text NOT NULL DEFAULT 'الأخبار',
  hero_subtitle text NOT NULL DEFAULT 'المسؤولية المجتمعية لمعهد بناء المستقبل المشرق',
  section_title text NOT NULL DEFAULT 'المسؤولية المجتمعية',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.news_page_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.news_page_settings TO authenticated;
GRANT ALL ON public.news_page_settings TO service_role;
ALTER TABLE public.news_page_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads news page settings" ON public.news_page_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Marketing/admin edit news page settings" ON public.news_page_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'marketing') OR public.has_role(auth.uid(),'admin'));
INSERT INTO public.news_page_settings (id) VALUES (1);