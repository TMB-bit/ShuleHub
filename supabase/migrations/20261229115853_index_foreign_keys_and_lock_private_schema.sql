-- Add covering indexes for every foreign key in the application schemas.
-- This is additive: no table rows or foreign-key definitions are changed.
DO $migration$
DECLARE
  fk record;
  index_name text;
BEGIN
  FOR fk IN
    SELECT
      n.nspname AS schema_name,
      c.relname AS table_name,
      con.conkey,
      string_agg(format('%I', a.attname), ', ' ORDER BY k.ord) AS columns_sql,
      string_agg(a.attname, '_' ORDER BY k.ord) AS columns_name
    FROM pg_constraint con
    JOIN pg_class c ON c.oid = con.conrelid
    JOIN pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN LATERAL unnest(con.conkey) WITH ORDINALITY k(attnum, ord)
    JOIN pg_attribute a ON a.attrelid = c.oid AND a.attnum = k.attnum
    WHERE con.contype = 'f'
      AND n.nspname IN ('public', 'private')
      AND NOT EXISTS (
        SELECT 1 FROM pg_index i
        WHERE i.indrelid = con.conrelid
          AND i.indisvalid AND i.indisready AND i.indpred IS NULL
          AND (
            SELECT array_agg(x.attnum::smallint ORDER BY x.ord)
            FROM unnest(i.indkey) WITH ORDINALITY x(attnum, ord)
            WHERE x.ord <= cardinality(con.conkey)
          ) = con.conkey
      )
    GROUP BY n.nspname, c.relname, con.conkey
  LOOP
    index_name :=
      left('idx_fk_' || fk.table_name || '_' || fk.columns_name, 48)
      || '_' || substr(md5(fk.schema_name || '.' || fk.table_name || ':' || fk.columns_name), 1, 10);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON %I.%I (%s)',
      index_name, fk.schema_name, fk.table_name, fk.columns_sql);
  END LOOP;
END
$migration$;

-- Backend-only schema: no direct client access is required.
REVOKE USAGE ON SCHEMA private FROM anon, authenticated;
ALTER TABLE private.student_number_sequences ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE private.student_number_sequences FROM anon, authenticated, service_role;

-- Make the intended server-only access model explicit for internal tables.
REVOKE ALL ON TABLE
  public.school_site_ready_email_deliveries,
  public.staff_accounts,
  public.staff_credentials,
  public.staff_login_attempts,
  public.staff_sessions,
  public.welcome_email_deliveries
FROM anon, authenticated;
