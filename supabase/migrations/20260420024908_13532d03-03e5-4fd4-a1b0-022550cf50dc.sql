
-- 1. Create app_role enum
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- 2. Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 3. Security definer function to check roles (avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- 4. RLS policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Fix existing function search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- =====================================================
-- 6. Lock down ADMIN-MANAGED tables (categories, courses, site_settings, home_selector_items, about_stack_images)
-- =====================================================

-- categories
DROP POLICY IF EXISTS "Anyone can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can update categories" ON public.categories;
DROP POLICY IF EXISTS "Anyone can delete categories" ON public.categories;
CREATE POLICY "Admins can insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update categories" ON public.categories FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete categories" ON public.categories FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- courses
DROP POLICY IF EXISTS "Anyone can insert courses" ON public.courses;
DROP POLICY IF EXISTS "Anyone can update courses" ON public.courses;
DROP POLICY IF EXISTS "Anyone can delete courses" ON public.courses;
CREATE POLICY "Admins can insert courses" ON public.courses FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update courses" ON public.courses FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete courses" ON public.courses FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- site_settings
DROP POLICY IF EXISTS "Anyone can upsert site_settings" ON public.site_settings;
DROP POLICY IF EXISTS "Anyone can update site_settings" ON public.site_settings;
CREATE POLICY "Admins can insert site_settings" ON public.site_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update site_settings" ON public.site_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete site_settings" ON public.site_settings FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- home_selector_items
DROP POLICY IF EXISTS "Anyone can insert home_selector_items" ON public.home_selector_items;
DROP POLICY IF EXISTS "Anyone can update home_selector_items" ON public.home_selector_items;
DROP POLICY IF EXISTS "Anyone can delete home_selector_items" ON public.home_selector_items;
CREATE POLICY "Admins can insert home_selector_items" ON public.home_selector_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update home_selector_items" ON public.home_selector_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete home_selector_items" ON public.home_selector_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- about_stack_images
DROP POLICY IF EXISTS "Anyone can insert about_stack_images" ON public.about_stack_images;
DROP POLICY IF EXISTS "Anyone can update about_stack_images" ON public.about_stack_images;
DROP POLICY IF EXISTS "Anyone can delete about_stack_images" ON public.about_stack_images;
CREATE POLICY "Admins can insert about_stack_images" ON public.about_stack_images FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update about_stack_images" ON public.about_stack_images FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete about_stack_images" ON public.about_stack_images FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- 7. Lock down course_interests (sensitive PII)
-- =====================================================
DROP POLICY IF EXISTS "Anon can view all course interests" ON public.course_interests;
DROP POLICY IF EXISTS "Anon can update course interests" ON public.course_interests;
DROP POLICY IF EXISTS "Anon can delete course interests" ON public.course_interests;
CREATE POLICY "Admins can view all course interests" ON public.course_interests FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update course interests" ON public.course_interests FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete course interests" ON public.course_interests FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- 8. Lock down testimonials moderation (admins moderate, users own theirs)
-- =====================================================
DROP POLICY IF EXISTS "Anon can view all testimonials" ON public.testimonials;
DROP POLICY IF EXISTS "Anon can update testimonials" ON public.testimonials;
DROP POLICY IF EXISTS "Anon can delete testimonials" ON public.testimonials;
CREATE POLICY "Admins can view all testimonials" ON public.testimonials FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update testimonials" ON public.testimonials FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete testimonials" ON public.testimonials FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- 9. Lock down storage.objects for course-images bucket
-- =====================================================
DROP POLICY IF EXISTS "Anyone can upload to course-images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can update course-images" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can delete course-images" ON storage.objects;
DROP POLICY IF EXISTS "Public read course-images" ON storage.objects;

CREATE POLICY "Public can read course-images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'course-images');

CREATE POLICY "Admins can upload course-images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update course-images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete course-images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'course-images' AND public.has_role(auth.uid(), 'admin'));
