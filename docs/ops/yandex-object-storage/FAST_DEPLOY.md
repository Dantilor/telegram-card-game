# Fast Mini App deploy (Yandex OS)

## Цель

Один простой механизм публикации, близкий к Timeweb: push в защищённую ветку → tests/build → upload.

## Ветка

- Имя: **`prod/miniapp`**
- Обычные ветки / `main` / games WIP **не** публикуют Yandex.
- Owner: включить GitHub ruleset (required PR + status checks, restrict direct push).

## Автозагрузка

| Условие | Поведение |
|---|---|
| push → `prod/miniapp`, `MINIAPP_PROD_AUTO_UPLOAD` ≠ `enable` | build + audit + **dry-run plan** (без записи) |
| push → `prod/miniapp`, `MINIAPP_PROD_AUTO_UPLOAD=enable` | реальный upload + live verify |
| `workflow_dispatch` `dry_run=true` | dry-run |
| `workflow_dispatch` `dry_run=false` + `confirm_deploy=deploy` | реальный upload |

## Upload engine

`scripts/yandex-object-storage/upload-miniapp-dist.mjs`:

1. Группирует файлы по Content-Type + Cache-Control.
2. `aws s3 cp --recursive` батчами с `s3.max_concurrent_requests=20`.
3. Фазы: `assets` → `other` → `deployment-info.json` → **`index.html` last**.
4. Никогда `sync --delete`.
5. Immutable-guard на `assets/*`: identical → skip; divergent content → **FAIL**.

## Baseline

Sequential upload (2026-12-10 run `48572595174`): ~16 мин upload wall-clock / 588 files.

Ожидание после batch CLI: существенное сокращение upload phase (замеры — в PR / dry-run summary outputs).

## Rollback

1. Artifact `rollback-shell-before-<sha>` (index + deployment-info).
2. Повторный upload предыдущего known-good SHA (allow-list / prod tip).
3. Emergency BotFather → a2cc до soak.
