
ALTER TABLE public.profiles
  ADD COLUMN full_name_ar text,
  ADD COLUMN full_name_en text,
  ADD COLUMN national_id text,
  ADD COLUMN nationality text,
  ADD COLUMN date_of_birth date,
  ADD COLUMN education_level text,
  ADD COLUMN agreed_to_terms boolean NOT NULL DEFAULT false;
