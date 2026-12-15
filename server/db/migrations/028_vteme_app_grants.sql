-- Grants and RLS policies for the API role on «Ты вообще в теме?» tables.
-- Apply as the table owner after 027_v_teme.sql and after role gnh_app exists.
-- gnh_app does not bypass RLS, so GRANT alone is not enough.
-- Does not touch other games' tables. Safe to run again.

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gnh_app') THEN
    RAISE EXCEPTION 'role gnh_app does not exist';
  END IF;
  IF to_regclass('public.vteme_rooms') IS NULL OR to_regclass('public.vteme_players') IS NULL THEN
    RAISE EXCEPTION 'vteme tables missing — apply 027_v_teme.sql first';
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.vteme_rooms,
  public.vteme_players
TO gnh_app;

DO $$
DECLARE
  rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['vteme_rooms', 'vteme_players']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS vteme_gnh_app_backend ON %I', rel);
    EXECUTE format(
      'CREATE POLICY vteme_gnh_app_backend ON %I FOR ALL TO gnh_app USING (true) WITH CHECK (true)',
      rel
    );
  END LOOP;
END $$;
