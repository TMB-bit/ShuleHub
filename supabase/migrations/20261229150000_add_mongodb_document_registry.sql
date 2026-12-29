-- MongoDB stores large, flexible school content. This table stores only small,
-- tenant-scoped pointers/metadata so relational authorization stays in Supabase.
create table public.mongo_document_refs (
  mongo_document_id text primary key
    check (mongo_document_id ~ '^[a-f0-9]{24}$'),
  school_id uuid not null,
  branch_id uuid not null,
  namespace text not null
    check (namespace in ('lesson-plans','curriculum-content','school-content','report-snapshots')),
  title text
    check (title is null or char_length(title) <= 240),
  created_by uuid not null,
  created_by_kind text not null
    check (created_by_kind in ('auth_user','staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint mongo_document_refs_branch_school_fk
    foreign key (branch_id, school_id)
    references public.branches(id, school_id)
    on delete cascade
);

create index mongo_document_refs_tenant_lookup_idx
  on public.mongo_document_refs (school_id, branch_id, namespace, updated_at desc)
  where deleted_at is null;

alter table public.mongo_document_refs enable row level security;

revoke all on table public.mongo_document_refs from public, anon, authenticated;
grant select, insert, update, delete on table public.mongo_document_refs to service_role;

comment on table public.mongo_document_refs is
  'Minimal tenant-scoped pointers and metadata for documents whose payloads live in MongoDB. Service-role only; never store document bodies here.';
