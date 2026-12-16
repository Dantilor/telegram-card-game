# WEB release — «Бункер» + «Ты вообще в теме?»

**Date:** 2026-12-16  
**Scope:** production WEB co-host (`play.gamenighthost.ru`) only. Mini App / Yandex / BotFather unchanged.

## Tip / rollback

| Item | Value |
|------|--------|
| Release branch | `release/web-bunker-vteme-on-c5ef1bc9` |
| Feature commits | `84d8191b` (ship), `917af328` (V-teme chrome tsc) |
| Base (pre-release WEB tip) | `c5ef1bc9` (`release/web-year-parents-title-on-21377db6`) |
| Rollback tag | `rollback/web-before-bunker-vteme-c5ef1bc9` → `c5ef1bc9` |
| Live API already had bunker | `3038965c` on `release/api-bunker-vteme-on-c5ef1bc9` (migrations 029/030 applied) |

## What shipped (WEB)

- Catalog: Бункер + Ты вообще в теме? before Мафия Lite; square catalog covers; `ОНЛАЙН` pills (fixed mobile stretch); who-is-who / russia-travel as normal grid cards.
- Routes `/bunker`, `/v-teme` with WEB isolation (nav pills, bunker counter chrome).
- Premium bottom/header nav hidden when `isPremium`.
- Create room: Premium via shared `premiumCaller` (WEB session or Telegram initData); join/guest free.
- Assets: `public/bunker/**`, `public/v-teme/**` (incl. `bunker/art/catalog-cover.jpg`).

## Backend (already prepared)

- Mount `/api/games/bunker`; v-teme create uses `premiumCaller` for WEB Premium.
- Migration files `029_bunker.sql` / `030_bunker_app_grants.sql` kept in tree (already applied on prod). **No new DB apply in this release.**

## Explicitly not changed

Mini App production, Yandex Cloud, load optimizations, Premium tariffs/payments, auth/user data, DNS/CDN/deploy machinery, unrelated games redesign.

## Deploy

Timeweb app **3706** / `gamenight-api`: `Dockerfile.production` from release tip (rebuild on branch push). Env flags unchanged (`GNH_WEB_ENABLED` / `GNH_SERVE_WEB_STATIC` already on).

## Smoke after deploy

1. `https://play.gamenighthost.ru/games` — both cards visible, online pills compact on mobile.
2. `/bunker`, `/v-teme` open; Back/Home readable.
3. `POST /api/games/bunker/sync` and v-teme sync respond (not Express 404).
4. Catalog / evening / other games still load; Premium nav absent for Premium users.
