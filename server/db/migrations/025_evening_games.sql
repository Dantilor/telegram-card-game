-- Evening under the tree: New Year Mystery + Last Snowflake
-- Local / test PostgreSQL only. Do not apply to production without owner approval.
-- Next migration after 024* web telegram devices (prod API tip aac5860).
-- Numbered 025 to avoid clash with 012_web_sessions.sql / 013_web_session_profile.sql.

begin;

-- ─── Mystery (nym_*) ─────────────────────────────────────────────────────────
create table if not exists public.nym_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-F0-9]{6}$'),
  stage integer not null default -1,
  deadline bigint,
  version integer not null default 1,
  shared_json jsonb not null default '[]'::jsonb,
  ready_tokens_json jsonb not null default '[]'::jsonb,
  messages_json jsonb not null default '[]'::jsonb,
  touched_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  created_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint)
);

create index if not exists idx_nym_rooms_touched_at on public.nym_rooms (touched_at);

create table if not exists public.nym_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.nym_rooms(id) on delete cascade,
  token text not null unique,
  name text not null,
  is_host boolean not null default false,
  seat integer not null check (seat >= 0),
  first_guess integer,
  vote_json jsonb,
  telegram_id bigint,
  last_message_at bigint,
  joined_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  constraint nym_players_room_name_unique unique (room_id, name),
  constraint nym_players_room_seat_unique unique (room_id, seat)
);

create index if not exists idx_nym_players_room on public.nym_players (room_id, seat);

alter table public.nym_rooms enable row level security;
alter table public.nym_players enable row level security;
revoke all on table public.nym_rooms from public;
revoke all on table public.nym_players from public;
grant all on table public.nym_rooms to current_user;
grant all on table public.nym_players to current_user;

-- ─── Snowflake (lsf_*) ───────────────────────────────────────────────────────
create table if not exists public.lsf_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-F0-9]{6}$'),
  stage text not null default 'lobby'
    check (stage in ('lobby', 'round', 'results', 'finished')),
  round integer not null default 0 check (round >= 0),
  deadline bigint,
  host_player_id uuid,
  moves_json jsonb not null default '{}'::jsonb,
  winners_json jsonb not null default '[]'::jsonb,
  version integer not null default 1,
  touched_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  created_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint)
);

create index if not exists idx_lsf_rooms_touched_at on public.lsf_rooms (touched_at);

create table if not exists public.lsf_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.lsf_rooms(id) on delete cascade,
  token text not null unique,
  name text not null,
  avatar text not null,
  balance integer not null default 10,
  change integer not null default 0,
  telegram_id bigint,
  joined_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  constraint lsf_players_room_name_unique unique (room_id, name)
);

create index if not exists idx_lsf_players_room on public.lsf_players (room_id, joined_at);

alter table public.lsf_rooms
  drop constraint if exists lsf_rooms_host_player_id_fkey;
alter table public.lsf_rooms
  add constraint lsf_rooms_host_player_id_fkey
  foreign key (host_player_id) references public.lsf_players(id)
  on delete set null deferrable initially deferred;

alter table public.lsf_rooms enable row level security;
alter table public.lsf_players enable row level security;
revoke all on table public.lsf_rooms from public;
revoke all on table public.lsf_players from public;
grant all on table public.lsf_rooms to current_user;
grant all on table public.lsf_players to current_user;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.nym_rooms from anon';
    execute 'revoke all on table public.nym_players from anon';
    execute 'revoke all on table public.lsf_rooms from anon';
    execute 'revoke all on table public.lsf_players from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.nym_rooms from authenticated';
    execute 'revoke all on table public.nym_players from authenticated';
    execute 'revoke all on table public.lsf_rooms from authenticated';
    execute 'revoke all on table public.lsf_players from authenticated';
  end if;
end $$;

commit;
