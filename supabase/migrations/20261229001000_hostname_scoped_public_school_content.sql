CREATE OR REPLACE FUNCTION public.list_public_school_announcements(
  p_hostname text,
  p_school_id uuid
)
RETURNS TABLE(
  id uuid, school_id uuid, title text, title_en text, content text, content_en text,
  attachment_url text, created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT a.id, a.school_id, a.title, a.title_en, a.content, a.content_en,
    a.attachment_url, a.created_at
  FROM public.announcements a
  WHERE a.school_id = p_school_id
    AND a.is_published
    AND EXISTS (
      SELECT 1 FROM private.resolve_public_school_site(p_hostname) site
      WHERE site.school_id = p_school_id
    )
  ORDER BY a.created_at DESC
  LIMIT 100;
$function$;

CREATE OR REPLACE FUNCTION public.list_public_school_events(
  p_hostname text,
  p_school_id uuid
)
RETURNS TABLE(
  id uuid, school_id uuid, title text, title_en text, description text,
  description_en text, event_date date, image_url text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT e.id, e.school_id, e.title, e.title_en, e.description,
    e.description_en, e.event_date, e.image_url
  FROM public.events e
  WHERE e.school_id = p_school_id
    AND e.is_published
    AND EXISTS (
      SELECT 1 FROM private.resolve_public_school_site(p_hostname) site
      WHERE site.school_id = p_school_id
    )
  ORDER BY e.event_date ASC
  LIMIT 100;
$function$;

CREATE OR REPLACE FUNCTION public.list_public_school_library(
  p_hostname text,
  p_school_id uuid
)
RETURNS TABLE(
  id uuid, school_id uuid, title text, title_en text, form text,
  subject text, subject_en text, file_type text, file_url text, created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT l.id, l.school_id, l.title, l.title_en, l.form,
    l.subject, l.subject_en, l.file_type, l.file_url, l.created_at
  FROM public.library l
  WHERE l.school_id = p_school_id
    AND l.is_published
    AND EXISTS (
      SELECT 1 FROM private.resolve_public_school_site(p_hostname) site
      WHERE site.school_id = p_school_id
    )
  ORDER BY l.created_at DESC
  LIMIT 200;
$function$;

REVOKE ALL ON FUNCTION public.list_public_school_announcements(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_public_school_events(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_public_school_library(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_school_announcements(text,uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_school_events(text,uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_school_library(text,uuid) TO anon, authenticated;

REVOKE SELECT ON public.announcements, public.events, public.library FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements, public.events, public.library TO authenticated;
GRANT ALL PRIVILEGES ON public.announcements, public.events, public.library TO service_role;
