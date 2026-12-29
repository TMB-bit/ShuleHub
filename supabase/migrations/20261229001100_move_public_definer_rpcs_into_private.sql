ALTER FUNCTION public.create_campus_with_owner(text,text,public.education_level[],text,text,text,text,text,text,text) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.create_campus_with_owner(
 p_name text,p_slug text,p_levels public.education_level[],p_country text DEFAULT NULL,
 p_region text DEFAULT NULL,p_district text DEFAULT NULL,p_physical_address text DEFAULT NULL,
 p_contact_phone text DEFAULT NULL,p_contact_email text DEFAULT NULL,p_logo_path text DEFAULT NULL
) RETURNS uuid
LANGUAGE sql SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$
 SELECT private.create_campus_with_owner(p_name,p_slug,p_levels,p_country,p_region,p_district,p_physical_address,p_contact_phone,p_contact_email,p_logo_path);
$function$;

ALTER FUNCTION public.list_public_school_announcements(text,uuid) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.list_public_school_announcements(p_hostname text,p_school_id uuid)
RETURNS TABLE(id uuid,school_id uuid,title text,title_en text,content text,content_en text,attachment_url text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$ SELECT * FROM private.list_public_school_announcements(p_hostname,p_school_id); $function$;

ALTER FUNCTION public.list_public_school_events(text,uuid) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.list_public_school_events(p_hostname text,p_school_id uuid)
RETURNS TABLE(id uuid,school_id uuid,title text,title_en text,description text,description_en text,event_date date,image_url text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$ SELECT * FROM private.list_public_school_events(p_hostname,p_school_id); $function$;

ALTER FUNCTION public.list_public_school_library(text,uuid) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.list_public_school_library(p_hostname text,p_school_id uuid)
RETURNS TABLE(id uuid,school_id uuid,title text,title_en text,form text,subject text,subject_en text,file_type text,file_url text,created_at timestamptz)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$ SELECT * FROM private.list_public_school_library(p_hostname,p_school_id); $function$;

ALTER FUNCTION public.list_public_school_teachers(text) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.list_public_school_teachers(p_hostname text)
RETURNS TABLE(school_id uuid,teacher_id uuid,full_name text,subjects text[])
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$ SELECT * FROM private.list_public_school_teachers(p_hostname); $function$;

ALTER FUNCTION public.lookup_public_school_result(text,text) SET SCHEMA private;
CREATE OR REPLACE FUNCTION public.lookup_public_school_result(p_hostname text,p_student_number text)
RETURNS TABLE(school_id uuid,school_name text,student_name text,exam_title text,exam_type text,exam_date date,subject_name text,marks numeric,max_marks numeric,grade text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO 'public','private','pg_temp'
AS $function$ SELECT * FROM private.lookup_public_school_result(p_hostname,p_student_number); $function$;

GRANT USAGE ON SCHEMA private TO anon,authenticated;
REVOKE ALL ON FUNCTION private.create_campus_with_owner(text,text,public.education_level[],text,text,text,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION private.create_campus_with_owner(text,text,public.education_level[],text,text,text,text,text,text,text) TO authenticated;
REVOKE ALL ON FUNCTION private.list_public_school_announcements(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.list_public_school_events(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.list_public_school_library(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.list_public_school_teachers(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION private.lookup_public_school_result(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.list_public_school_announcements(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION private.list_public_school_events(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION private.list_public_school_library(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION private.list_public_school_teachers(text) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION private.lookup_public_school_result(text,text) TO anon,authenticated;
REVOKE ALL ON FUNCTION public.create_campus_with_owner(text,text,public.education_level[],text,text,text,text,text,text,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_campus_with_owner(text,text,public.education_level[],text,text,text,text,text,text,text) TO authenticated;

DROP POLICY IF EXISTS announcements_public_published_select ON public.announcements;
CREATE POLICY announcements_public_published_select ON public.announcements FOR SELECT TO anon
USING(is_published AND EXISTS(SELECT 1 FROM public.schools s WHERE s.id=announcements.school_id AND s.status IN('trial','active')));
DROP POLICY IF EXISTS events_public_published_select ON public.events;
CREATE POLICY events_public_published_select ON public.events FOR SELECT TO anon
USING(is_published AND EXISTS(SELECT 1 FROM public.schools s WHERE s.id=events.school_id AND s.status IN('trial','active')));
DROP POLICY IF EXISTS library_public_published_select ON public.library;
CREATE POLICY library_public_published_select ON public.library FOR SELECT TO anon
USING(is_published AND EXISTS(SELECT 1 FROM public.schools s WHERE s.id=library.school_id AND s.status IN('trial','active')));
REVOKE SELECT ON public.announcements,public.events,public.library FROM authenticated;
REVOKE ALL ON FUNCTION public.list_public_school_announcements(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_public_school_events(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_public_school_library(text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.list_public_school_teachers(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.lookup_public_school_result(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_school_announcements(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_school_events(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_school_library(text,uuid) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.list_public_school_teachers(text) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.lookup_public_school_result(text,text) TO anon,authenticated;
