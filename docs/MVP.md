# Product requirements and current status

Source: owner-supplied POD Radar functional specification v1.0; this is a technical implementation summary, not a republication of its market research. English UI.

**Product:** detect problematic Printify orders, prepare investigation, require approval of exact content, track manual sending and outcomes, record verified refund credits separately. Free audit no card; proposed Pro $29/mo. Public launch is intentionally blocked.

| Requirement | Baseline implementation | Remaining acceptance work |
|---|---|---|
| F01 account | Better Auth, email verification/password reset, workspace ownership, standalone demo | Real Postgres + Resend integration & tenant E2E |
| F02 integration | read-only personal token, encrypted server-side, shop listing/selection/disconnect; flag defaults off | Authorize beta, verify scopes, token revocation; public OAuth |
| F03 import | normalized paginated data, 90-day cutoff, unique shop/order, cursor, lease, manual sync and worker | Real pagination ordering, old active orders, scheduler throughput/backoff, restart/race tests |
| F04 rules | INC-001/002 production thresholds, 003 error, 004 observed stuck status, 005 missing tracking; versioned evidence, monitoring auto-resolution | configurable provider calendar/estimates, INC-007 eligibility, INC-009 verified deadlines, fixture/live calibration |
| F05 dashboard | shop/period filters, grouped currency totals, source sync status, empty state | full pagination, freshness/load testing, real coverage bounds |
| F06 incidents | search/provider query, priority/type/state/shop filters, evidence, timeline, dismiss/reopen log | date range filter, event history UI, tenant mutation tests |
| F07 claims | deterministic investigation draft, edit invalidates approval, approval hash + actor/date, 24h validity, one claim per order, manual sent reference/status | official refund/reprint endpoint contract tests and approved provider write workflow, webhook/polling reconciliation (disabled for safety) |
| F08 assistant | deterministic text and optional redacted AI suggestion | validation of model account access/quality; explicit UX for suggestions |
| F09 email | Resend verify/reset/contact, critical alert, 7-day outstanding reminder, daily digest, preference/timezone, retry/dedup | verify delivery and error flows, refund/claim/connection change notifications |
| F10 finances | per-currency risk, requested/approved/confirmed, evidence note & prior ledger event; partial credit | policy-based eligibility estimation, true credit reconciliation, time saved hypothesis, evidence attachment/validation |
| F11 audit | free path, 250 orders (proposed), 1 shop and 90 days accessible, read only | accurate actual coverage/limit reporting & export, pilot |
| F12 landing | responsive public pages, interactive illustrative demo, FAQ/SEO routes/contact | legal/privacy review, accessibility/performance audit, analytics and full content |
| F13 payments | Checkout, portal, signed subscription webhook/dedup, plan gate | Stripe test/live validation, out-of-order race tests, downgrade and quota semantics, invoice/payment failure flows |

Audit default: <=250 accessible orders across <=90 days and one shop. Pro prototype: 1000 orders in the UTC calendar month and up to 3 shops. Do not charge or launch until quota counting and price are validated. Demo fixture is fictitious, not a benchmark. Exposure is not a potential refund.

MVP business goals from the brief: 5 authorized pilot sellers, 1,000 orders analyzed, precision target >=90% on reviewed sample, zero duplicate/unapproved requests. These are targets, not claims of achieved performance.

Release gates: documented legal permission for provider API, confirmed access; integration tests on staged Postgres, provider token and Stripe test account; rate-limit/replay/resilience and cross-tenant testing; accessibility and final policy review. See SECURITY.md.


## Production-readiness progress

The second iteration adds RLS/composite tenant constraints, restricted database role, authenticated export, atomic API quotas, DB-backed Better Auth limits, password-reset session revocation, email resend, explicit Printify consent and guided onboarding. Sync now uses page-atomic commits, renewable lease tokens, workspace locks, provider cooldown, fair bounded work and durable import metering. Billing is disabled by default; durable checkout attempts and signature/current-state reconciliation are implemented. The proposed Pro quota is now newly imported distinct orders in the UTC calendar month (existing refreshes do not consume quota); confirm this commercial definition before enabling Stripe. No external account or payment was used in development. See TESTING.md and PRODUCTION.md for evidence and outstanding acceptance.
