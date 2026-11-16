CREATE TABLE public.content_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.content_folders(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX content_folders_section_idx ON public.content_folders(section_id, parent_id);

CREATE TABLE public.content_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  folder_id uuid REFERENCES public.content_folders(id) ON DELETE CASCADE,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 255),
  file_path text,
  link_url text CHECK (link_url IS NULL OR link_url ~* '^https://'),
  size_bytes bigint,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((file_path IS NOT NULL) <> (link_url IS NOT NULL))
);
CREATE INDEX content_files_section_idx ON public.content_files(section_id, folder_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_folders TO authenticated;
GRANT ALL ON public.content_folders TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_files TO authenticated;
GRANT ALL ON public.content_files TO service_role;

CREATE OR REPLACE FUNCTION public.validate_content_folder()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cur uuid := NEW.parent_id;
  parent_section uuid;
  depth int := 0;
BEGIN
  NEW.name := btrim(NEW.name);
  IF NEW.parent_id IS NOT NULL THEN
    SELECT section_id INTO parent_section FROM public.content_folders WHERE id = NEW.parent_id;
    IF parent_section IS NULL OR parent_section <> NEW.section_id THEN
      RAISE EXCEPTION 'المجلد الأب غير موجود في نفس الشعبة';
    END IF;
  END IF;
  WHILE cur IS NOT NULL LOOP
    IF cur = NEW.id THEN
      RAISE EXCEPTION 'لا يمكن وضع المجلد داخل نفسه';
    END IF;
    depth := depth + 1;
    IF depth > 30 THEN
      RAISE EXCEPTION 'عدد المجلدات المتداخلة كبير جدًا';
    END IF;
    SELECT parent_id INTO cur FROM public.content_folders WHERE id = cur;
  END LOOP;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER content_folders_validate
BEFORE INSERT OR UPDATE ON public.content_folders
FOR EACH ROW EXECUTE FUNCTION public.validate_content_folder();

CREATE OR REPLACE FUNCTION public.validate_content_file()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  folder_section uuid;
BEGIN
  NEW.name := btrim(NEW.name);
  IF NEW.folder_id IS NOT NULL THEN
    SELECT section_id INTO folder_section FROM public.content_folders WHERE id = NEW.folder_id;
    IF folder_section IS NULL OR folder_section <> NEW.section_id THEN
      RAISE EXCEPTION 'المجلد غير موجود في نفس الشعبة';
    END IF;
  END IF;
  IF NEW.file_path IS NOT NULL
     AND NEW.file_path !~* ('^' || NEW.created_by::text || '/course-materials/' || NEW.section_id::text || '/[^/]+$') THEN
    RAISE EXCEPTION 'مسار الملف غير صالح لهذه الشعبة';
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TRIGGER content_files_validate
BEFORE INSERT OR UPDATE ON public.content_files
FOR EACH ROW EXECUTE FUNCTION public.validate_content_file();

ALTER TABLE public.content_folders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_files ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage content folders" ON public.content_folders FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Trainers manage own section folders" ON public.content_folders FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (public.is_section_trainer(section_id, auth.uid()));
CREATE POLICY "Students view their section folders" ON public.content_folders FOR SELECT TO authenticated
  USING (public.is_student_in_section(section_id, auth.uid()));

CREATE POLICY "Admins manage content files" ON public.content_files FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Trainers manage own section files" ON public.content_files FOR ALL TO authenticated
  USING (public.is_section_trainer(section_id, auth.uid()))
  WITH CHECK (public.is_section_trainer(section_id, auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Students view their section files" ON public.content_files FOR SELECT TO authenticated
  USING (public.is_student_in_section(section_id, auth.uid()));