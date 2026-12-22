create table if not exists public.secretary_pin_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  branch_id uuid not null,
  display_name text not null check (length(trim(display_name)) between 2 and 120),
  pin_lookup_hash text not null unique,
  pin_hash text not null,
  pin_salt text not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint secretary_pin_branch_school_fk
    foreign key (branch_id, school_id) references public.branches(id, school_id) on delete cascade
);

create table if not exists public.secretary_pin_login_attempts (
  client_key text primary key,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.secretary_pin_credentials enable row level security;
alter table public.secretary_pin_login_attempts enable row level security;

revoke all on public.secretary_pin_credentials from anon, authenticated;
revoke all on public.secretary_pin_login_attempts from anon, authenticated;
grant all on public.secretary_pin_credentials to service_role;
grant all on public.secretary_pin_login_attempts to service_role;

comment on table public.secretary_pin_credentials is
  'Private PIN credentials for Secretary Portal. Accessible only by the secretary-pin-auth Edge Function using service_role.';
comment on table public.secretary_pin_login_attempts is
  'Private IP-derived rate limit records for PIN-only Secretary Portal authentication.';
