# Production-архитектура фронтенда (после 2026-12-10)

## Актуальная схема

```text
Telegram клиент
  └─ BotFather Menu Button
       → https://gamenight-miniapp-test.website.yandexcloud.net/
            (Yandex Object Storage website, bucket gamenight-miniapp-test)
            same-origin /assets/* (без Selectel CDN)
            VITE_API_* → https://dantilor-telegram-card-game-3706.twc1.net

Backend (без изменений)
  API 3706 + play.gamenighthost.ru (тот же backend)
  PostgreSQL / Premium / ЮKassa webhooks

WEB-сайт (отдельно от Mini App)
  https://play.gamenighthost.ru/   (shell data-gnh-shell=web)

Rollback Mini App (пока жив)
  https://dantilor-telegram-card-game-a2cc.twc1.net/
```

## Что является source of truth

| Слой | Source of truth |
|---|---|
| Mini App static | Объекты в bucket `gamenight-miniapp-test` + `deployment-info.json` |
| Mini App source | Git commit, из которого собран `dist` (`deployment-info.source_commit`) |
| API | Timeweb app 3706 / commit из Timeweb deploy history |
| Bot entry | BotFather Menu Button URL |
| WEB | Отдельный web-shell на `play.gamenighthost.ru` |

Не считать `main` / `timeweb-static` / GitHub Pages production Mini App без проверки live `deployment-info.json` на Yandex.

## Релиз новых игр / обновлений Mini App

1. Разработка в source-ветке (см. `docs/MINIAPP_BRANCHES_AND_RELEASE.md`).  
2. Локально: `npm test` + `npm run build:miniapp:production` + `npm run check:miniapp:dist`.  
3. Визуальный smoke на `http://localhost` / preview **и** чеклист комнат/Premium read-only.  
4. GitHub Actions: workflow **Deploy Mini App prod → Yandex Object Storage**  
   - сначала `dry_run=true`;  
   - затем `dry_run=false`, `confirm_bucket=gamenight-miniapp-test`, `confirm_deploy=deploy`.  
5. Live verify: `node scripts/yandex-object-storage/verify-live-miniapp.mjs`.  
6. На телефоне: cold-start Home, тарифы, одна комната (без боевой оплаты без нужды).

Backend/игры API деплоятся **отдельно** (Timeweb API) — этот workflow их не трогает.

## Восстановление при сбоях

| Симптом | Действие |
|---|---|
| Плохой новый static на Yandex | Повторный upload предыдущего known-good SHA через тот же workflow (no-delete сохранит оба набора hashed assets). `index.html` перезапишется на старый entry. |
| Катастрофа bucket / DNS Yandex | BotFather Menu Button → a2cc URL (см. rollback ниже). |
| CORS / API | Не откатывать static; чинить API env (`CORS_ORIGIN`) отдельным OK. |
| Возврат с оплаты на старый UI | Проверить `YOOKASSA_RETURN_URL` (Timeweb env). |

### Rollback BotFather

```text
@BotFather → боевой бот → Menu Button URL =
https://dantilor-telegram-card-game-a2cc.twc1.net/
```

## Связанные артефакты

- Workflow: `.github/workflows/deploy-yandex-object-storage-prod.yml`  
- Upload: `scripts/yandex-object-storage/upload-miniapp-dist.mjs` (assets → index.html, без delete)  
- Audit: `scripts/yandex-object-storage/audit-miniapp-dist.mjs`  
- Live verify: `scripts/yandex-object-storage/verify-live-miniapp.mjs`  
- URL audit: `URL_AUDIT_AFTER_BOTFATHER_CUTOVER.md`  
- Decommission: `DECOMMISSION_LEGACY_STATIC.md`  
- Release runbook: `MINIAPP_RELEASE_AND_ROLLBACK.md`
