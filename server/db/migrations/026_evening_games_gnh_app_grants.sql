-- Grants and RLS policies for gnh_app on evening game tables (public.nym_*, public.lsf_*).
-- Companion to 025_evening_games.sql — same pattern as 011_party_app_grants.sql.
-- Adds permissions ONLY for the four new evening tables. Does not alter existing party grants.
-- Apply as table owner AFTER 025. Do not apply without owner approval.
-- Safe to run again.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gnh_app') THEN
    RAISE EXCEPTION 'role gnh_app does not exist';
  END IF;
END $$;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.nym_rooms, public.nym_players,
  public.lsf_rooms, public.lsf_players
TO gnh_app;

DO $$
DECLARE
  rel text;
BEGIN
  FOREACH rel IN ARRAY ARRAY[
    'nym_rooms', 'nym_players',
    'lsf_rooms', 'lsf_players'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS party_gnh_app_backend ON public.%I', rel);
    EXECUTE format(
      'CREATE POLICY party_gnh_app_backend ON public.%I FOR ALL TO gnh_app USING (true) WITH CHECK (true)',
      rel
    );
  END LOOP;
END $$;

COMMIT;
