# Вывод старой фронтенд-инфраструктуры (черновик, без отключений)

Ничего не отключать, пока не выполнены критерии ниже и нет отдельного OK владельца.

## Компоненты

| Компонент | Назначение раньше | Зависимости сейчас |
|---|---|---|
| Timeweb app `gamenight-web` / host `…-a2cc.twc1.net` | Боевой Mini App HTML | Rollback BotFather; старые invite URL; возможный `YOOKASSA_RETURN_URL` |
| Selectel CDN `aa4ae2ad-…selcdn.net` | Хешированные assets старых a2cc сборок | Любой клиент с закэшированным a2cc `index.html`, ссылающимся на CDN |
| Timeweb S3 website `*.twcstorage.ru` | Сравнительный тест static | Не используется боевым BotFather |
| GitHub Pages `dantilor.github.io/telegram-card-game/` | Исторический Mini App + workflow `deploy.yml` | CORS default; `package.json` homepage; не боевой вход |
| Git branch `timeweb-static` | Канал поставки на Timeweb static | Workflow `deploy.yml` job `deploy-timeweb-static` |

## Когда можно отключать

### A. Timeweb S3 test (`twcstorage.ru`)
**Можно раньше всех**, если:
- нет BotFather / закладок / тестов на этот URL;
- сравнение cold-start закрыто.

### B. GitHub Pages auto-deploy
**Сначала остановить публикацию**, не обязательно удалять сайт:
- в `deploy.yml` job `deploy` (gh-pages) больше не должен считаться production Mini App;
- рекомендуется: только `workflow_dispatch` + confirm **или** отключить job (отдельный OK на merge).

Сайт GH Pages можно оставить read-only как архив.

### C. Selectel CDN
**Не раньше**, чем:
1. `YOOKASSA_RETURN_URL` и любые рассылки не ведут на a2cc;  
2. soak ≥ **14 дней** после BotFather cutover **или** метрики показывают ~0 трафика на a2cc HTML;  
3. a2cc либо выключен, либо его `index.html` больше не ссылается на Selectel.

Иначе старые Telegram WebView сессии получат битые JS/CSS.

### D. Timeweb `gamenight-web` / a2cc
**Последним.** Критерии:
1. BotFather стабильно на Yandex ≥ soak (рекомендуется 14+ дней без инцидентов).  
2. `WEBAPP_URL` / `YOOKASSA_RETURN_URL` переведены на Yandex (отдельный OK).  
3. Операторы подтвердили, что rollback через BotFather→a2cc больше не нужен **или** есть альтернативный rollback (повторный upload предыдущего `dist` в Yandex bucket).  
4. Selectel можно гасить в тот же день **или** на день позже a2cc (если a2cc HTML без CDN — CDN можно раньше).

## Запрещено при decommission
- Трогать API `3706`, PostgreSQL, Premium, ЮKassa shop/webhook, WEB `play.gamenighthost.ru`.  
- `aws s3 sync --delete` / массовое удаление объектов в Yandex bucket.  
- Force-push / удаление git history `timeweb-static` без бэкапа.

## Рекомендуемый порядок (после отдельных OK)
1. Gate/disable auto `deploy.yml` → gh-pages + timeweb-static.  
2. Обновить `YOOKASSA_RETURN_URL` (+ при необходимости `WEBAPP_URL`).  
3. Soak.  
4. Выключить Timeweb S3 test.  
5. Выключить a2cc Timeweb app.  
6. Выключить Selectel CDN bucket/CDN.  
7. Опционально: убрать `https://dantilor.github.io` из CORS defaults в коде API (отдельный API-релиз).
