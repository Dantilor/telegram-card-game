# Mini App cold-start optimization — 2026-12-10

**Branch / worktree:** `fix/miniapp-coldstart-opt-acbbee08-20261210`  
**Base:** production source `acbbee08` (live static tip `0db815e3`)  
**Не смешано** с evening/new-games (`303498dd`).  
**Production не публиковался.**

## Stage 1 — сеть (подтверждение)

Источник: `/tmp/gnh-opt-net-20261210023031/STAGE1_NETWORK_REPORT.json` + prior `/tmp/gnh-perf-audit-20261210/summary.json`.

Ограничение: замеры с **одного egress** (dev Mac). Это не доказательство глобального отказа Timeweb. DoH Cloudflare/Google дали независимое DNS; Yandex DoH с этой сети оборвался.

| Цель | Наблюдение |
|---|---|
| DNS a2cc / 3706 | Стабильно `178.209.127.53` / `201.24.48.17` (local dig + CF/Google DoH) |
| DNS Selectel | Anycast: dig → `151.236.115.222`, DoH → `185.31.113.62` |
| `play.gamenighthost.ru` | A = `201.24.48.17` (**тот же IP, что API 3706**) |
| `/api/plans` tech + play | HTTP 200, TTFB ~0.5s (когда TCP/TLS проходит) |
| `/health`, `/api/health` | Часто **TCP timeout** с этого egress (не путать с DNS) |
| TW a2cc HTML/JS | Высокая доля timeout (prior: HTML ~40%, JS ~60%); сейчас HTML 2/3 OK, 1× `tcp_timeout`, TTFB~0.53s |
| Selectel CDN JS | Сейчас 3/3 OK, TTFB~0.53s; prior 10/10 HIT/br |
| API `/api/plans` tech/play | 2/3 и 1/3 OK; сбои = `tcp_timeout` (не DNS) |
| `/api/me` без initData | Ожидаемо не 200 (auth) — не считать downtime |

**Вывод:** медленный/зависающий cold start связан с **нестабильным TCP/TLS к Timeweb origin/API**, а не с Render. CDN обычно жив; sticky `gnh_cdn_down` надолго вреден.

## Stage 2 — клиентские изменения

| Изменение | Файл | Эффект |
|---|---|---|
| Critical GET 2×2.8s; background 2×3.5s | `src/lib/fetchWithRetry.ts` | Меньше блокировки мёртвым путём (~5.9s / ~7.4s worst vs ~8.4s / ~16s) |
| Legal GET через `fetchGetWithRetry` + POST timeout | `src/legal/LegalProvider.tsx` | Нет бесконечного hang `/api/legal/me` |
| Single-flight + idle defer legal/me | тот же | Нет дубля mount+SDK; Home не ждёт legal |
| `fetchPublicUserCount` dedupe | `src/lib/publicStatsCatalog.ts`, `HomeWelcomeTop.tsx` | Один `/api/public-stats` |
| CDN-down TTL 25s | `cdnDown.ts`, `index.html` | Быстрее re-probe Selectel |
| Shell retry 6s + error on SCRIPT/LINK | `index.html` | Нет «вечной» загрузки без кнопки |

Сохранено: серверная проверка Premium/`/api/me`, consent gate, Render blocklist, no early `web_app_ready`, CSS в `<head>` на prod build.

Уже было на `acbbee08`: `fetchPlansCatalog`, hybrid CDN fallback, chunk recovery.

## Stage 3 — кэш (только документы)

`docs/ops/MINIAPP_CACHE_RULES.md` — правила для Selectel/браузера/API. **Настройки Selectel/Timeweb не менялись.**

## Stage 4 — Yandex Cloud

`docs/ops/yandex-cloud-miniapp/` — nginx (HTTP/2, gzip, Cache-Control), bootstrap, atomic publish/rollback. **SSH не использовался.**

## Stage 5 — тесты (локально)

- vitest: fetchWithRetry, publicStatsCatalog, cdnDown, legalClient, homeColdStart, noGoogleFonts, api.auth — **pass**
- `npm run build:miniapp:production` — см. лог сборки в отчёте агента

Полный e2e Telegram/Premium/платежи в бою **не запускались** (ограничение: не публиковать / не менять bot). Рекомендуется DevBot + `vite preview` / hybrid CDN sim.

## Измеримый эффект (расчётный, клиент)

| Метрика | До (acbbee08) | После (эта ветка) |
|---|---|---|
| Critical GET worst budget | 2×4000+400 ≈ 8.4s | 2×2800+300 ≈ 5.9s |
| Background GET worst budget | 3×5000+1550 ≈ 16.6s | 2×3500+400 ≈ 7.4s |
| Legal/me hang | unbounded fetch | ≤ critical budget |
| Shell retry UI | 10s | 6s (+ мгновенно при script/link error) |
| CDN sticky down | 60s → origin | 25s → re-probe CDN |

Сетевые timeout Timeweb **не лечатся** только клиентом — нужен стабильный origin (Yandex VM / починка TW) + длинный immutable cache на Selectel (после разрешения).

## Безопасный план развёртывания (только после OK владельца)

1. Code review ветки `fix/miniapp-coldstart-opt-acbbee08-20261210`.
2. Локальный `build:miniapp:production` (+ при необходимости `build:miniapp:cdn-assets`).
3. DevBot / туннель smoke: Home, Premium overlay, legal consent, online room create/join.
4. Prepare static branch **без** evening; сравнить HTML/CSS/JS с tip `0db815e3`.
5. Опубликовать **только** Mini App static (Timeweb a2cc ± Selectel assets) — отдельным разрешением.
6. Не трогать DNS, BotFather, API DB, платежи.
7. Параллельно (отдельное разрешение): bootstrap Yandex VM, shadow publish identical dist, замер RU mobile без VPN.
8. Selectel: выставить immutable на hashed assets (отдельное разрешение).
9. Откат: предыдущий `prepare/*` tip / `rollback` tag.
