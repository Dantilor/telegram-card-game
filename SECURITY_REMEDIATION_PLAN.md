# SECURITY_REMEDIATION_PLAN.md

**Status:** Awaiting owner approval before code/config changes.  
**Audit branch:** `security/full-security-audit`  
**Rule:** Minimal patches only; preserve legitimate admin Premium grant; no tariff/design/game changes; no production deploy by agent.

---

## Priority 0 — do first (High)

### P0.1 Remove or gate `/api/debug/*`
- Files: `server/src/api.ts`, `server/src/main.ts`
- Action: delete routes in production builds **or** require admin token **and** disable when `NODE_ENV=production` / `GNH_PRODUCTION`
- Verify: curl unauthenticated → 404/401; health still works
- Regression: server test suite

### P0.2 Server dependency triage
- Run `npm audit` in `server/`; prefer non-force fixes
- Especially review `zod` major bump impact on legal/payment schemas
- Re-run: `npm test` in server (payments + auth + securityRegression)
- Do **not** bulk `audit fix --force` without compatibility check

---

## Priority 1 — Medium

### P1.1 Timing-safe admin token compare
- File: `server/src/routes/admin.ts`
- Use `crypto.timingSafeEqual` on equal-length digests/buffers
- Keep legitimate grant/revoke + logging of **outcomes** (not token lengths)

### P1.2 CSRF header-only for WEB mutating auth
- File: `server/src/auth/resolveAuth.ts`
- When `requireCsrfForWeb`, accept only `X-CSRF-Token` header
- Re-run webAuth + yookassaDualShop tests

### P1.3 Enable YooKassa webhook IP allowlist in production
- Env: `YOOKASSA_WEBHOOK_IP_CHECK=1`
- Confirm `TRUST_PROXY` / Caddy so `req.ip` is real client
- Keep API re-verify as primary authenticity control

---

## Priority 2 — Low / hygiene

### P2.1 Move mafia/doubles tokens from query string to headers
### P2.2 Stop logging admin expected/received token lengths
### P2.3 Frontend react-router audit fix when convenient
### P2.4 Install Gitleaks in CI; optional Semgrep; staging ZAP baseline

---

## Premium path — do not break

When patching, re-verify this table stays true:

| Path | Must remain |
|------|-------------|
| YooKassa webhook grant | API verify + idempotent |
| Confirm grant | auth+CSRF+owner+amount+plan |
| Admin grant | ADMIN_TOKEN only; audited/logged |
| Success URL alone | no grant |
| Client isPremium | ignored |

---

## Suggested patch order after approval
1. Gate debug routes (P0.1)  
2. Admin timing-safe compare (P1.1)  
3. CSRF header-only (P1.2)  
4. Dep triage (P0.2)  
5. Prod env IP check (P1.3) — config, not code  
6. Re-run securityRegression + full server `npm test` + WEB build  
7. Owner-controlled deploy  

## Out of scope until infra access
PostgreSQL exposure, SSH, backups, CSP on edge — schedule with Timeweb access checklist.
