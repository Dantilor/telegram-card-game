#!/usr/bin/env bash
# Run ON the Yandex Cloud VM after SSH is restored.
# Does not touch DNS, Timeweb, Selectel, Postgres, or Telegram.
set -euo pipefail

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root (sudo)" >&2
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y nginx curl ca-certificates openssl rsync

mkdir -p /var/www/gnh-miniapp/releases
mkdir -p /var/www/gnh-miniapp/shared
mkdir -p /etc/nginx/snippets
mkdir -p /etc/nginx/ssl

if [[ ! -f /etc/nginx/ssl/gnh-miniapp.crt ]]; then
  openssl req -x509 -nodes -newkey rsa:2048 -days 825 \
    -keyout /etc/nginx/ssl/gnh-miniapp.key \
    -out /etc/nginx/ssl/gnh-miniapp.crt \
    -subj "/CN=gnh-miniapp-local"
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

cp "$ROOT/nginx/gnh-miniapp-cache.conf" /etc/nginx/snippets/gnh-miniapp-cache.conf
cp "$ROOT/nginx/gnh-miniapp.conf" /etc/nginx/sites-available/gnh-miniapp.conf

# Placeholder empty release so nginx can start
if [[ ! -e /var/www/gnh-miniapp/current ]]; then
  EMPTY="/var/www/gnh-miniapp/releases/bootstrap-empty"
  mkdir -p "$EMPTY"
  printf '%s\n' '<!doctype html><title>GNH</title><p>Awaiting release</p>' > "$EMPTY/index.html"
  ln -sfn "$EMPTY" /var/www/gnh-miniapp/current
fi

ln -sfn /etc/nginx/sites-available/gnh-miniapp.conf /etc/nginx/sites-enabled/gnh-miniapp.conf
rm -f /etc/nginx/sites-enabled/default

nginx -t
systemctl enable nginx
systemctl reload nginx

echo "Bootstrap OK. Edit server_name in /etc/nginx/sites-available/gnh-miniapp.conf, then publish a dist."
