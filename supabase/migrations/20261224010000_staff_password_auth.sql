-- Staff accounts are application identities, not Supabase Auth users.
create table if not exists public.staff_accounts (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  branch_id uuid not null references public.branches(id) on delete cascade,
  role text not null check (role in ('secretary','teacher')),
  teacher_id uuid references public.teachers(id) on delete set null,
  display_name text not null check (char_length(trim(display_name)) between 2 and 120),
  status text not null default 'active' check (status in ('active','disabled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint staff_teacher_link_role check (teacher_id is null or role = 'teacher')
);
create index if not exists staff_accounts_school_branch_idx on public.staff_accounts(school_id, branch_id, role, status);
create index if not exists staff_accounts_owner_idx on public.staff_accounts(owner_user_id);
create unique index if not exists staff_accounts_teacher_unique_idx on public.staff_accounts(teacher_id) where teacher_id is not null;

create table if not exists public.staff_credentials (
  staff_id uuid primary key references public.staff_accounts(id) on delete cascade,
  password_lookup_hash text not null unique,
  password_hash text not null,
  password_salt text not null,
  failed_attempts integer not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_sessions (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.staff_accounts(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  ip_hash text,
  user_agent text
);
create index if not exists staff_sessions_staff_active_idx on public.staff_sessions(staff_id, expires_at) where revoked_at is null;

create table if not exists public.staff_login_attempts (
  client_key text primary key,
  failed_attempts integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.attendance
  add column if not exists marked_by_staff_id uuid references public.staff_accounts(id) on delete set null;
alter table public.exam_results
  add column if not exists entered_by_staff_id uuid references public.staff_accounts(id) on delete set null;

alter table public.staff_accounts enable row level security;
alter table public.staff_credentials enable row level security;
alter table public.staff_sessions enable row level security;
alter table public.staff_login_attempts enable row level security;

revoke all on public.staff_accounts, public.staff_credentials, public.staff_sessions, public.staff_login_attempts from anon, authenticated;
grant all on public.staff_accounts, public.staff_credentials, public.staff_sessions, public.staff_login_attempts to service_role;

comment on table public.staff_accounts is 'Secretary and Teacher identities; these records are deliberately separate from auth.users.';
comment on table public.staff_credentials is 'Password hashes and HMAC lookup hashes for staff-only password login.';
comment on table public.staff_sessions is 'Revocable server-validated sessions for staff accounts.';
