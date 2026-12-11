# WEB evening rooms — server auth plan (requires owner OK before API deploy)

## Production API base (stage 2)

| Item | Value |
|------|--------|
| Live API host | Timeweb `3706` |
| Evening tip currently on prod | `f52796ee` (`release/api-evening-on-aac5860-20261209`) |
| Parent evening landing | `ef065d36` on tip `aac5860` + strict-null + grant harden |
| Mini App evening auth today | Telegram `initData` only (via local helpers in routes) |
| Target dual-auth patch base | **`f52796ee`** (do not rebase onto historical `aac5860` alone) |

Migrations `025` / `026` (`nym_*`, `lsf_*`) already applied. **No schema / GRANT / RLS changes.**

## Finding

Production handlers for Mystery / Snowflake (`server/src/evening/*/routes.ts` as shipped for Mini App) accept **only** `x-telegram-init-data` for Premium create and optional `telegram_id` binding.

WEB party games (Infected, Doubles, …) already use `callerIsPremium` / `optionalVerifiedTelegramId` from `server/src/auth/premiumCaller.ts` (`resolveAuth`: Mini initData **or** WEB session cookie + CSRF; invalid initData does **not** fall through to cookies).

Without the same dual-auth on evening routes, WEB hosts cannot create rooms with a real WEB Premium session (create stays 403 / unauthenticated).

## Minimal patch (prepared; not deployed)

Files only:

- `server/src/evening/mystery/routes.ts`
- `server/src/evening/snowflake/routes.ts`

Change: replace Telegram-only Premium helpers with:

- `callerIsPremium(req)` from `premiumCaller.ts` on `create`
- `optionalVerifiedTelegramId(req)` for optional metadata (nullable; guests stay token-based)

Engines, routes paths, room/player JSON, payments, tariffs, sessions, WEB auth, YooKassa — untouched.

Isolated regression / playthrough script: `server/scripts/evening-dual-auth-e2e.mjs` (local API + `gnh_web_local` seed entitlements only).

## Safe rollout (owner OK required)

1. Owner OK for **API** deploy only.
2. Deploy API build that includes the patched evening routes on top of **`f52796ee`**.
3. Smoke: Mini App create (initData) + WEB Premium create (cookie/CSRF) + free guest join by code both ways + Infected create.
4. Keep WEB static publish as a **separate** owner OK (`feature/web-evening-under-the-tree`).
5. Rollback API → previous artifact / tip `f52796ee` (routes-only revert).

## Out of scope without further OK

- Production PostgreSQL changes
- New room tables / incompatible invite codes
- Premium / payment / auth rewrites
- Mini App Yandex / WEB static / DNS
