CREATE OR REPLACE FUNCTION private.resolve_public_school_site(p_hostname text)
RETURNS TABLE(
  school_id uuid,
  school_name text,
  school_slug text,
  education_level public.education_level,
  logo_path text,
  motto text,
  vision text,
  mission text,
  about text,
  contact_email text,
  contact_phone text,
  whatsapp_phone text,
  physical_address text,
  postal_address text,
  region text,
  district text,
  registration_number text,
  founded_year integer,
  website_url text,
  facebook_url text,
  instagram_url text,
  youtube_url text,
  headteacher_name text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
  SELECT
    s.id,
    s.name,
    COALESCE(c.slug, s.slug),
    bl.level,
    COALESCE(s.logo_path, c.logo_path),
    s.motto,
    s.vision,
    s.mission,
    s.about,
    s.contact_email,
    s.contact_phone,
    s.whatsapp_phone,
    s.physical_address,
    s.postal_address,
    s.region,
    s.district,
    s.registration_number,
    s.founded_year,
    s.website_url,
    s.facebook_url,
    s.instagram_url,
    s.youtube_url,
    s.headteacher_name
  FROM public.schools s
  LEFT JOIN public.campuses c ON c.id = s.campus_id
  JOIN public.branch_levels bl ON bl.school_id = s.id
  WHERE
    lower(trim(coalesce(p_hostname, ''))) = lower(coalesce(c.slug, '') || '.shulehub.us.ci')
    OR lower(trim(coalesce(p_hostname, ''))) = lower(s.slug || '.shulehub.us.ci')
    OR EXISTS (
      SELECT 1
      FROM public.school_domains sd
      WHERE sd.school_id = s.id
        AND lower(sd.hostname) = lower(trim(coalesce(p_hostname, '')))
        AND sd.status IN ('configured', 'active')
    )
    OR EXISTS (
      SELECT 1
      FROM public.school_site_domains ssd
      WHERE ssd.school_id = s.id
        AND ssd.education_level = bl.level
        AND lower(ssd.hostname) = lower(trim(coalesce(p_hostname, '')))
        AND ssd.status IN ('configured', 'active')
    )
    AND s.status IN ('trial', 'active')
  ORDER BY bl.level
  LIMIT 3;
$function$;

CREATE OR REPLACE FUNCTION public.resolve_public_school_site(p_hostname text)
RETURNS TABLE(
  school_id uuid,
  school_name text,
  school_slug text,
  education_level public.education_level,
  logo_path text,
  motto text,
  vision text,
  mission text,
  about text,
  contact_email text,
  contact_phone text,
  whatsapp_phone text,
  physical_address text,
  postal_address text,
  region text,
  district text,
  registration_number text,
  founded_year integer,
  website_url text,
  facebook_url text,
  instagram_url text,
  youtube_url text,
  headteacher_name text
)
LANGUAGE sql
STABLE
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT * FROM private.resolve_public_school_site(p_hostname);
$function$;

GRANT EXECUTE ON FUNCTION public.resolve_public_school_site(text) TO anon, authenticated;
