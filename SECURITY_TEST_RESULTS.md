# SECURITY_TEST_RESULTS.md

**Branch:** `security/full-security-audit`  
**Date:** 2026-12-03  
**Base:** `aac586015fa06a5ec5faffad82a403a01e5f71c5`

## Environment
- Isolated worktree; no production DB writes
- Synthetic / mock YooKassa paths inside existing unit tests
- Tools missing: Gitleaks, Semgrep, OWASP ZAP, CodeQL

## New suite: `server/src/security/securityRegression.test.ts`
```
tests 13
pass 13
fail 0
```
Covers: catalog pricing, webhook API-verify comments/claims, owner mismatch, admin gate, resolveAuth no body IDs, prod gates for dev login, webhook auth helpers, documented debug/admin/CSRF gaps.

## Existing high-signal suites (re-run this audit)
Command (server/):
`npx tsx --experimental-test-module-mocks --test` on:
yookassaWebhookSecurity, premiumGrantSql, yookassaShops, yookassaWebhook, rateLimit, corsOrigins, webAuth, webEmailMagicLink, sharedPremium, yookassaDualShop.route

```
tests 101
pass 101
fail 0
```

Notable dual-shop cases that passed:
- Stolen/foreign WEB confirm → no grant
- Lost session / bad CSRF → 401 without grant
- Return confirm vs webhook race → single entitlement
- Telegram cannot claim WEB payment
- Email claim isolation scenarios

## npm audit (omit=dev)
| Package tree | Summary |
|--------------|---------|
| Root (frontend) | 3 vulns (2 moderate, 1 high) — react-router open redirect family |
| Server | 9 vulns (1 low, 2 moderate, 5 high, 1 critical) — zod DoS, express/qs, proxy-addr |

**No automatic `npm audit fix --force` applied** (compatibility risk).

## Scenarios not executed (explicit)
| Scenario | Reason |
|----------|--------|
| Real YooKassa live payments | Forbidden |
| Production webhook flood | No active prod attacks |
| Timeweb SSH / PG public port probe | No infra access this session |
| Full Playwright E2E security matrix on staging | Staging URL/creds not used this phase |
| ZAP / Semgrep / Gitleaks | Not installed |

## Synthetic roles (coverage map)

| Role | Covered by |
|------|------------|
| Unauthenticated | debug route source assert; webhook without user auth + API verify tests |
| Free WEB user | dual-shop create/confirm negatives |
| Premium WEB | entitlement grant success paths in dual-shop |
| Expired Premium | sharedPremium / entitlement SQL tests (existing) |
| Lifetime | plan catalog paths (existing plans tests — not re-listed) |
| Room guest | party rules / room join design (inventory; limited dynamic) |
| Admin | requireAdmin source + missing token behavior |

## Bottom line
Automated Premium payment security tests are green. Hardening findings (debug routes, dep audit, timing-safe admin compare, CSRF cookie fallback, webhook IP default) remain open for remediation phase after owner approval.
