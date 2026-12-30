revoke all on table public.mongo_document_refs from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.mongo_document_refs to service_role;

create policy mongo_document_refs_service_role_only
on public.mongo_document_refs
for all
to service_role
using (true)
with check (true);