# Fast deploy measurements (2026-12-10)

Safe measurements only — **no production bucket write** in this pass.

## Baseline (sequential per-file `aws s3 cp`)

Successful prod upload run: https://github.com/Dantilor/telegram-card-game/actions/runs/48572595174

| Phase | Wall-clock (approx.) |
|---|---|
| quality job (npm ci + test + build + audit) | ~1.0 min |
| upload 588 files sequential | **~16.5 min** (14:51 → 15:07 UTC) |
| live verify | ~3 s |
| **Total upload-dominated job** | **~17 min** |

## New engine — local dry-run plan (this branch)

Host: developer machine. Dist: prior CI artifact 588 files (`/tmp/yc-dist-pre`).

```text
DIST_DIR=... DRY_RUN=1 AWS_S3_MAX_CONCURRENT_REQUESTS=20 \
  node scripts/yandex-object-storage/upload-miniapp-dist.mjs
```

| Metric | Value |
|---|---|
| files planned | 588 |
| batches | MIME/Cache-Control groups; phases assets→other→meta→index |
| wall-clock plan | **~0.11 s** (no network) |
| mode | `dry-run` / `upload-no-delete-batches` |

Real upload speed-up is expected from native `max_concurrent_requests=20` recursive batches; confirm only after owner OK (`dry_run=false` or `MINIAPP_PROD_AUTO_UPLOAD=enable`).

## Gate checks (local)

- allow-list `03f691b6…` → OK  
- `DEPLOY_GATE=branch` + `prod/miniapp` → OK  
- `DEPLOY_GATE=branch` + `main` → REFUSED  

## CI dry-run

After merge of infra PR: dispatch workflow with `dry_run=true` and record Summary outputs:

- `timing_npm_ci_s`
- `timing_test_s`
- `timing_build_s`
- `timing_upload_plan_s`
