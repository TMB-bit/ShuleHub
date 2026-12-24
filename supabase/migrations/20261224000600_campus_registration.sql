-- Core campus identity and multi-level school registration.

create table if not exists public.campuses (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  name text not null,
  slug text not null unique,
  logo_path text,
  country text,
  region text,
  district text,
  physical_address text,
  contact_phone text,
  contact_email text,
  status text not null default 'active'
    check (status in ('draft', 'active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.schools
  add column if not exists campus_id uuid references public.campuses(id) on delete restrict;

alter table public.campuses enable row level security;

drop policy if exists "Campus owners can read their campus" on public.campuses;
create policy "Campus owners can read their campus"
on public.campuses for select to authenticated
using (owner_user_id = (select auth.uid()));

drop policy if exists "Campus owners can update their campus" on public.campuses;
create policy "Campus owners can update their campus"
on public.campuses for update to authenticated
using (owner_user_id = (select auth.uid()))
with check (owner_user_id = (select auth.uid()));

create index if not exists campuses_owner_user_id_idx on public.campuses(owner_user_id);
create index if not exists schools_campus_id_idx on public.schools(campus_id);

create or replace function public.create_campus_with_owner(
  p_name text,
  p_slug text,
  p_levels public.education_level[],
  p_country text default null,
  p_region text default null,
  p_district text default null,
  p_physical_address text default null,
  p_contact_phone text default null,
  p_contact_email text default null,
  p_logo_path text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user uuid := (select auth.uid());
  v_campus uuid;
  v_school uuid;
  v_branch uuid;
  v_level public.education_level;
  v_level_name text;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;
  if coalesce(trim(p_name), '') = '' then
    raise exception 'Campus name is required';
  end if;
  if p_levels is null or cardinality(p_levels) = 0 then
    raise exception 'At least one school level is required';
  end if;

  insert into public.campuses (
    owner_user_id, name, slug, logo_path, country, region, district,
    physical_address, contact_phone, contact_email
  )
  values (
    v_user, trim(p_name), lower(trim(p_slug)), p_logo_path, nullif(trim(p_country), ''),
    nullif(trim(p_region), ''), nullif(trim(p_district), ''),
    nullif(trim(p_physical_address), ''), nullif(trim(p_contact_phone), ''),
    nullif(trim(p_contact_email), '')
  )
  returning id into v_campus;

  foreach v_level in array p_levels loop
    v_level_name := case v_level
      when 'primary' then 'Primary'
      when 'secondary' then 'Secondary / O-Level'
      when 'advanced' then 'Advanced / A-Level'
    end;

    insert into public.schools (
      name, slug, owner_user_id, registration_type, campus_id, status,
      region, district, physical_address, contact_phone, contact_email, logo_path
    )
    values (
      trim(p_name) || ' ' || v_level_name,
      lower(trim(p_slug)) || '-' || v_level::text,
      v_user, 'group', v_campus, 'trial', nullif(trim(p_region), ''),
      nullif(trim(p_district), ''), nullif(trim(p_physical_address), ''),
      nullif(trim(p_contact_phone), ''), nullif(trim(p_contact_email), ''),
      p_logo_path
    )
    returning id into v_school;

    insert into public.branches (school_id, name, slug, is_headquarters)
    values (v_school, trim(p_name) || ' ' || v_level_name, lower(trim(p_slug)) || '-' || v_level::text, true)
    returning id into v_branch;

    insert into public.branch_levels (school_id, branch_id, level)
    values (v_school, v_branch, v_level);

    insert into public.memberships (school_id, branch_id, user_id, role, status)
    values (v_school, v_branch, v_user, 'school_owner', 'active')
    on conflict do nothing;
  end loop;

  return v_campus;
exception
  when unique_violation then
    raise exception 'Campus or school slug already exists';
end;
$$;

revoke all on function public.create_campus_with_owner(text, text, public.education_level[], text, text, text, text, text, text, text) from public;
grant execute on function public.create_campus_with_owner(text, text, public.education_level[], text, text, text, text, text, text, text) to authenticated;

-- Campus websites use one hostname and independent /primary, /secondary, /advanced pages.
drop function if exists public.resolve_public_school_site(text);
drop function if exists private.resolve_public_school_site(text);

create function private.resolve_public_school_site(p_hostname text)
returns table(
  school_id uuid, school_name text, school_slug text, education_level public.education_level,
  logo_path text, motto text, vision text, mission text, about text, contact_email text,
  contact_phone text, whatsapp_phone text, physical_address text, postal_address text,
  region text, district text, registration_number text, founded_year integer, website_url text,
  facebook_url text, instagram_url text, youtube_url text, headteacher_name text
)
language sql stable security definer set search_path = public, pg_temp
as $function$
  select s.id, s.name, c.slug, bl.level, s.logo_path, s.motto, s.vision, s.mission, s.about,
    s.contact_email, s.contact_phone, s.whatsapp_phone, s.physical_address, s.postal_address,
    s.region, s.district, s.registration_number, s.founded_year, s.website_url,
    s.facebook_url, s.instagram_url, s.youtube_url, s.headteacher_name
  from public.campuses c
  join public.schools s on s.campus_id = c.id
  join public.branch_levels bl on bl.school_id = s.id
  where lower(coalesce(p_hostname, '')) ~ '^[a-z0-9]+(-[a-z0-9]+)*[.]shulehub[.]us[.]ci$'
    and lower(p_hostname) = lower(c.slug || '.shulehub.us.ci')
    and s.status in ('trial', 'active')
  order by bl.level
  limit 3;
$function$;

create function public.resolve_public_school_site(p_hostname text)
returns table(
  school_id uuid, school_name text, school_slug text, education_level public.education_level,
  logo_path text, motto text, vision text, mission text, about text, contact_email text,
  contact_phone text, whatsapp_phone text, physical_address text, postal_address text,
  region text, district text, registration_number text, founded_year integer, website_url text,
  facebook_url text, instagram_url text, youtube_url text, headteacher_name text
)
language sql stable set search_path = public, private, pg_temp
as $function$
  select * from private.resolve_public_school_site(p_hostname);
$function$;

revoke all on function public.resolve_public_school_site(text) from public;
grant execute on function public.resolve_public_school_site(text) to anon, authenticated;
