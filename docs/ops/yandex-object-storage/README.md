# Yandex Object Storage — production Mini App

**Статус (2026-12-10):** боевой BotFather Menu Button указывает на  
`https://gamenight-miniapp-test.website.yandexcloud.net/`  
(bucket `gamenight-miniapp-test`).

## Документы

| Файл | Содержание |
|---|---|
| `WORKFLOW_ACTIVATION_PLAN.md` | GO/NO-GO активации Actions |
| `PROD_FRONTEND_ARCHITECTURE.md` | Актуальная схема, source of truth |
| `MINIAPP_RELEASE_AND_ROLLBACK.md` | Actions runbook + rollback |
| `FAST_DEPLOY.md` | Автодеплой `prod/miniapp`, параллельный AWS CLI, local fallback |
| `DECOMMISSION_LEGACY_STATIC.md` | Когда можно гасить a2cc / Selectel |
| `SESSION_HANDOFF_20261210.md` | Заморозка cutover |
| `../compliance/152fz-audit-20261210.md` | Read-only аудит 152-ФЗ |

## Scripts

| Script | Назначение |
|---|---|
| `audit-miniapp-dist.mjs` | Проверка dist + `deployment-info.json` |
| `upload-miniapp-dist.mjs` | AWS CLI recursive batches, no-delete, immutable-guard |
| `upload-miniapp-dist-parallel.mjs` | Deprecated → forwards to upload script |
| `verify-live-miniapp.mjs` | Read-only live integrity |
| `snapshot-live-shell.mjs` | Rollback snapshot index + deployment-info |
| `write-creds-outside-repo.sh` | Локальные ключи вне git |

## Workflow

`.github/workflows/deploy-yandex-object-storage-prod.yml`:

- **push** → только ветка `prod/miniapp` (не `main` / feature).
- Реальная запись в бакет на push — только если repo variable `MINIAPP_PROD_AUTO_UPLOAD=enable`.
- **workflow_dispatch** — allow-listed SHA + confirms; `dry_run` default `true`.
- Один job: test → build → audit → snapshot → upload plan/upload → verify.
- Secrets: `YC_S3_ACCESS_KEY_ID`, `YC_S3_SECRET_ACCESS_KEY` (+ optional `VITE_API_URL`).
- Permissions: `contents: read`.

## Local fallback (если кончились Actions minutes)

```bash
# 1) keys outside git
./scripts/yandex-object-storage/write-creds-outside-repo.sh

# 2) build known-good source (worktree / checkout allow-listed SHA)
npm ci
npm test
npm run build:miniapp:production
npm run check:miniapp:dist
SOURCE_COMMIT=<sha> npm run audit:miniapp:yandex

# 3) dry-run then upload
export YC_S3_CREDS_FILE=/tmp/gnh-yc-os-creds.env
npm run upload:miniapp:yandex:dry
# owner OK only:
npm run upload:miniapp:yandex
npm run verify:miniapp:yandex
```

## Не трогать без отдельного OK

API 3706, PostgreSQL, WEB `play.gamenighthost.ru`, Premium/ЮKassa, BotFather, отключение a2cc/Selectel, games WIP.
