# Yandex Cloud VM — статический Mini App (подготовка)

VM уже создана владельцем:

- 2 vCPU / 4 ГБ RAM / 50 ГБ SSD
- Ubuntu 26.04 LTS

**SSH ещё не восстановлен.** Ниже — локальные файлы и пошаговая инструкция.  
Ничего не применяется к DNS, BotFather, Timeweb, Selectel или production без разрешения.

## Роль VM

Альтернативный origin для **идентичной** static-сборки Mini App (тот же `dist`, что готовится для Timeweb).  
API остаётся на Timeweb `3706` (или user-domain `play.gamenighthost.ru` → тот же backend).  
Эта VM **не** поднимает PostgreSQL и **не** принимает платежи.

## Каталоги на сервере (после SSH)

```text
/var/www/gnh-miniapp/
  current -> releases/<id>
  releases/<id>/          # атомарные релизы (index.html + assets/)
  shared/                 # не используется для секретов Mini App
/etc/nginx/sites-available/gnh-miniapp.conf
/etc/nginx/snippets/gnh-miniapp-cache.conf
```

## Публикация (атомарно)

```bash
# с машины сборки (после npm run build:miniapp:production или cdn-assets)
./docs/ops/yandex-cloud-miniapp/scripts/publish-release.sh \
  user@VM_IP \
  /path/to/dist
```

Откат:

```bash
./docs/ops/yandex-cloud-miniapp/scripts/rollback-release.sh user@VM_IP
```

## HTTPS

1. DNS A/AAAA на IP VM — **только после разрешения** (сейчас DNS не трогаем).
2. `certbot --nginx -d <hostname>` или уже выпущенный сертификат в `/etc/letsencrypt`.
3. До DNS можно слушать HTTP :80 для smoke-тестов по IP.

## Проверки после публикации

```bash
curl -I https://<host>/
curl -I https://<host>/assets/<entry>.js   # ожидать immutable
curl -s https://<host>/deployment-info.json
```

Сравнить `entry_js` / `source_commit` с эталоном Timeweb tip.

## Связанные файлы

| Файл | Назначение |
|---|---|
| `nginx/gnh-miniapp.conf` | HTTP/2, gzip, TLS stubs, SPA fallback |
| `nginx/gnh-miniapp-cache.conf` | Cache-Control по типу файла |
| `scripts/publish-release.sh` | rsync → releases → atomic symlink |
| `scripts/rollback-release.sh` | previous → current |
| `scripts/bootstrap-ubuntu.sh` | nginx, certbot, каталоги (запуск на VM) |
