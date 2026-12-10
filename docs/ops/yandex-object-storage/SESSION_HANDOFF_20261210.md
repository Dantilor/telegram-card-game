# Handoff — остановка работ 2026-12-10

## Зафиксированный факт

Боевой Mini App GameNight Host **успешно** переключён на Yandex Object Storage (10 декабря 2026).  
Owner проверил на реальном телефоне: скорость и работоспособность устраивают.

**Production Mini App URL:**  
`https://gamenight-miniapp-test.website.yandexcloud.net/`  
**Bucket:** `gamenight-miniapp-test`  
**Live entry (на момент verify):** `index-Ck3X_wGm.js` / `index-B-kQwxMO.css`  
**Live deployment-info source:** `03f691b62b005d0c9a0d7c3e145f275f2a544cc7`

## Запреты до отдельного разрешения

- Не публиковать (push / Timeweb / Yandex upload / BotFather).  
- Не merge в default branch.  
- Не отключать a2cc / Selectel / TW S3.  
- Не менять production env API/PG/Premium.  
- Не трогать WIP новых игр.

## Точные указатели (на момент сохранения)

| Что | Значение |
|---|---|
| Workspace branch (до commit handoff) | `main` @ `4c1845e11bba5aac7f754cfa2833bf4ba0574823` |
| Handoff / prep branch | `docs/yandex-miniapp-prod-cutover-20261210` (этот коммит — tip) |
| origin/main | отстаёт: local `main` was **ahead 20** (не пушить) |
| Active Mini App URL | Yandex website выше |
| API production | `f52796ee` on Timeweb 3706 (`release/api-evening-on-aac5860-20261209`) |
| API host | `https://dantilor-telegram-card-game-3706.twc1.net` |
| Rollback Mini App | `https://dantilor-telegram-card-game-a2cc.twc1.net/` |
| WEB | `https://play.gamenighthost.ru/` |
| New games WIP branch | `feature/new-games-integration` @ `303498dd` (worktree `telegram-card-game-cdn-assets`) — **не менять** |
| Yandex test worktree | `test/yandex-object-storage-miniapp-03f691b6-20261210` @ `f55d6e5b` |

## Что сохранено в prep-ветке

- Docs: architecture, URL audit, release/rollback, decommission, README, этот handoff  
- Workflow: `deploy-yandex-object-storage-prod.yml` (dispatch-only, dry_run default)  
- Scripts: `scripts/yandex-object-storage/*`  
- Config constants: `MINIAPP_PROD_STATIC_*`, legacy Selectel/a2cc markers  
- Cursor rule + `MINIAPP_BRANCHES_AND_RELEASE.md` обновлены под Yandex  
- Warning comment в legacy `deploy.yml` (jobs **не** отключены)

## Очередь на следующее продолжение (строго по порядку)

1. Проверить в Timeweb UI фактические `YOOKASSA_RETURN_URL` и `WEBAPP_URL` (скрин/копия; агент не меняет без OK).  
2. Полный платёжный сценарий (осторожно с реальной оплатой — по указанию owner).  
3. Стабильность production (soak: cold-start, Premium status, комнаты, CORS Yandex+a2cc).  
4. Безопасный автодеплой на Яндекс: merge workflow только с OK; сначала dry-run; **сверить конфликты** с legacy `deploy.yml` (gh-pages / timeweb-static).  
5. Только после этого — decommission Timeweb a2cc static + Selectel CDN (см. `DECOMMISSION_LEGACY_STATIC.md`).  
6. Вернуться к разработке новых игр (`feature/new-games-integration`).

## Быстрые команды после продолжения

```bash
# Live static integrity (read-only)
npm run verify:miniapp:yandex

# Prep branch
git log -1 --oneline docs/yandex-miniapp-prod-cutover-20261210
```
