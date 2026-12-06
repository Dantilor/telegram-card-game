# Mini App — ветки, production-база и безопасный релиз

## Актуальная production-база (подтверждено 2026-12-07)

| Слой | Ветка / коммит | Назначение |
|---|---|---|
| **Source (исходники)** | `aae12ac6356b1f1d89725e2cc7c5cd811f7e7a19` (`stable/miniapp-source-aae12ac`) | Воспроизводимая исходная база текущего рабочего Mini App |
| **Static (Timeweb)** | `prepare/timeweb-static-miniapp-prod-mode-20261127` @ `01d3a93c` | Фактический production на Timeweb |
| **Связь** | `deployment-info.json` → `source_commit: aae12ac…` | Static собран из source; одинаковый CSS hash **недостаточен** без проверки HTML/JS/экранов |

Не считать `main` production-базой Mini App: `main` отстаёт и содержит устаревший cold-start (PR #10 / `d3dca097`).

## Локальные рабочие ветки (после восстановления)

| Ветка | Коммит | Содержание |
|---|---|---|
| `stable/miniapp-source-aae12ac` | `aae12ac` | Чистая production source-база |
| `fix/miniapp-cold-start-safe-on-aae12ac` | `65374f67` | Только безопасный cold-start (shell + CSS в `<head>`) |
| `dev/miniapp-active-base` | `307b0cce` | **Активная база разработки**: safe cold-start + согласованные UI-правки сессии |
| `wip/session-online-nav-ui-20261207` | `e3f91dfb` | Резерв сессионных UI-правок (поверх старого cold-start `30d339cc`) |
| `fix/miniapp-cold-start-on-aae12ac-prod` | `30d339cc` | Сломанный cold-start source (CSS в конец body + early `web_app_ready`) — **не публиковать** |
| `prepare/timeweb-static-miniapp-cold-start-on-prod-mode-20261207` | `9723085f` | Сломанная static-сборка — откат на Timeweb уже выполнен |

## Правила для агентов и разработчиков

1. **Всегда определять актуальную production-базу** через Timeweb tip + `deployment-info.json.source_commit`, затем сверять HTML/экраны локально.
2. **Не брать устаревшие ветки** (`main`, старые `prepare/*`, WIP без проверки) как базу для Mini App.
3. **Любые изменения сначала локально**: `npm run build:miniapp:production` + визуальная проверка ключевых экранов.
4. **Визуальные регрессии**: после исчезновения `#gnh-start` интерфейс должен совпадать с production; непредвиденные отличия — блокер.
5. **Точка отката**: перед манипуляциями — локальные теги/ветки `backup/*` и копия незакоммиченных файлов. Без `git reset --hard`, `git clean`, force push.
6. **Не публиковать на Timeweb / WEB / API / бота / БД без явного разрешения владельца.**
7. **Не мержить скомпилированную статику** (`assets/*` prepare-веток) в исходный код.
8. **Не менять дизайн «заодно»** в задачах на cold-start / инфраструктуру.

## Cold-start: что можно / нельзя

**Можно (перенесено в safe-ветку):**

- HTML-оболочка `#gnh-start` + кнопка «Повторить»
- `try/catch` вокруг `localStorage`
- preload `telegram-web-app.js`
- `subscribeTelegramSdkReady` **вместе с** `whenTelegramSdkReady(3500)`
- устойчивость `telegramInitCache` к бросающему getter `sessionStorage`

**Нельзя (сломало UI в `9723085`):**

- Перенос entry CSS из `<head>` в конец `<body>` в `build-miniapp-production.mjs`
- Ранний `TelegramWebviewProxy.postEvent('web_app_ready')` / `external.notify` / `postMessage` до появления `Telegram.WebApp`
- Удаление timeout-fallback `whenTelegramSdkReady(3500)` без замены

## Синхронизация `main` (план, без авто-мержа)

1. Сохранить WEB-изменения, уникальные для `main` / WEB-репозитория, отдельной веткой.
2. Перебазировать / смержить **только исходники** Mini App с `dev/miniapp-active-base` (или `aae12ac` + нужные коммиты).
3. Не переносить содержимое `prepare/timeweb-static-*` в `main`.
4. Выполнять только по запросу владельца; без force push.

## Локальная проверка для владельца

```bash
cd /Users/daniilkulesov/Desktop/telegram-card-game-cold-start-safe
# или active-base с UI-правками:
# cd /Users/daniilkulesov/Desktop/telegram-card-game-active-base
npm run build:miniapp:production
npx vite preview --outDir dist --host 127.0.0.1 --port 4177
```

Эталонные скриншоты production:  
`/Users/daniilkulesov/Desktop/gnh-visual-compare-20261207/results/baseline-prod-01d3a93/`

Резерв сессии:  
`/Users/daniilkulesov/Desktop/gnh-session-backup-20261207-003614/`
