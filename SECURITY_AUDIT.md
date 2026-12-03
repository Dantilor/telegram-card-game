# SECURITY_AUDIT.md

**Project:** GameNight Host (WEB + Telegram Mini App API)  
**Audit branch:** `security/full-security-audit` (from `fix/web-analytics-banner-one-click-20261130` @ `aac586015fa06a5ec5faffad82a403a01e5f71c5`)  
**Date:** 2026-12-03  
**Scope:** Static code review + existing automated tests + new security regression suite.  
**Explicitly NOT done:** production DB changes, production deploy, active attacks on production, real payments, real customer accounts, Timeweb SSH/panel deep config (no access).

**Verdict:** Premium grant path is **server-authoritative** and covered by strong automated tests. The project is **not** declared fully secure: several High/Medium hardening gaps remain, and infrastructure items are **NOT TESTED**.

---

## 0. Repository state

| Item | Value |
|------|-------|
| Worktree | `C:\\Users\\User\\AppData\\Local\\Temp\\gnh-wt-vk` |
| Base SHA | `aac586015fa06a5ec5faffad82a403a01e5f71c5` |
| Audit branch | `security/full-security-audit` |
| Production DB | not modified |
| iOS / Mini App product isolation | WEB audit only; Mini App code paths reviewed where they share `server/` |

---

## 1. Inventory (summary)

### Premium truth
- Telegram: `subscriptions`
- WEB: `web_entitlements` (+ `web_payments.premium_granted_at`)
- Client `PREMIUM_ENABLED` only unlocks UI locks; server still enforces create-room /me

### Premium writers (must stay gated)
1. YooKassa webhook → API re-verify → grant (TG/WEB)
2. YooKassa confirm → auth+CSRF+owner+API verify → grant
3. Admin `POST /api/admin/grant` → `ADMIN_TOKEN`
4. Telegram link complete → copy live TG subscription to WEB `telegram_link` entitlement
5. Unlink / refund / cancel paths revoke WEB purchase entitlements

### Auth
- Telegram initData HMAC (`verifyInitData`) — never trusts body `telegram_id`
- WEB session cookie `gnh_sid` + CSRF for mutating WEB
- Admin Bearer / `X-Admin-Token`

### Payments
- Create: auth+CSRF; amount = `plan.price_rub` from DB catalog only
- Webhook: optional Bearer/IP; **always** re-fetches payment from YooKassa before grant
- Confirm: owner match; currency RUB; amount vs row; plan match; idempotent `premium_granted_at`

Full route map: see inventory captured during audit (admin, webAuth, yookassa, rooms, legal, debug).

---

## 2. Checks — 14 vulnerability classes

| # | Class | Status | Severity if open | Evidence |
|---|-------|--------|------------------|----------|
| 1 | Unauthorized admin access | **PASS** (with Med hardening note) | Medium | `admin.ts:21-36` requireAdmin; missing token → 503. Compare uses `!==` (not timing-safe). Tests: securityRegression + dual-shop suite. |
| 2 | IDOR/BOLA | **PASS** (soft Low notes) | Low | Confirm owner check `yookassa.ts:1091-1094` (403). Dual-shop tests cover stolen confirm. Soft: 404 vs 403 oracle; room codes short + tokens in query for some games. |
| 3 | Secret leaks in frontend/bundles | **PASS** | — | No YooKassa secrets in `src/`. `.env.web` only flags. Source maps not enabled in vite build. npm/gitleaks secret scanners: **gitleaks NOT installed**. |
| 4 | Price manipulation | **PASS** | — | Create uses `getActivePlanById` + `plan.price_rub` (`yookassa.ts:247-289`). Body amount ignored. Regression test asserts. |
| 5 | Bad numeric amounts / overflow | **PASS** (partial) | Low | Amount parsed via helpers; currency must be RUB; mismatch → no grant. Full overflow fuzz **NOT TESTED** dynamically. |
| 6 | Fake payment notifications | **PASS** | — | Webhook never grants from body alone; API verify required (`yookassa.ts:889+`). Webhook security tests pass. |
| 7 | Promo / bonus reuse | **NOT APPLICABLE** | — | No promo-code grant path found in this tree. |
| 8 | Privilege escalation / mass assignment | **PASS** | — | No route accepts client `isPremium`/`role`/`premiumUntil`. resolveAuth ignores body IDs. |
| 9 | OTP / room brute force | **PASS** (partial) | Low–Med | Email OTP: rate limits + consume-once + max attempts (tests). Room join: short codes; guest join by design. Exhaustive room brute **NOT TESTED**. |
| 10 | Prompt injection (AI) | **NOT APPLICABLE** | — | No LLM/prompt endpoints found. |
| 11 | XSS | **PASS** (Low residual) | Low | SEO/wheel HTML escaped. No UGC `dangerouslySetInnerHTML` of user content found. |
| 12 | Unsafe file upload | **NOT APPLICABLE** | — | No multer/upload handlers. Admin photo is string file_id/URL. |
| 13 | .env / secrets in git | **PASS** (Low hygiene) | Low | Real `.env` gitignored. Example files contain placeholders only. History deep secret scan: **gitleaks NOT installed** (manual grep for sk_live/private keys: none). |
| 14 | SQL injection | **PASS** | — | Parameterized `$1` queries; no user-concatenated SQL found. |

