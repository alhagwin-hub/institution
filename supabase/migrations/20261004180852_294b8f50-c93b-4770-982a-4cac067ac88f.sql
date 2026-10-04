CREATE TABLE public.live_rooms (
  room_name text PRIMARY KEY,
  host_id uuid NOT NULL,
  is_live boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.live_rooms TO authenticated;
GRANT ALL ON public.live_rooms TO service_role;
ALTER TABLE public.live_rooms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Hosts read own room" ON public.live_rooms FOR SELECT TO authenticated USING (host_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY "Hosts update own room" ON public.live_rooms FOR UPDATE TO authenticated USING (host_id = auth.uid()) WITH CHECK (host_id = auth.uid());