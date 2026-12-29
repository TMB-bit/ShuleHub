UPDATE public.staff_accounts
SET username =
  left(regexp_replace(lower(coalesce(nullif(trim(display_name), ''), 'staff')), '[^a-z0-9]+', '_', 'g'), 31)
  || '_' || right(replace(id::text, '-', ''), 8)
WHERE username IS NULL OR length(username) > 40 OR username !~ '^[a-z0-9][a-z0-9._-]{2,39}$';

DO $block$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.staff_accounts
    GROUP BY school_id, lower(username)
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate staff usernames found within a school; resolve duplicates before continuing.';
  END IF;
END
$block$;
