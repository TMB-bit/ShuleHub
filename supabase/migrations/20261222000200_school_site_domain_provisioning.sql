-- Track DNSHE + Cloudflare Pages provisioning for each school education-level hostname.
create table if not exists public.school_site_domains (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  education_level public.education_level not null,
  hostname text not null unique,
  dnshe_record_id text,
  pages_domain_id text,
  status text not null default 'pending'
    check (status in ('pending','configured','failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, education_level)
);

alter table public.school_site_domains enable row level security;
grant select on public.school_site_domains to authenticated;

drop policy if exists "School members can view their site domain status" on public.school_site_domains;
create policy "School members can view their site domain status"
on public.school_site_domains
for select
to authenticated
using (
  exists (
    select 1
    from public.memberships m
    where m.school_id = school_site_domains.school_id
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  )
);

create index if not exists school_site_domains_school_id_idx
  on public.school_site_domains (school_id);

comment on table public.school_site_domains is
  'Provisioning state for school public hostnames managed through DNSHE and Cloudflare Pages.';
