# Mini App — выпуск и откат (Yandex Object Storage)

## Preconditions

- Секреты GitHub: `YC_S3_ACCESS_KEY_ID`, `YC_S3_SECRET_ACCESS_KEY`.  
- BotFather уже на `https://gamenight-miniapp-test.website.yandexcloud.net/`.  
- API 3706 доступен; CORS содержит Yandex origin.  
- **Не запускать** параллельно авто-деплой `deploy.yml` → `timeweb-static` / gh-pages как «боевой» Mini App.

## Dry-run (обязателен перед первым prod upload из Actions)

Actions → **Deploy Mini App prod → Yandex Object Storage**

| Input | Value |
|---|---|
| confirm_bucket | `gamenight-miniapp-test` |
| confirm_deploy | `dry-run` (или любое ≠ `deploy`) |
| dry_run | `true` |

Ожидание: tests + build + audit OK, upload skipped.

## Production publish

| Input | Value |
|---|---|
| confirm_bucket | `gamenight-miniapp-test` |
| confirm_deploy | `deploy` |
| dry_run | `false` |
| ref_note | краткое описание релиза |

Порядок job’ов:
1. `npm test`  
2. `build:miniapp:production` + `check:miniapp:dist`  
3. artifact  
4. audit (secrets / no Selectel / API 3706 / CSS in head)  
5. upload **без delete**, порядок **assets → other → deployment-info → index.html**  
6. live `verify-live-miniapp.mjs`

## Cache / MIME

| Object | Cache-Control | Notes |
|---|---|---|
| `index.html`, `deployment-info.json` | `no-cache, no-store, must-revalidate` | Быстрый rollback entry |
| `assets/*` (hashed) | `max-age=31536000, immutable` | Старые сессии продолжают грузить предыдущие chunk’и |
| прочее | короткое публичное кэширование | см. upload script |

## Rollback

### Быстрый (пользовательский вход)
BotFather → a2cc URL (пока Timeweb static жив).

### Предпочтительный (остаться на Yandex)
1. Найти last known-good `source_commit` из предыдущего `deployment-info.json` / CI run.  
2. Запустить workflow на этом SHA (`use workflow from` → tag/commit).  
3. `dry_run=false`, confirms как выше.  
4. Verify live entry JS/CSS + телефонный smoke.

Старые `assets/index-*.js` **не удаляются** upload’ом — это защита от mid-session поломки.

## Конфликт с `deploy.yml`

Текущий `.github/workflows/deploy.yml` на `push` в `main`:
- публикует **GitHub Pages**;
- публикует ветку **`timeweb-static`**.

Это **не** Yandex production. После cutover авто-push может запутать операторов и обновить legacy каналы.  
Рекомендация (отдельный OK на merge): перевести оба job’а на `workflow_dispatch` + confirm или отключить.

## Запреты

- `aws s3 sync --delete` / очистка bucket «для порядка».  
- Деплой WEB-shell (`VITE_GNH_SHELL=web`) в Mini App bucket.  
- Подмешивание Selectel CDN в HTML.  
- Смена API/PG/Premium/Bot token этим workflow.
