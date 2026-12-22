-- Resolve a public ShuleHub school website from its education-level hostname.
-- Hostnames follow: {school-slug}.shulehub.us.ci

create or replace function private.resolve_public_school_site(p_hostname text)
returns table (
  school_id uuid,
  school_name text,
  school_slug text,
  education_level public.education_level,
  logo_path text
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select s.id, s.name, s.slug, bl.level, s.logo_path
  from public.schools s
  join public.branch_levels bl on bl.school_id = s.id
  where lower(coalesce(p_hostname, '')) ~ '^[a-z0-9]+(-[a-z0-9]+)*[.]shulehub[.]us[.]ci
    and s.status in ('trial', 'active')
  order by s.created_at
  limit 1;
$$;

revoke all on function private.resolve_public_school_site(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.resolve_public_school_site(text) to anon, authenticated;

create or replace function public.resolve_public_school_site(p_hostname text)
returns table (
  school_id uuid,
  school_name text,
  school_slug text,
  education_level public.education_level,
  logo_path text
)
language sql
stable
set search_path = public, private, pg_temp
as $$
  select * from private.resolve_public_school_site(p_hostname);
$$;

revoke all on function public.resolve_public_school_site(text) from public;
grant execute on function public.resolve_public_school_site(text) to anon, authenticated;

    and lower(p_hostname) = lower(s.slug || '.shulehub.us.ci')
    and s.status in ('trial', 'active')
  order by s.created_at
  limit 1;
$$;

revoke all on function private.resolve_public_school_site(text) from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.resolve_public_school_site(text) to anon, authenticated;

create or replace function public.resolve_public_school_site(p_hostname text)
returns table (
  school_id uuid,
  school_name text,
  school_slug text,
  education_level public.education_level,
  logo_path text
)
language sql
stable
set search_path = public, private, pg_temp
as $$
  select * from private.resolve_public_school_site(p_hostname);
$$;

revoke all on function public.resolve_public_school_site(text) from public;
grant execute on function public.resolve_public_school_site(text) to anon, authenticated;
