# Аудит ссылок после cutover Mini App → Yandex (2026-12-10)

**Production Mini App URL:** `https://gamenight-miniapp-test.website.yandexcloud.net/`  
**Scope:** только аудит. Env Timeweb / BotFather / DNS **не менялись этим документом**.

## Классификация хостов

| Хост | Роль | Действие |
|---|---|---|
| `gamenight-miniapp-test.website.yandexcloud.net` | **Production Mini App** (BotFather Menu Button) | Держать; релизы только через Yandex OS workflow |
| `dantilor-telegram-card-game-3706.twc1.net` / `play.gamenighthost.ru` (API paths) | **Backend API** | Не менять |
| `play.gamenighthost.ru/` (HTML `data-gnh-shell="web"`) | **WEB-сайт** | Не путать с Mini App; оставить |
| `dantilor-telegram-card-game-a2cc.twc1.net` | Legacy Mini App (Timeweb static + Selectel) | Rollback target; не удалять до soak |
| `dantilor.github.io` | Исторический Mini App / CORS default | Не production; не трогать API defaults без OK |
| `telegram-card-game.onrender.com` | Исторический API | Заблокирован в клиенте (`apiBase.ts`) |
| `*.selcdn.net` (Selectel) | CDN старых a2cc HTML | Нужен, пока живы старые сессии a2cc |
| `*.twcstorage.ru` | Тестовый Timeweb S3 website | Не production; вывести после подтверждения неиспользования |

## Где ищутся «кнопки запуска» и deep links

### BotFather Menu Button
Единственный боевой вход в Mini App после cutover. Задаётся **вне репозитория**.  
Откат: снова `https://dantilor-telegram-card-game-a2cc.twc1.net/`.

### `/start` бота (`server/src/bot.ts`)
- Текст приветствия **без** `web_app` inline-кнопки.
- Клавиатура снимается; menu button чата → `default` / глобально `commands`.
- **`WEBAPP_URL` в `/start` не подставляется** (нет `WebAppInfo` кнопки в коде).
- Рефералки: `https://t.me/<bot>?start=ref_<id>` — deep link на бота, не на static host.

### `WEBAPP_URL` (Timeweb API env)
Используется в `server/src/corsOrigins.ts` → добавляет origin в CORS allow-list.  
**Нужно согласовать с владельцем:** значение должно быть Yandex URL (или origin уже есть в `CORS_ORIGIN`).  
Агент **не** меняет Timeweb UI без отдельного OK.

### `YOOKASSA_RETURN_URL` (Timeweb API env)
`server/src/routes/yookassa.ts` → `confirmation.return_url`.  
Если всё ещё a2cc/GitHub — после оплаты пользователь вернётся на старый Mini App.  
**Критичный owner-step** (отдельное разрешение): выставить  
`https://gamenight-miniapp-test.website.yandexcloud.net/`  
(ЮKassa **webhook** URL на API — не менять.)

### Рассылки / admin inline-кнопки
`server/src/routes/admin.ts` принимает `buttonUrl` с клиента админки. Хардкода a2cc/GitHub в коде нет.  
Риск: **исторические** рассылки уже ушедшие в чаты с старым URL; новые рассылки должен слать оператор с Yandex/`t.me` ссылками.

### Приглашения в комнаты (клиент)
Infected / Doubles / Mafia Shadows используют `location.origin` + hash route.  
На Yandex origin автоматически корректный. Старые сообщения с a2cc URL остаются валидны, пока a2cc жив.

### WEB promo из Mini App
`WEB_PROMO_URL = https://play.gamenighthost.ru/` — это **WEB**, не Mini App. Менять не нужно.

## Жёстко прошитые адреса в актуальном коде (workspace `main`)

| Находка | Файлы | Вердикт |
|---|---|---|
| a2cc hostname | — (0 hits в src/server/scripts) | OK: не зашит |
| Yandex prod URL | пока только в новых ops/scripts константах | Добавлено для релизов |
| `dantilor.github.io` | `corsOrigins.ts` default; measure scripts; `package.json` homepage | CORS default можно оставить; homepage — косметика GH Pages; measure — исторический benchmark |
| Render | blocklist в `apiBase.ts` / tests / config | Оставить как защиту |
| Selectel CDN | отсутствует в текущем Mini App build path на `main`; константа legacy в config | Не включать в Yandex build |
| Timeweb S3 `twcstorage.ru` | 0 hits в prod-коде | Только тестовая инфра |
| API 3706 | `miniapp-production-config`, CI, guards | Правильно (Backend) |

## Owner checklist (без выполнения агентом)

1. Сверить в Timeweb UI фактические `WEBAPP_URL`, `YOOKASSA_RETURN_URL`, `CORS_ORIGIN` (скрин/копия).  
2. Если `YOOKASSA_RETURN_URL` ≠ Yandex → запланировать отдельный OK на смену.  
3. Убедиться, что тестовый бот больше не указывает на prod Yandex bucket (или осознанно шарит).  
4. Не удалять a2cc / Selectel до § decommission soak.
