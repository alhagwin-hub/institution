CREATE TABLE public.live_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_name text NOT NULL,
  section_id uuid REFERENCES public.course_sections(id) ON DELETE SET NULL,
  host_trainer_id uuid,
  user_id uuid NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'student',
  joined_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.live_attendance TO authenticated;
GRANT ALL ON public.live_attendance TO service_role;
ALTER TABLE public.live_attendance ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Host trainer or admin can view attendance" ON public.live_attendance
FOR SELECT TO authenticated
USING (host_trainer_id = auth.uid() OR public.has_role(auth.uid(), 'admin') OR user_id = auth.uid());
CREATE INDEX live_attendance_host_idx ON public.live_attendance(host_trainer_id, joined_at DESC);