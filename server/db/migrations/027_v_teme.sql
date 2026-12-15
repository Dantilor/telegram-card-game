-- «Ты вообще в теме?» (vteme_*) — new tables only (vteme_rooms / vteme_players).
-- Apply to production PostgreSQL only with explicit owner approval.
-- Grants current_user only. Production API role grants: 028_vteme_app_grants.sql.

begin;

create table if not exists public.vteme_rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9]{6}$'),
  state jsonb not null,
  host uuid,
  version integer not null default 0 check (version >= 0),
  touched_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint),
  created_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint)
);

create index if not exists idx_vteme_rooms_touched_at on public.vteme_rooms (touched_at);

create table if not exists public.vteme_players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.vteme_rooms(id) on delete cascade,
  token text not null unique,
  name text not null,
  avatar integer not null default 0 check (avatar >= 0 and avatar < 8),
  seen bigint not null,
  telegram_id bigint,
  joined_at bigint not null default ((extract(epoch from clock_timestamp()) * 1000)::bigint)
);

create index if not exists idx_vteme_players_room on public.vteme_players (room_id, joined_at);
create index if not exists idx_vteme_players_seen on public.vteme_players (seen);

alter table public.vteme_rooms
  drop constraint if exists vteme_rooms_host_fkey;
alter table public.vteme_rooms
  add constraint vteme_rooms_host_fkey
  foreign key (host) references public.vteme_players(id)
  on delete set null deferrable initially deferred;

alter table public.vteme_rooms enable row level security;
alter table public.vteme_players enable row level security;
revoke all on table public.vteme_rooms from public;
revoke all on table public.vteme_players from public;
grant all on table public.vteme_rooms to current_user;
grant all on table public.vteme_players to current_user;

do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on table public.vteme_rooms from anon';
    execute 'revoke all on table public.vteme_players from anon';
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    execute 'revoke all on table public.vteme_rooms from authenticated';
    execute 'revoke all on table public.vteme_players from authenticated';
  end if;
end $$;

commit;
