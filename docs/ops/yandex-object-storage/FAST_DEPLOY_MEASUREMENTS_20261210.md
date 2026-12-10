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

## CI dry-run (PR branch, no bucket write)

Run: https://github.com/Dantilor/telegram-card-game/actions/runs/48633059216  
(`ops/yandex-fast-deploy-and-152fz-20261210`, `dry_run=true`, source `03f691b6…`)

| Phase | Seconds (Summary) |
|---|---|
| `timing_npm_ci_s` | 4 |
| `timing_test_s` | 11 |
| `timing_build_s` | 17 |
| `timing_upload_plan_s` | 0 (<1s) |
| `timing_upload_s` | n/a (dry-run) |
| files in plan | 589 |
| job wall-clock | ~50 s (queued→done) |

Compared to baseline sequential **~16.5 min upload**, the new path keeps test/build (~32 s here with cache) and replaces the long sequential upload with AWS CLI recursive batches (real upload TBD after owner OK).

## Control real deploy — ListObjectsV2 immutable-guard (post-#15)

Run: https://github.com/Dantilor/telegram-card-game/actions/runs/48642681340  
Branch workflow tip: `prod/miniapp` · Source: allow-listed `03f691b6…` · `dry_run=false`

| Phase | Seconds |
|---|---|
| `timing_npm_ci_s` | 8 |
| `timing_test_s` | 15 |
| `timing_build_s` | 26 |
| `timing_guard_s` (ListObjectsV2 assets/) | **2** (was ~8 min HeadObject) |
| `timing_put_s` (MIME batches; 379 assets skipped) | 25 |
| `timing_upload_s` | 27 |
| Job wall-clock | **~1m40s** |
| Workflow wall-clock | **~104 s** (~1.7 min) |

Previous batch deploy with sequential HeadObject guard: run `48635628162` (~9.6 min, upload ~502 s).

Guard: `list-objects-v2` pages=1, remoteAssets=379, skip identical=379, conflicts=0.  
Preserved: no-delete, index-last, MIME/Cache-Control, rollback snapshot, live verify OK.

`prod/miniapp` tip `117b68ba` = production source `03f691b6` tree + current deploy workflow (PR #17).  
`MINIAPP_PROD_AUTO_UPLOAD` still unset (push = dry-run only).

### GO / NO-GO

| Gate | Verdict |
|---|---|
| Speed target 1–3 min full deploy | **GO** (~1.7 min achieved without weakening integrity) |
| Enable `MINIAPP_PROD_AUTO_UPLOAD` | **NO-GO** until explicit owner OK after soak |

## Auto-upload activation (push → prod/miniapp)

Variable: `MINIAPP_PROD_AUTO_UPLOAD=enable`  
Run: https://github.com/Dantilor/telegram-card-game/actions/runs/48644620221  
Trigger: merge #19 (docs) → push event · tip `91b07989…`

| Phase | Value |
|---|---|
| event / gate | push / branch |
| do_upload | true |
| timing_guard | ~1.8 s (379 skip) |
| timing_put | ~17 s |
| timing_upload_total | ~19 s |
| workflow wall | ~77 s (20:50:55 → 20:52:12 UTC) |
| live entry | `index-Ck3X_wGm.js` / `index-B-kQwxMO.css` (unchanged hashed shell) |
| live verify | OK |

Infra/deploy setup: **complete**. Further prod publishes only after explicit owner release OK.
