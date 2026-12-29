CREATE OR REPLACE FUNCTION public.list_public_school_teachers(p_hostname text)
RETURNS TABLE(
  school_id uuid,
  teacher_id uuid,
  full_name text,
  subjects text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT
    s.id,
    t.id,
    concat_ws(' ', t.first_name, t.last_name),
    coalesce(array_agg(DISTINCT sub.name ORDER BY sub.name) FILTER (WHERE sub.name IS NOT NULL), ARRAY[]::text[])
  FROM private.resolve_public_school_site(p_hostname) resolved
  JOIN public.schools s ON s.id = resolved.school_id
    AND s.status IN ('trial', 'active')
  JOIN public.teachers t ON t.school_id = s.id
    AND t.status = 'active'
  LEFT JOIN public.teacher_subjects ts
    ON ts.teacher_id = t.id
   AND ts.school_id = t.school_id
  LEFT JOIN public.subjects sub
    ON sub.id = ts.subject_id
   AND sub.school_id = ts.school_id
  GROUP BY s.id, t.id, t.first_name, t.last_name
  ORDER BY t.last_name, t.first_name
  LIMIT 500;
$function$;

REVOKE ALL ON FUNCTION public.list_public_school_teachers(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_school_teachers(text) TO anon, authenticated;
