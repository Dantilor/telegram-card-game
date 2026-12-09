#!/usr/bin/env bash
# Atomic publish of Mini App dist to Yandex VM.
# Usage: publish-release.sh user@host /path/to/dist
set -euo pipefail

REMOTE="${1:?user@host}"
DIST="${2:?path to dist}"
REMOTE_ROOT="${REMOTE_ROOT:-/var/www/gnh-miniapp}"

if [[ ! -f "$DIST/index.html" ]]; then
  echo "dist/index.html missing: $DIST" >&2
  exit 1
fi

ID="$(date -u +%Y%m%dT%H%M%SZ)-$(git -C "$(dirname "$DIST")" rev-parse --short HEAD 2>/dev/null || echo local)"
STAGE="releases/$ID"

echo "Publishing $DIST → $REMOTE:$REMOTE_ROOT/$STAGE"

ssh "$REMOTE" "mkdir -p '$REMOTE_ROOT/releases' '$REMOTE_ROOT/shared'"
rsync -az --delete \
  --exclude '.DS_Store' \
  "$DIST"/ "$REMOTE:$REMOTE_ROOT/$STAGE"/

ssh "$REMOTE" bash -s <<EOF
set -euo pipefail
ROOT='$REMOTE_ROOT'
STAGE='$STAGE'
ID='$ID'
# Keep previous pointer for rollback
if [[ -L "\$ROOT/current" ]]; then
  readlink -f "\$ROOT/current" > "\$ROOT/shared/previous_release"
fi
ln -sfn "\$ROOT/\$STAGE" "\$ROOT/current"
# Keep last 8 releases
ls -1dt "\$ROOT/releases"/* 2>/dev/null | tail -n +9 | xargs -r rm -rf
nginx -t && systemctl reload nginx
echo "current=\$(readlink -f "\$ROOT/current")"
EOF

echo "Published release $ID"
