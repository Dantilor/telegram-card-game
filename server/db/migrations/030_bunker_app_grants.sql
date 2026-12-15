-- Grants and RLS policies for the API role on «Бункер» tables.
-- Apply as the table owner after 029_bunker.sql and after role gnh_app exists.
-- Does not touch other games' tables. Safe to run again.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gnh_app') THEN
    RAISE EXCEPTION 'role gnh_app does not exist';
  END IF;
  IF to_regclass('public.bunker_rooms') IS NULL OR to_regclass('public.bunker_players') IS NULL THEN
    RAISE EXCEPTION 'bunker tables missing — apply 029_bunker.sql first';
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.bunker_rooms,
  public.bunker_players
TO gnh_app;

DO $$
DECLARE
  rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['bunker_rooms', 'bunker_players']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS bunker_gnh_app_backend ON %I', rel);
    EXECUTE format(
      'CREATE POLICY bunker_gnh_app_backend ON %I FOR ALL TO gnh_app USING (true) WITH CHECK (true)',
      rel
    );
  END LOOP;
END $$;
