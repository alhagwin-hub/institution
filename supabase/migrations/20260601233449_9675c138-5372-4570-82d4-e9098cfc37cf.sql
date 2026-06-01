-- 1. enrollment_forms: restrict insert to authenticated owner, allow owner to read
DROP POLICY IF EXISTS "Anyone can insert enrollment forms" ON public.enrollment_forms;

CREATE POLICY "Users can insert their own enrollment forms"
ON public.enrollment_forms
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own enrollment forms"
ON public.enrollment_forms
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- 2. testimonials: prevent self-approval via update
DROP POLICY IF EXISTS "Users can update their own testimonials" ON public.testimonials;

CREATE POLICY "Users can update their own testimonials"
ON public.testimonials
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id AND status = 'pending');

-- 3. user_roles: restrictive policy so only admins can modify roles
CREATE POLICY "Only admins can modify roles"
ON public.user_roles
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));