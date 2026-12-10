# Mini App — правила CDN и браузерного кэша

Подготовлено локально. **Не применять** к Selectel / Timeweb без явного разрешения владельца.

## Цели

| Ресурс | Цель | Cache-Control (рекомендация) |
|---|---|---|
| `index.html` | Всегда актуальная оболочка + entry inject | `no-cache, no-store, must-revalidate` |
| `deployment-info.json` | Мгновенная сверка tip | `no-cache, no-store, must-revalidate` |
| `/assets/*-[hash].js`, `/assets/*-[hash].css` | Долгий кэш, immutable | `public, max-age=31536000, immutable` |
| Хешированные картинки/шрифты в `/assets/` | То же | `public, max-age=31536000, immutable` |
| Telegram SDK self-host (`telegram-web-app.js`) | Средний кэш (может обновляться без hash) | `public, max-age=86400` |
| `/api/me`, `/api/legal/me`, Premium, платежи | Никогда не кэшировать на CDN/edge | `no-store` (уже на API) |
| `/api/plans` | Цены только с сервера; браузерный short revalidate ок | `no-cache` (уже на API) |
| `/api/public-stats` | Публичный счётчик | `public, max-age=60` (уже на API) |
| Публичные legal docs с `?version=` | Долгий кэш | `public, max-age=86400` (уже на API) |

## Selectel (рекомендации, без изменений сейчас)

1. Для hashed `/assets/*`: `Cache-Control: public, max-age=31536000, immutable` + сжатие br/gzip.
2. **Не** раздавать `index.html` с `max-age=60` как сейчас на edge, если HTML живёт на origin Timeweb — HTML должен идти с origin с `no-store`.
3. При публикации: сначала залить новые hashed assets, затем атомарно обновить `index.html` на origin.
4. Старые hashed файлы оставлять ≥ 7 дней (совместимость открытых WebView со старым HTML).

## Браузер / Telegram WebView

- Meta `Cache-Control: no-cache` в `index.html` сохраняем.
- Service Worker **не** вводить без отдельной задачи (риск stale shell).
- `sessionStorage` `gnh_cdn_down` TTL = 25s (клиентский fallback Selectel → origin).

## Совместимость старых и новых сборок

1. Новые assets появляются под новыми hash-именами.
2. Старый `index.html` продолжает ссылаться на старые hashes, пока WebView не обновит shell.
3. Chunk recovery (`_gnh_bundle_refresh`) + notice — страховка при 404 chunk.
4. Откат: вернуть предыдущий `index.html` (+ `deployment-info.json`); assets старого tip не удалять сразу.

## Что нельзя кэшировать на edge

- Любые ответы с `x-telegram-init-data`
- `/api/me`, `/api/premium-status`, `/api/legal/me`, payment create/status
- Персонализированные WEB-link / devices endpoints
