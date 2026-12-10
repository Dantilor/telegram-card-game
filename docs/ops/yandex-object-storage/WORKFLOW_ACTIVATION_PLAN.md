# Активация Yandex prod workflow — план (без авто-merge)

## GO / NO-GO (подготовка PR)

| Критерий | Статус |
|---|---|
| Новый workflow только `workflow_dispatch` | GO |
| Allow-list source = `03f691b6…` | GO |
| dry_run default `true` | GO |
| concurrency `yandex-os-miniapp-prod` | GO |
| Legacy `deploy.yml` без `push` на main | **обязательно в том же PR** иначе merge = gh-pages + timeweb-static |
| Не трогает API/WEB/BotFather/DNS | GO |
| Не смешивает `feature/new-games-integration` | GO |
| Реальный upload / merge без owner OK | **NO-GO** |

**Итог подготовки:** **GO на draft/minimal PR**, **NO-GO на merge/upload** до отдельного разрешения.  
**Первый Actions run после появления workflow на default branch:** только **dry-run**.

### Блокер для dry-run/deploy в Actions

Allow-listed SHA `03f691b6…` сейчас есть **локально** (`fix/miniapp-coldstart-opt-acbbee08-20261210`), но **не найден на `origin`** (`git fetch origin <sha>` → `not our ref`).

До первого Actions run нужен отдельный OK владельца: **push** ветки/тега с этим коммитом на GitHub, например:

```bash
git push -u origin fix/miniapp-coldstart-opt-acbbee08-20261210
# или annotated tag miniapp-prod-03f691b6 → push tag
```

Без этого workflow не сможет `checkout` source в CI.

## Действующие триггеры (аудит)

| Workflow | Триггер сейчас (до PR) | Риск при merge prep в main |
|---|---|---|
| `deploy.yml` | `push` main + dispatch → gh-pages + timeweb-static | **Высокий** — Timeweb может подтянуть `timeweb-static` |
| `deploy-yandex-object-storage-prod.yml` | dispatch only | Низкий (пока нет на default branch) |
| `miniapp-ci.yml` | PR + dispatch | Только checks |
| `server-check.yml` | PR + push main | Только `tsc` API |

Timeweb «деплой» static обычно = pull ветки `timeweb-static` / app sync — не GitHub Environment. Поэтому **снять auto-push** с `deploy.yml` в том же PR критично.

## Изменяемые файлы (minimal PR)

### Must-have
- `.github/workflows/deploy-yandex-object-storage-prod.yml` — prod Yandex (dispatch, allow-list, dry-run)
- `.github/workflows/deploy.yml` — legacy gate (dispatch + `legacy-publish` only)
- `scripts/miniapp-production-config.mjs` — `MINIAPP_PROD_ALLOWED_SOURCE_SHAS`
- `scripts/yandex-object-storage/assert-allowed-source.mjs`
- `scripts/yandex-object-storage/audit-miniapp-dist.mjs`
- `scripts/yandex-object-storage/upload-miniapp-dist.mjs`
- `scripts/yandex-object-storage/upload-miniapp-dist-parallel.mjs` (helper; upload job uses sequential)
- `scripts/yandex-object-storage/verify-live-miniapp.mjs`
- `scripts/yandex-object-storage/snapshot-live-shell.mjs`
- `scripts/yandex-object-storage/write-creds-outside-repo.sh`
- `package.json` — npm script aliases
- `docs/ops/yandex-object-storage/*` — architecture / release / this plan
- `docs/MINIAPP_BRANCHES_AND_RELEASE.md`
- `.cursor/rules/miniapp-production-base.mdc`

### Не включать
- Любые файлы из `feature/new-games-integration` / evening WIP
- API / server payment / BotFather / DNS changes

## Порядок активации (owner)

1. **Draft PR** из `docs/yandex-miniapp-prod-cutover-20261210` → default branch (`main`).  
   Title hint: `ops(miniapp): add Yandex OS prod workflow + gate legacy static`.
2. Review diff: убедиться, что `deploy.yml` больше **не** на `push`.  
3. Отдельный OK → **merge** (только этот infra PR).  
4. Actions → **Deploy Mini App prod → Yandex Object Storage**:

| Input | First run |
|---|---|
| `source_sha` | `03f691b62b005d0c9a0d7c3e145f275f2a544cc7` |
| `confirm_bucket` | `gamenight-miniapp-test` |
| `confirm_deploy` | `dry-run` |
| `dry_run` | `true` |

5. Проверить logs: tests + build + audit + dry upload plan; **0 writes** to bucket.  
6. Отдельный OK → повтор с `dry_run=false`, `confirm_deploy=deploy` (реальная публикация).  
7. Live verify + телефонный smoke.  
8. Только потом — игры / расширение allow-list новым SHA.

## Rollback

1. Artifact `rollback-shell-before-<sha>` (index.html + deployment-info) из Actions run.  
2. Или re-run workflow на предыдущий allow-listed SHA (hashed assets не удаляются).  
3. Emergency: BotFather → a2cc.

## Публикация новых игр (после infra)

1. Закончить feature-ветку (не в этом PR).  
2. Отдельный OK: добавить SHA в `MINIAPP_PROD_ALLOWED_SOURCE_SHAS`.  
3. Dry-run → deploy Yandex workflow.  
4. Не пушить games WIP в main «заодно» с infra.
