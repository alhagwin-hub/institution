REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_profile_changes() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_user_as_student() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_admin_on_grade() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_course_section_history() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.protect_submission_grading() FROM PUBLIC, anon, authenticated;