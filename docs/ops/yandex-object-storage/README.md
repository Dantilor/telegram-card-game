# Yandex Object Storage — production Mini App

**Статус (2026-12-10):** боевой BotFather Menu Button указывает на  
`https://gamenight-miniapp-test.website.yandexcloud.net/`  
(bucket `gamenight-miniapp-test`). Owner подтвердил скорость/работу на телефоне.

## Документы

| Файл | Содержание |
|---|---|
| `WORKFLOW_ACTIVATION_PLAN.md` | GO/NO-GO активации Actions + список файлов PR |
| `PROD_FRONTEND_ARCHITECTURE.md` | Актуальная схема, source of truth, игры/релизы, аварии |
| `URL_AUDIT_AFTER_BOTFATHER_CUTOVER.md` | Аудит a2cc / GH / Render / Selectel / env |
| `MINIAPP_RELEASE_AND_ROLLBACK.md` | Actions runbook + rollback + порядок игр |
| `DECOMMISSION_LEGACY_STATIC.md` | Когда можно гасить a2cc / Selectel / TW S3 |
| `SESSION_HANDOFF_20261210.md` | Заморозка cutover |

## Scripts

| Script | Назначение |
|---|---|
| `scripts/yandex-object-storage/audit-miniapp-dist.mjs` | Проверка dist + `deployment-info.json` |
| `scripts/yandex-object-storage/upload-miniapp-dist.mjs` | Upload без delete, assets→index |
| `scripts/yandex-object-storage/verify-live-miniapp.mjs` | Read-only live integrity |
| `scripts/yandex-object-storage/write-creds-outside-repo.sh` | Локальные ключи вне git |

## Workflow

`.github/workflows/deploy-yandex-object-storage-prod.yml` — **только** `workflow_dispatch`, ручные confirms, tests→build→audit→upload.

Пока workflow не влит в default branch GitHub UI может не показывать его: нужен отдельный OK на merge **только** этих prep-файлов.

## Не трогать без отдельного OK

API 3706, PostgreSQL, WEB `play.gamenighthost.ru`, Premium/ЮKassa secrets, отключение a2cc/Selectel, авто-деплой `deploy.yml`.
