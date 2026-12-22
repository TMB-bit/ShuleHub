alter table public.schools
  add column if not exists motto text,
  add column if not exists vision text,
  add column if not exists mission text,
  add column if not exists about text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists whatsapp_phone text,
  add column if not exists physical_address text,
  add column if not exists postal_address text,
  add column if not exists region text,
  add column if not exists district text,
  add column if not exists registration_number text,
  add column if not exists founded_year integer,
  add column if not exists website_url text,
  add column if not exists facebook_url text,
  add column if not exists instagram_url text,
  add column if not exists youtube_url text,
  add column if not exists headteacher_name text;

alter table public.schools
  add constraint schools_founded_year_check
  check (founded_year is null or founded_year between 1800 and 2100) not valid;
alter table public.schools validate constraint schools_founded_year_check;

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
  select s.id, s.name, s.slug, bl.level, s.logo_path, s.motto, s.vision, s.mission, s.about,
    s.contact_email, s.contact_phone, s.whatsapp_phone, s.physical_address, s.postal_address,
    s.region, s.district, s.registration_number, s.founded_year, s.website_url,
    s.facebook_url, s.instagram_url, s.youtube_url, s.headteacher_name
  from public.schools s
  join public.branch_levels bl on bl.school_id = s.id
  where lower(coalesce(p_hostname, '')) ~ '^[a-z0-9]+(-[a-z0-9]+)*[.]shulehub[.]us[.]ci$'
    and lower(p_hostname) = lower(s.slug || '.shulehub.us.ci')
    and s.status in ('trial', 'active')
  order by s.created_at, bl.level limit 3;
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

grant execute on function public.resolve_public_school_site(text) to anon, authenticated;