---

## 3. Premium security matrix

| Path | Protected? | Proof |
|------|------------|-------|
| Frontend sets Premium | Yes — cannot | Server entitlements only; client flag is UI |
| Create payment with forged amount | Yes | Catalog `price_rub` only |
| Success URL alone | Yes | Confirm/webhook require `succeeded` from API |
| Stolen paymentId confirm | Yes | owner mismatch 403 (dual-shop tests) |
| Webhook forged body | Yes | API re-verify before grant |
| Double grant same payment | Yes | `premium_granted_at IS NULL` claim |
| Admin grant | Yes (privileged) | `ADMIN_TOKEN`; legitimate owner path — keep |
| Dev login / mock link / YOOKASSA_MOCK | Yes if flags off in prod | Production gates in source; ops must verify env |
| Expired Premium | Yes (server) | entitlement/subscription expiry reads | 
| Guest room join without Premium | Intended | Create host requires Premium |

---

## 4. Open findings (actionable)

### H1 — Unauthenticated `GET /api/debug/db` and `/api/debug/ping`
- **Severity:** High  
- **Status:** FAIL (hardening)  
- **Where:** `server/src/api.ts:8-25`, mounted `main.ts:185`  
- **Risk:** DB liveness oracle / info disclosure without auth  
- **Fix:** Remove in production or gate with admin/token + non-prod only  

### H2 — npm audit (server deps)
- **Severity:** High/Critical (dependency)  
- **Status:** FAIL (deps)  
- **Evidence:** `npm audit --omit=dev` in `server/`: 9 vulns including critical/high in transitive `zod`, `express`/`qs`, `proxy-addr`  
- **Risk:** DoS / proxy trust issues depending on versions  
- **Fix:** Controlled `npm audit fix` with regression of payment/auth tests — **do not force-upgrade zod without compatibility check**  

### M1 — Admin token compare not timing-safe
- **Severity:** Medium  
- **Where:** `admin.ts:30`  
- **Fix:** `crypto.timingSafeEqual` on hashed/padded buffers  

### M2 — CSRF cookie fallback in `resolveAuth`
- **Severity:** Medium (defense-in-depth)  
- **Where:** `resolveAuth.ts:58-63`  
- **Risk:** Weakens CSRF if cookie echoed without header on payment routes  
- **Fix:** Require `X-CSRF-Token` header only for `requireCsrfForWeb`  

### M3 — YooKassa webhook IP allowlist off by default
- **Severity:** Medium  
- **Where:** `yookassaWebhookSecurity.ts`, env `YOOKASSA_WEBHOOK_IP_CHECK`  
- **Mitigation present:** API re-verify before grant  
- **Fix:** Enable IP check in production behind correct `trust proxy`  

### L1 — Party tokens in query string (mafia/doubles)
- **Severity:** Low–Medium  
- **Fix:** Prefer headers like Sled  

### L2 — Admin logs token length
- **Severity:** Low  
- **Where:** `admin.ts:29-31`  

---

## 5. Infrastructure — NOT TESTED (need Timeweb/SSH access)

| Item | Status |
|------|--------|
| PostgreSQL public exposure | NOT TESTED |
| DB role privileges least-privilege | NOT TESTED |
| HTTPS/TLS certs & HSTS | NOT TESTED (prod uses Caddy from prior knowledge — not re-verified this audit) |
| Backup/restore drill | NOT TESTED |
| SSH hardening | NOT TESTED |
| CSP / security headers on edge | NOT TESTED |
| OWASP ZAP / Semgrep / Gitleaks / CodeQL | **Tools not available** in this environment |

---

## 6. Tools used

| Tool | Result |
|------|--------|
| Code inventory (agents + manual) | Done |
| Existing Vitest / node:test payment+auth suites | 101 pass (selected) |
| New `securityRegression.test.ts` | 13 pass |
| npm audit (root omit=dev) | 3 vulns (react-router family) |
| npm audit (server omit=dev) | 9 vulns |
| Gitleaks / Semgrep / ZAP / Context7 MCP | **Not installed / not available** |
| Playwright against production | **Not run** (no active attacks on prod) |

---

## 7. What was NOT changed

No business-logic or production-config remediations applied in this phase (per engagement rules). Only audit artifacts + security regression tests added.
