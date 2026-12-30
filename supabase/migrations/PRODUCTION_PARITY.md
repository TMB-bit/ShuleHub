# Supabase production migration parity

Last audited: 2026-12-30
Project: `fboeeftlgrtqtpowudro`

## Current status

- Production migration ledger: 48 entries.
- Migration SQL files tracked on `main`: 26.
- Exact migration-name matches: 20.
- Production migration names with no exact matching SQL file on `main`: 28.
- Six tracked migration files have names/timestamps that do not exactly match a production ledger entry. They may contain equivalent changes, but this has not been proven by SQL comparison.

The generated TypeScript database contract at `src/lib/database.types.ts` was refreshed from the live `public` and `private` schemas. This captures table/view/function type signatures, but it does not capture RLS policy definitions, triggers, grants, indexes, extensions, storage policies, or Edge Function secrets.

## Production migrations still missing their original SQL source

These versions/names were returned by the production migration ledger but have no exact-name SQL file on the current `main` branch:

```text
20261221202150 shulehub_core_school_management
20261221202212 shulehub_role_permissions_and_invitations
20261221202224 shulehub_secure_google_invitations
20261221202445 shulehub_security_and_tenant_integrity
20261221202513 shulehub_private_rpc_hardening
20261221202737 shulehub_timetable_teacher_delete_fix
20261221223946 create_welcome_email_deliveries
20261222051350 school_one_domain_per_school
20261222051424 fix_single_hostname_school_resolver
20261224142248 add_school_scoped_result_workflow
20261224142557 add_atomic_school_result_request_and_teacher_access
20261224142744 add_result_request_progress_reporting
20261224142824 consolidate_result_workflow_read_policies
20261224142931 add_advanced_level_combinations
20261224142956 scope_result_assignments_to_advanced_combinations
20261224143044 require_yearly_enrollment_and_generate_student_numbers
20261224143135 enforce_level_branch_and_active_enrollment_integrity
20261224143227 add_school_result_report_cards_view
20261224143238 fix_report_rank_ties
20261224143324 allow_school_admins_to_manage_advanced_combinations
20261224143347 harden_result_request_rpc_role_check
20261224143604 add_school_scoped_staff_messaging
20261224143621 add_atomic_staff_conversation_creation
20261224152449 remove_legacy_secretary_pin_auth
20261224152542 optimize_branch_rls_select_policies
20261229072319 school_media_public_bucket
20261229072515 restrict_private_rpc_execute_grants
20261229091659 staff_numeric_login_number
```

## Important safety rule

Do not run `supabase db push`, replay migrations, or mark missing versions as applied until the original SQL or a reviewed schema-equivalent migration has been recovered and compared with production.

Some changes may already exist under differently named files. Replaying them can fail or cause unintended changes. The live database remains the current production source of truth until parity is established.

## Recovery plan

1. Recover original migration SQL from the historical PR/branch/commit that applied each production migration.
2. For migrations whose source cannot be recovered, prepare a reviewed baseline from a full schema export, including constraints, indexes, policies, grants, triggers, functions, extensions, and storage policies.
3. Compare the candidate baseline against production in a disposable Supabase branch/project.
4. Only after a clean comparison, establish the migration ledger strategy and enable controlled migration deployment.
5. Keep production data untouched during this process.

## Recovered in this audit

Four MongoDB registry/foreign-key migrations already present in the production ledger were restored to `main` from the open database-offload branch:

- `20261229113456_add_mongodb_document_registry.sql`
- `20261229114030_harden_mongodb_document_registry_service_role.sql`
- `20261229114149_index_mongodb_document_registry_branch_school_fk.sql`
- `20261229115853_index_foreign_keys_and_lock_private_schema.sql`

These files are tracked for reproducibility; they must not be replayed against the already-migrated production database.
