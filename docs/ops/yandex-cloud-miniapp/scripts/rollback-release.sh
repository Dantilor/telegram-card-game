#!/usr/bin/env bash
# Fast rollback to previous atomic release on Yandex VM.
# Usage: rollback-release.sh user@host
set -euo pipefail

REMOTE="${1:?user@host}"
REMOTE_ROOT="${REMOTE_ROOT:-/var/www/gnh-miniapp}"

ssh "$REMOTE" bash -s <<EOF
set -euo pipefail
ROOT='$REMOTE_ROOT'
PREV_FILE="\$ROOT/shared/previous_release"
if [[ ! -f "\$PREV_FILE" ]]; then
  echo "No previous_release pointer" >&2
  exit 1
fi
PREV=\$(cat "\$PREV_FILE")
if [[ ! -d "\$PREV" ]]; then
  echo "Previous release missing: \$PREV" >&2
  exit 1
fi
CUR=\$(readlink -f "\$ROOT/current")
echo "\$CUR" > "\$ROOT/shared/previous_release"
ln -sfn "\$PREV" "\$ROOT/current"
nginx -t && systemctl reload nginx
echo "rolled back to \$(readlink -f "\$ROOT/current")"
EOF
