ALTER TABLE public.staff_accounts
  ADD COLUMN login_number bigint GENERATED ALWAYS AS IDENTITY (START WITH 100001);

ALTER TABLE public.staff_accounts
  ALTER COLUMN username DROP NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS staff_accounts_login_number_key
  ON public.staff_accounts (login_number);

ALTER TABLE public.staff_accounts
  ADD CONSTRAINT staff_accounts_login_number_positive
  CHECK (login_number >= 100001);

COMMENT ON COLUMN public.staff_accounts.login_number IS
  'Globally unique numeric staff login identifier. Each number resolves to this row school_id.';
