CREATE TABLE IF NOT EXISTS public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL,
  title text NOT NULL,
  title_en text,
  content text NOT NULL,
  content_en text,
  attachment_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT announcements_branch_school_fk
    FOREIGN KEY (branch_id, school_id)
    REFERENCES public.branches(id, school_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL,
  title text NOT NULL,
  title_en text,
  description text,
  description_en text,
  event_date date NOT NULL,
  image_url text,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT events_branch_school_fk
    FOREIGN KEY (branch_id, school_id)
    REFERENCES public.branches(id, school_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.library (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL,
  title text NOT NULL,
  title_en text,
  form text,
  subject text,
  subject_en text,
  file_type text NOT NULL DEFAULT 'PDF',
  file_url text NOT NULL,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT library_branch_school_fk
    FOREIGN KEY (branch_id, school_id)
    REFERENCES public.branches(id, school_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS announcements_tenant_created_idx
  ON public.announcements (school_id, branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS announcements_public_idx
  ON public.announcements (school_id, is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS events_tenant_date_idx
  ON public.events (school_id, branch_id, event_date);
CREATE INDEX IF NOT EXISTS events_public_date_idx
  ON public.events (school_id, is_published, event_date);
CREATE INDEX IF NOT EXISTS library_tenant_created_idx
  ON public.library (school_id, branch_id, created_at DESC);
CREATE INDEX IF NOT EXISTS library_public_idx
  ON public.library (school_id, is_published, created_at DESC);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.library ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS announcements_public_published_select ON public.announcements;
CREATE POLICY announcements_public_published_select ON public.announcements
  FOR SELECT TO anon, authenticated
  USING (
    is_published
    AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = announcements.school_id AND s.status IN ('trial','active'))
  );

DROP POLICY IF EXISTS announcements_school_managers_all ON public.announcements;
CREATE POLICY announcements_school_managers_all ON public.announcements
  FOR ALL TO authenticated
  USING (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  )
  WITH CHECK (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  );

DROP POLICY IF EXISTS events_public_published_select ON public.events;
CREATE POLICY events_public_published_select ON public.events
  FOR SELECT TO anon, authenticated
  USING (
    is_published
    AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = events.school_id AND s.status IN ('trial','active'))
  );

DROP POLICY IF EXISTS events_school_managers_all ON public.events;
CREATE POLICY events_school_managers_all ON public.events
  FOR ALL TO authenticated
  USING (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  )
  WITH CHECK (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  );

DROP POLICY IF EXISTS library_public_published_select ON public.library;
CREATE POLICY library_public_published_select ON public.library
  FOR SELECT TO anon, authenticated
  USING (
    is_published
    AND EXISTS (SELECT 1 FROM public.schools s WHERE s.id = library.school_id AND s.status IN ('trial','active'))
  );

DROP POLICY IF EXISTS library_school_managers_all ON public.library;
CREATE POLICY library_school_managers_all ON public.library
  FOR ALL TO authenticated
  USING (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  )
  WITH CHECK (
    private.has_school_role(school_id, ARRAY['school_owner'::public.membership_role, 'secretary'::public.membership_role])
    AND private.can_access_branch(branch_id)
  );

REVOKE ALL PRIVILEGES ON public.announcements, public.events, public.library FROM anon, authenticated;
GRANT SELECT ON public.announcements, public.events, public.library TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements, public.events, public.library TO authenticated;
GRANT ALL PRIVILEGES ON public.announcements, public.events, public.library TO service_role;
