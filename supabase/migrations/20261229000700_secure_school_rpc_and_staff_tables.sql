REVOKE ALL ON FUNCTION public.create_campus_with_owner(
  text, text, public.education_level[], text, text, text, text, text, text, text
) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_campus_with_owner(
  text, text, public.education_level[], text, text, text, text, text, text, text
) FROM anon;
GRANT EXECUTE ON FUNCTION public.create_campus_with_owner(
  text, text, public.education_level[], text, text, text, text, text, text, text
) TO authenticated;

REVOKE ALL ON FUNCTION private.can_access_branch(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.can_access_branch(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION private.can_access_branch(uuid) TO authenticated;

REVOKE ALL ON FUNCTION private.has_school_role(uuid, public.membership_role[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.has_school_role(uuid, public.membership_role[]) FROM anon;
GRANT EXECUTE ON FUNCTION private.has_school_role(uuid, public.membership_role[]) TO authenticated;

REVOKE ALL PRIVILEGES ON TABLE
  public.staff_accounts,
  public.staff_credentials,
  public.staff_login_attempts,
  public.staff_sessions,
  public.school_site_ready_email_deliveries,
  public.welcome_email_deliveries
FROM anon, authenticated;

GRANT ALL PRIVILEGES ON TABLE
  public.staff_accounts,
  public.staff_credentials,
  public.staff_login_attempts,
  public.staff_sessions,
  public.school_site_ready_email_deliveries,
  public.welcome_email_deliveries
TO service_role;
