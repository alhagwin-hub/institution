
REVOKE EXECUTE ON FUNCTION public.is_section_trainer(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_student_in_section(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_trainer_of_student(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.session_belongs_to_trainer(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_section_trainer(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_student_in_section(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_trainer_of_student(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.session_belongs_to_trainer(uuid, uuid) TO authenticated, service_role;
