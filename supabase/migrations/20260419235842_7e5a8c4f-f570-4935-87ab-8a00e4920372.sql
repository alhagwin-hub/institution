-- Table to manage which courses appear in the home interactive selector
CREATE TABLE public.home_selector_items (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id uuid REFERENCES public.courses(id) ON DELETE CASCADE,
  custom_image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.home_selector_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read home_selector_items"
  ON public.home_selector_items FOR SELECT USING (true);

CREATE POLICY "Anyone can insert home_selector_items"
  ON public.home_selector_items FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update home_selector_items"
  ON public.home_selector_items FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete home_selector_items"
  ON public.home_selector_items FOR DELETE USING (true);

CREATE TRIGGER set_updated_at_home_selector_items
  BEFORE UPDATE ON public.home_selector_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();