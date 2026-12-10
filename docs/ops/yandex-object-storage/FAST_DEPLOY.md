# Fast Mini App deploy (Yandex OS)

## Цель

Один механизм публикации: merge в защищённую `prod/miniapp` → tests/build → upload в Yandex Object Storage.

## Ветка и защита

- Имя: **`prod/miniapp`**
- Classic protection: required PR + 1 review + status checks (`Frontend…`, `API…`, `typecheck`), `enforce_admins`, no force-push / no delete
- Ruleset `prod-miniapp-protected`: `deletion` + `non_fast_forward`
- `main` / feature / games WIP **не** публикуют Yandex

## Автозагрузка (активирована)

Репозиторная переменная: **`MINIAPP_PROD_AUTO_UPLOAD=enable`**.

| Условие | Поведение |
|---|---|
| push/merge → `prod/miniapp` | реальный upload + live verify |
| `workflow_dispatch` `dry_run=true` | dry-run (без записи) |
| `workflow_dispatch` `dry_run=false` + `confirm_deploy=deploy` | реальный upload allow-listed SHA |

**Важно:** auto-upload на ветке включён, но **каждый production-релиз — только после явного OK владельца** (merge в `prod/miniapp` или ручной dispatch). Без OK не мержить в `prod/miniapp`.

Аварийное отключение: удалить/сменить переменную `MINIAPP_PROD_AUTO_UPLOAD` (≠ `enable`) — push снова станет dry-run.

## Upload engine

`scripts/yandex-object-storage/upload-miniapp-dist.mjs`:

1. MIME/Cache-Control batches via `aws s3 cp --recursive` (`max_concurrent_requests=20`).
2. Фазы: `assets` → `other` → `deployment-info.json` → **`index.html` last**.
3. Никогда `sync --delete`.
4. Immutable-guard на `assets/*`: paginated `ListObjectsV2`; identical → skip; divergent → **FAIL**.

Контрольный замер (2026-12-10, run `48642681340`): full workflow ~1.7 мин; guard ~2 с.

## Окончательный порядок публикации новых игр

1. Разработка только в feature-ветке (`feature/new-games-integration` и т.п.) — **не** смешивать с infra/Yandex workflow PR.
2. Локальная сборка / smoke; API/WEB/бот/БД не трогать без отдельного OK.
3. Получить **явный OK владельца на выпуск релиза**.
4. Подготовить production source tip (собираемый Mini App) и PR **в `prod/miniapp`** (не в `main` как путь публикации).
5. Дождаться зелёных required checks + review → merge → автодеплой Yandex.
6. Сверить live `deployment-info.json` (`source_commit`, entry JS/CSS), Mini App URL, API health, WEB.
7. При критической ошибке: выключить `MINIAPP_PROD_AUTO_UPLOAD`, не затирать immutable assets, откат shell из artifact / BotFather → a2cc.

Опционально: держать dispatch allow-list (`MINIAPP_PROD_ALLOWED_SOURCE_SHAS`) для точечного ручного publish известного SHA.

## Rollback

1. Artifact `rollback-shell-before-<sha>` (index + deployment-info).
2. Повторный upload предыдущего known-good tip / allow-listed SHA.
3. Emergency BotFather → `https://dantilor-telegram-card-game-a2cc.twc1.net/` до soak.
