-- «Бункер» (bunker_*) — new tables only.
-- Apply to production PostgreSQL only with explicit owner approval.
-- Grants current_user only. Production API role grants: 030_bunker_app_grants.sql.

begin;

create table if not exists public.bunker_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  state jsonb not null,
  host integer,
  version integer not null default 0 check (version >= 0),
  touched_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  created_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  expires_at bigint not null
);

create index if not exists idx_bunker_rooms_touched_at on public.bunker_rooms (touched_at);
create index if not exists idx_bunker_rooms_expires_at on public.bunker_rooms (expires_at);

create table if not exists public.bunker_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.bunker_rooms(id) on delete cascade,
  player_key integer not null,
  token text not null unique,
  name text not null,
  avatar integer not null default 0 check (avatar >= 0 and avatar < 8),
  seen bigint not null,
  telegram_id bigint,
  joined_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  unique (room_id, player_key)
);

create index if not exists idx_bunker_players_room on public.bunker_players (room_id, joined_at);
create index if not exists idx_bunker_players_seen on public.bunker_players (seen);

alter table public.bunker_rooms enable row level security;
alter table public.bunker_players enable row level security;
revoke all on table public.bunker_rooms from public;
revoke all on table public.bunker_players from public;
grant all on table public.bunker_rooms to current_user;
grant all on table public.bunker_players to current_user;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.bunker_rooms from anon';
    execute 'revoke all on table public.bunker_players from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.bunker_rooms from authenticated';
    execute 'revoke all on table public.bunker_players from authenticated';
  end if;
end $$;

commit;
