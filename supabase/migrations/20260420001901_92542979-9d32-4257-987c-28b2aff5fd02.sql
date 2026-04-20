CREATE TABLE public.about_stack_images (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  image_url TEXT NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.about_stack_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read about_stack_images"
ON public.about_stack_images FOR SELECT USING (true);

CREATE POLICY "Anyone can insert about_stack_images"
ON public.about_stack_images FOR INSERT WITH CHECK (true);

CREATE POLICY "Anyone can update about_stack_images"
ON public.about_stack_images FOR UPDATE USING (true);

CREATE POLICY "Anyone can delete about_stack_images"
ON public.about_stack_images FOR DELETE USING (true);

CREATE TRIGGER set_updated_at_about_stack_images
BEFORE UPDATE ON public.about_stack_images
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();