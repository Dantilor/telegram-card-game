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
| `fix/miniapp-cold-start-safe-on-aae12ac` | tip ветки | Только безопасный cold-start (shell + CSS в `<head>`, без preload SDK) |
| `dev/miniapp-active-base` | tip ветки | **Активная база разработки**: safe cold-start + согласованные UI-правки сессии |
| `main` | fast-forward на `dev/miniapp-active-base` | Локально синхронизирован со стабильной базой; WEB Mini App-функции из `aae12ac` сохранены |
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
- `subscribeTelegramSdkReady` **вместе с** `whenTelegramSdkReady(3500)`
- устойчивость `telegramInitCache` к бросающему getter `sessionStorage`
- старт `ensureTelegramSdkLoaded` **после** `createRoot(...).render(...)` (не блокирует первый React commit)

**Нельзя:**

- Перенос entry CSS из `<head>` в конец `<body>` в `build-miniapp-production.mjs`
- Ранний `TelegramWebviewProxy.postEvent('web_app_ready')` / `external.notify` / `postMessage` до появления `Telegram.WebApp`
- Удаление timeout-fallback `whenTelegramSdkReady(3500)` без замены
- `<link rel="preload" … telegram-web-app.js>` в `<head>` (на Slow≈500kbps отнимает ~125KB у CSS/JS и даёт ~+2s к homeReady)

## Синхронизация `main` (выполнено локально)

1. Подтверждено: `main` (`d3dca097`) — предок `aae12ac` / `dev/miniapp-active-base` (нечего терять ff-only).
2. Резерв: ветка/тег `backup/main-before-sync-20261207`.
3. Локальный fast-forward `main` → `dev/miniapp-active-base` **без push**.
4. Отдельные WEB-site ветки (`feature/gnh-web-*`) не трогаем; prepare/static не мержим в source.
5. Push `main` — только по явному разрешению владельца.

## Локальная проверка для владельца

**Активная база (для дальнейшей разработки дизайна):**

```bash
cd /Users/daniilkulesov/Desktop/telegram-card-game-active-base
npm run build:miniapp:production
npx vite preview --outDir dist --host 127.0.0.1 --port 4177
```

**Проверка на телефоне / в Telegram WebView без боевого Timeweb:**

1. Поднять preview на `0.0.0.0:4177`.
2. Открыть HTTPS-туннель (`cloudflared tunnel --url http://127.0.0.1:4177`).
3. Открыть URL туннеля на телефоне **или** временно указать его как Web App URL у **тестового** бота (не меняя боевой Menu Button / Timeweb).
4. Боевой Mini App на Timeweb не переключать.

Эталонные скриншоты production:  
`/Users/daniilkulesov/Desktop/gnh-visual-compare-20261207/results/baseline-prod-01d3a93/`

Резерв сессии:  
`/Users/daniilkulesov/Desktop/gnh-session-backup-20261207-003614/`

## Дальнейшая разработка дизайна

Работать **только** от `dev/miniapp-active-base` (или актуального `main` после локального sync).  
Не начинать задачи с `9723085`, `30d339cc`, `658`-cold-start или устаревшего tip без сверки с `deployment-info.json`.
