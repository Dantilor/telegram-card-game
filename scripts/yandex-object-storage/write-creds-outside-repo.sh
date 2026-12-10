#!/usr/bin/env bash
# Interactive, history-safe credential file for Yandex S3 (OUTSIDE the git repo).
# Run in your own Terminal (not committed secrets). Does not echo keys.
set -euo pipefail

OUT="${1:-/tmp/gnh-yc-os-creds.env}"

# Avoid writing secrets into shell history for this session.
HISTFILE=/dev/null
unset HISTFILE
set +o history 2>/dev/null || true

umask 077
: >"$OUT"
chmod 600 "$OUT"

printf 'Yandex Object Storage static keys for bucket gamenight-miniapp-test only.\n'
printf 'File will be written to: %s (mode 600)\n' "$OUT"

printf 'Access Key ID: '
IFS= read -r ACCESS_KEY
printf 'Secret Access Key: '
IFS= read -rs SECRET_KEY
printf '\n'

# Minimal validation (no logging of values).
if [[ -z "$ACCESS_KEY" || -z "$SECRET_KEY" ]]; then
  echo 'Empty key — aborted; file left empty.' >&2
  rm -f "$OUT"
  exit 1
fi

{
  printf 'YC_S3_ACCESS_KEY_ID=%s\n' "$ACCESS_KEY"
  printf 'YC_S3_SECRET_ACCESS_KEY=%s\n' "$SECRET_KEY"
} >"$OUT"
chmod 600 "$OUT"

# Clear shell variables.
ACCESS_KEY=''
SECRET_KEY=''
unset ACCESS_KEY SECRET_KEY

echo "Wrote credentials file (contents not shown). Next:"
echo "  export YC_S3_CREDS_FILE=$OUT"
echo "  # then tell the agent to continue upload, or run:"
echo "  cd /Users/daniilkulesov/Desktop/telegram-card-game-yc-os-test-03f691b6"
echo "  YC_S3_CREDS_FILE=$OUT YC_S3_BUCKET=gamenight-miniapp-test node scripts/yandex-object-storage/upload-miniapp-dist.mjs"
