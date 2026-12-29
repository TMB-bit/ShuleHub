ALTER TABLE public.staff_accounts
  ADD COLUMN IF NOT EXISTS username text;

UPDATE public.staff_accounts
SET username =
  left(regexp_replace(lower(coalesce(nullif(trim(display_name), ''), 'staff')), '[^a-z0-9]+', '_', 'g'), 36)
  || '_' || left(replace(id::text, '-', ''), 6)
WHERE username IS NULL OR btrim(username) = '';

ALTER TABLE public.staff_accounts
  ALTER COLUMN username SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS staff_accounts_school_username_uq
  ON public.staff_accounts (school_id, lower(username));

ALTER TABLE public.staff_credentials
  DROP CONSTRAINT IF EXISTS staff_credentials_password_lookup_hash_key;

DROP INDEX IF EXISTS public.staff_credentials_password_lookup_hash_key;

CREATE INDEX IF NOT EXISTS staff_credentials_password_lookup_hash_idx
  ON public.staff_credentials (password_lookup_hash);
