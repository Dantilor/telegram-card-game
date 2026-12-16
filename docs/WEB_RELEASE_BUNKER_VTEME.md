# WEB release — «Бункер» + «Ты вообще в теме?»

**Date:** 2026-12-16  
**Scope:** production WEB co-host (`play.gamenighthost.ru`) only. Mini App / Yandex / BotFather unchanged.

## Tip / rollback

| Item | Value |
|------|--------|
| Release branch | `release/web-bunker-vteme-on-3038965c` |
| Production base | `3038965c` (`release/api-bunker-vteme-on-c5ef1bc9` live API tip) |
| Rollback | `rollback/web-before-bunker-vteme-3038965c` → `3038965c` |
| Note | Bunker engine/migrations already on base tip; create uses shared `premiumCaller` (Telegram + WEB Premium), same pattern as sled/doubles |

## What shipped (WEB)

- Catalog: Бункер + Ты вообще в теме? before Мафия Lite; catalog covers; `ОНЛАЙН` pills (fixed mobile stretch); who-is-who / russia-travel as normal grid cards.
- Card body height aligned with Ассоциации on mobile (title/desc clamp).
- Routes `/bunker`, `/v-teme` with WEB isolation (nav pills, bunker full-bleed breakout from site `.content`, counter chrome).
- Bunker lobby: no «Пригласить друзей» CTA.
- Premium bottom/header nav hidden when `isPremium`.
- Create room: Premium via shared `premiumCaller` (WEB session or Telegram initData); join/guest free.
- Assets: `public/bunker/**`, `public/v-teme/**` (incl. `bunker/art/catalog-cover.jpg`).

## Backend (already prepared)

- Mount `/api/games/bunker` already on `3038965c`; create/join wiring uses `premiumCaller` for WEB Premium.
- Migration files `029_bunker.sql` / `030_bunker_app_grants.sql` already on tip (applied on prod). **No new DB apply in this release.**

## Explicitly not changed

Mini App production, Yandex Cloud, load optimizations, Premium tariffs/payments, auth/user data, DNS/CDN/deploy machinery, unrelated games redesign.

## Deploy

Timeweb app **3706** / `gamenight-api`: `Dockerfile.production` from release tip (rebuild on branch push). Env flags unchanged (`GNH_WEB_ENABLED` / `GNH_SERVE_WEB_STATIC` already on). **Do not auto-publish — operator deploys manually.**

## Smoke after deploy

1. `https://play.gamenighthost.ru/games` — both cards visible, online pills compact on mobile, card bodies match Ассоциации height.
2. `/bunker`, `/v-teme` open; bunker hero full-bleed (not inset); Back/Home readable.
3. Bunker lobby shows room code without «Пригласить друзей».
4. `POST /api/games/bunker/sync` and v-teme sync respond (not Express 404).
5. Catalog / evening / other games still load; Premium nav absent for Premium users.
