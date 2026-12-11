# WEB evening rooms — server auth plan (requires owner OK before API deploy)

## Finding

Production handlers for Mystery / Snowflake (`server/src/evening/*/routes.ts` as shipped for Mini App) accept **only** `x-telegram-init-data` for Premium create and optional `telegram_id` binding.

WEB party games (Infected, Doubles, …) already use `callerIsPremium` / `optionalVerifiedTelegramId` from `server/src/auth/premiumCaller.ts` (`resolveAuth`: Mini initData **or** WEB session cookie + CSRF **or** anonymous WEB account).

Without the same dual-auth on evening routes, WEB hosts cannot create rooms with a real WEB Premium session (create stays 403 / unauthenticated).

## Proposed change (already prepared on `feature/web-evening-under-the-tree` for isolated test)

1. Mount routers in `server/src/main.ts`:
   - `POST /api/games/new-year-mystery`
   - `POST /api/games/last-snowflake/:op`
2. Replace Telegram-only Premium helpers with:
   - `callerIsPremium(req)` from `premiumCaller.ts` on `create`
   - `optionalVerifiedTelegramId(req)` for optional metadata (nullable; guests stay token-based)
3. Do **not** re-run migrations 025 / 026 (already applied on prod).
4. Do **not** change tables, GRANT, RLS, tariffs, YooKassa, or Mini App deploy.

## Safe rollout

1. Owner OK for API deploy.
2. Deploy API build that includes the patched evening routes (same binary as other party games).
3. Smoke: Mini App create (initData) + WEB Premium create (cookie/CSRF) + free guest join by code both ways.
4. Keep WEB static publish as a **separate** owner OK (this branch).

## Out of scope without further OK

- Production PostgreSQL changes
- New room tables / incompatible invite codes
- Premium / payment / auth rewrites
