-- schools = campus. school_units = shule ya kila ngazi ndani ya campus.
create table if not exists public.school_units (
  id uuid primary key default gen_random_uuid(),
  campus_id uuid not null references public.schools(id) on delete cascade,
  level public.education_level not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique (campus_id, level)
);

alter table public.school_units enable row level security;
revoke all on public.school_units from anon, authenticated;
grant select on public.school_units to authenticated;
grant all on public.school_units to service_role;

drop policy if exists school_units_member_read on public.school_units;
create policy school_units_member_read on public.school_units
  for select to authenticated
  using (exists (
    select 1 from public.memberships m
    where m.school_id = school_units.campus_id
      and m.user_id = auth.uid()
      and m.status = 'active'
  ));

create or replace function public.add_school_unit()
returns trigger language plpgsql security definer set search_path = public, pg_temp
as $$
begin
  insert into public.school_units (campus_id, level, name)
  select s.id, new.level, s.name || ' ' || initcap(new.level::text)
  from public.schools s where s.id = new.school_id
  on conflict (campus_id, level) do nothing;
  return new;
end;
$$;

revoke all on function public.add_school_unit() from public;

drop trigger if exists branch_levels_add_school_unit on public.branch_levels;
create trigger branch_levels_add_school_unit
  after insert on public.branch_levels
  for each row execute function public.add_school_unit();

insert into public.school_units (campus_id, level, name)
select distinct s.id, bl.level, s.name || ' ' || initcap(bl.level::text)
from public.schools s
join public.branch_levels bl on bl.school_id = s.id
on conflict (campus_id, level) do nothing;
