CREATE OR REPLACE FUNCTION public.lookup_public_school_result(
  p_hostname text,
  p_student_number text
)
RETURNS TABLE(
  school_id uuid,
  school_name text,
  student_name text,
  exam_title text,
  exam_type text,
  exam_date date,
  subject_name text,
  marks numeric,
  max_marks numeric,
  grade text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'private', 'pg_temp'
AS $function$
  SELECT
    s.id,
    s.name,
    concat_ws(' ', st.first_name, st.middle_name, st.last_name),
    rr.title,
    rr.exam_type,
    rr.exam_date,
    sub.name,
    er.marks,
    rs.max_marks,
    er.grade
  FROM private.resolve_public_school_site(p_hostname) resolved
  JOIN public.schools s
    ON s.id = resolved.school_id
   AND s.status IN ('trial', 'active')
  JOIN public.students st
    ON st.school_id = s.id
   AND lower(st.student_number) = lower(trim(coalesce(p_student_number, '')))
   AND st.status = 'active'
  JOIN public.result_request_students rrs
    ON rrs.student_id = st.id
   AND rrs.school_id = s.id
  JOIN public.result_request_subjects rs
    ON rs.id = rrs.request_subject_id
   AND rs.school_id = s.id
   AND rs.branch_id = rrs.branch_id
  JOIN public.result_requests rr
    ON rr.id = rs.request_id
   AND rr.school_id = s.id
   AND rr.branch_id = rs.branch_id
   AND rr.status = 'published'
  JOIN public.exam_results er
    ON er.result_request_subject_id = rs.id
   AND er.student_id = st.id
   AND er.school_id = s.id
   AND er.branch_id = rs.branch_id
  JOIN public.subjects sub
    ON sub.id = rs.subject_id
   AND sub.school_id = s.id
  WHERE length(trim(coalesce(p_student_number, ''))) BETWEEN 1 AND 64
  ORDER BY rr.published_at DESC NULLS LAST, rr.exam_date DESC NULLS LAST, sub.name
  LIMIT 500;
$function$;

REVOKE ALL ON FUNCTION public.lookup_public_school_result(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_public_school_result(text, text) TO anon, authenticated;
