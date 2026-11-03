alter table public.study_plan_items add column if not exists file_url text;
alter table public.study_plan_items add column if not exists file_name text;

create or replace function public.can_read_course_material(_path text, _user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from (
      select
        case when s[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then s[1]::uuid end as owner_id,
        s[2] as folder,
        case when s[3] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then s[3]::uuid end as section_id
      from (select string_to_array(_path, '/') as s) raw
    ) m
    where m.folder = 'course-materials'
      and (
        m.owner_id = _user_id
        or public.has_role(_user_id, 'admin')
        or (m.section_id is not null and public.is_student_in_section(m.section_id, _user_id))
      )
  );
$$;

grant execute on function public.can_read_course_material(text, uuid) to authenticated;

create policy "Students read their section course materials"
on storage.objects for select
to authenticated
using (bucket_id = 'task-media' and public.can_read_course_material(name, auth.uid()));