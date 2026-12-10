# Mini App — выпуск и откат (Yandex Object Storage)

## Preconditions

- Секреты GitHub: `YC_S3_ACCESS_KEY_ID`, `YC_S3_SECRET_ACCESS_KEY`.  
- BotFather: `https://gamenight-miniapp-test.website.yandexcloud.net/`.  
- API 3706 + CORS Yandex.  
- Автодеплой: ветка **`prod/miniapp`** (+ GitHub ruleset).  
- Ручной dispatch: Source SHA ∈ `MINIAPP_PROD_ALLOWED_SOURCE_SHAS`.  
- Legacy `deploy.yml` **не** на `push` (только `legacy-publish`).

Текущий разрешённый frontend SHA (dispatch): **`03f691b62b005d0c9a0d7c3e145f275f2a544cc7`**.  
Подробности автодеплоя: `FAST_DEPLOY.md`.

## Dry-run (dispatch)

Actions → **Deploy Mini App prod → Yandex Object Storage**

| Input | Value |
|---|---|
| source_sha | `03f691b62b005d0c9a0d7c3e145f275f2a544cc7` |
| confirm_bucket | `gamenight-miniapp-test` |
| confirm_deploy | `dry-run` |
| dry_run | `true` |

Ожидание: gate OK → `npm test` → `build:miniapp:production` → audit → snapshot → dry upload plan → **без записи в bucket**.

## Production publish

**A. Push в `prod/miniapp`** (после ruleset + `MINIAPP_PROD_AUTO_UPLOAD=enable`): авто upload tip ветки.

**B. workflow_dispatch** (только после OK):

| Input | Value |
|---|---|
| source_sha | allow-listed SHA |
| confirm_bucket | `gamenight-miniapp-test` |
| confirm_deploy | `deploy` |
| dry_run | `false` |

Порядок:
1. Branch gate (`prod/miniapp`) или allow-list  
2. `npm test`  
3. `build:miniapp:production` + `check:miniapp:dist` + audit  
4. Snapshot live shell → Actions artifact  
5. Upload **без delete**, AWS CLI recursive batches, **index.html last**, immutable-guard на `assets/*`  
6. `verify-live-miniapp.mjs`

Concurrency: `yandex-os-miniapp-prod` (`cancel-in-progress: false`).

## Cache / MIME

| Object | Cache-Control |
|---|---|
| `index.html`, `deployment-info.json` | `no-cache, no-store, must-revalidate` |
| `assets/*` | `max-age=31536000, immutable` |
| прочее | см. `upload-miniapp-dist.mjs` |

## Rollback

1. **Предпочтительный:** workflow на предыдущий allow-listed SHA (старые hashed assets остаются).  
2. **Из artifact:** `rollback-shell-before-<sha>` — прежние `index.html` / `deployment-info.json` (ручной upload только с OK).  
3. **Emergency BotFather:** `https://dantilor-telegram-card-game-a2cc.twc1.net/`

## Порядок публикации новых игр (окончательный)

`MINIAPP_PROD_AUTO_UPLOAD=enable` — merge в `prod/miniapp` публикует tip автоматически.  
**Production-релиз всё равно только после явного OK владельца.**

1. Разработка в feature-ветке (`feature/new-games-integration` и т.п.) — **не** в infra/Yandex PR и **не** напрямую в `prod/miniapp`.  
2. Локальный smoke; не трогать API / WEB / бота / БД / Premium без отдельной задачи.  
3. Явный OK владельца на выпуск.  
4. PR production Mini App source → **`prod/miniapp`** (required checks + review).  
5. Merge → workflow upload (no-delete, ListObjectsV2 immutable-guard, index last) → live verify.  
6. Проверить `deployment-info.json`, Mini App URL, API, WEB.  
7. Критический сбой: снять `MINIAPP_PROD_AUTO_UPLOAD=enable`, сохранить live shell, rollback artifact / a2cc.

Опциональный ручной путь: `workflow_dispatch` + SHA ∈ `MINIAPP_PROD_ALLOWED_SOURCE_SHAS`.  
Не публиковать prod Mini App через legacy `deploy.yml` / Selectel CDN.

## Legacy gh-pages / timeweb-static

Workflow **Deploy legacy gh-pages / timeweb-static**: только `workflow_dispatch` + `confirm_legacy_publish=legacy-publish`.  
Не использовать для боевого BotFather Mini App.

См. также `WORKFLOW_ACTIVATION_PLAN.md`.
