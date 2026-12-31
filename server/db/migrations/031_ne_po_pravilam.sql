-- Only the two game services use these tables. Run as the table owner before deploying them.
BEGIN;
CREATE TABLE IF NOT EXISTS public.npp_rooms (
  platform text NOT NULL CHECK (platform IN ('web', 'mini')),
  code text NOT NULL CHECK (code ~ '^[0-9]{6}$'),
  creation_key text,
  state json NOT NULL,
  revision bigint NOT NULL DEFAULT 1,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (platform, code),
  UNIQUE (platform, creation_key)
);
CREATE INDEX IF NOT EXISTS npp_rooms_expiry ON public.npp_rooms (expires_at);

-- A profile holds only game statistics, unlocked titles and the recent trial deck.
CREATE TABLE IF NOT EXISTS public.npp_profiles (
  platform text NOT NULL CHECK (platform IN ('web', 'mini')),
  player_key text NOT NULL,
  data json NOT NULL,
  PRIMARY KEY (platform, player_key)
);

DO $$
DECLARE
  rel text;
  visitor text;
BEGIN
  FOREACH rel IN ARRAY ARRAY['npp_rooms','npp_profiles'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',rel);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC',rel);
    FOREACH visitor IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT FROM pg_roles WHERE rolname=visitor) THEN
        EXECUTE format('REVOKE ALL ON public.%I FROM %I',rel,visitor);
      END IF;
    END LOOP;
    IF EXISTS (SELECT FROM pg_roles WHERE rolname='gnh_app') THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO gnh_app',rel);
      EXECUTE format('DROP POLICY IF EXISTS npp_backend ON public.%I',rel);
      EXECUTE format('CREATE POLICY npp_backend ON public.%I FOR ALL TO gnh_app USING (true) WITH CHECK (true)',rel);
    END IF;
  END LOOP;
END $$;
COMMIT;
