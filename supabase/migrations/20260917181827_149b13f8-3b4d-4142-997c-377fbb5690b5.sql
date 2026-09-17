CREATE TABLE public.recording_attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recording_id uuid NOT NULL REFERENCES public.lecture_recordings(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  title text NOT NULL,
  kind text NOT NULL DEFAULT 'file',
  file_url text,
  link_url text,
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recording_attachments TO authenticated;
GRANT ALL ON public.recording_attachments TO service_role;

ALTER TABLE public.recording_attachments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage recording attachments"
ON public.recording_attachments FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Trainers manage own recording attachments"
ON public.recording_attachments FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.lecture_recordings r WHERE r.id = recording_id AND r.trainer_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.lecture_recordings r WHERE r.id = recording_id AND r.trainer_id = auth.uid()));

CREATE POLICY "Students view their section recording attachments"
ON public.recording_attachments FOR SELECT TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.lecture_recordings r
  WHERE r.id = recording_id
    AND r.section_id IS NOT NULL
    AND public.is_student_in_section(r.section_id, auth.uid())
));

CREATE TRIGGER recording_attachments_set_updated_at
BEFORE UPDATE ON public.recording_attachments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();