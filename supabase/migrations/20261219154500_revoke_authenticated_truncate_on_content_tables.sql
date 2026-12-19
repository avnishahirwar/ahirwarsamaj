-- TRUNCATE bypasses row-level security. Authenticated members should not
-- have table-wide destructive/trigger privileges on moderation-managed content.
-- Preserve existing SELECT/INSERT/UPDATE/DELETE permissions and all RLS policies.

REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.community_directory,
  public.community_events,
  public.membership_plans,
  public.reports,
  public.stories
FROM authenticated;

DO $verification$
BEGIN
  IF has_table_privilege('authenticated', 'public.community_directory', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.community_events', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.membership_plans', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.reports', 'TRUNCATE')
    OR has_table_privilege('authenticated', 'public.stories', 'TRUNCATE')
  THEN
    RAISE EXCEPTION 'Authenticated role still has TRUNCATE access to a community content table';
  END IF;

  IF NOT (
    SELECT bool_and(relrowsecurity)
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relname = ANY (ARRAY[
        'community_directory',
        'community_events',
        'membership_plans',
        'reports',
        'stories'
      ])
  ) THEN
    RAISE EXCEPTION 'RLS must remain enabled on every affected table';
  END IF;
END;
$verification$;
