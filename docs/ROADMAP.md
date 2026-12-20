# Next implementation iterations

## Pilot readiness (P0)

1. Run OAuth/terms and approved personal-token spike with the operator; inspect allowed read fields and billing currencies.
2. Stand up staging Postgres, actual Better Auth/Resend email verification and Stripe test mode; test both tenant boundaries and billing transitions.
3. Harden pagination, provider normalization, audit coverage reporting, sync leasing/locking and downgrade semantics. Avoid unknown-status actions; configurable business calendar and reliable provider dates. Add policy evidence model and verified deadlines.
4. Complete notification event types, user preference and retries; add rate limiting, data export/deletion, RLS with transaction-local workspace, observability and backup/restore.
5. Verify provider support request schemas and only then implement eligible claim/reprint submission with immutable approvals, idempotency key, durable job, read-before-retry and webhook/poll reconciliation. Keep manual fallback available.
6. Complete E2E tests (two tenants, invalid token, partial refunds, billing and races), legal page review, accessibility/mobile, analytics and performance. Run authorized pilots, no public launch before go/no-go.

## P1 after reliable loop
Advanced carrier checks, supplier credit reconciliation, further AI copy quality experiments, Printful adapter, useful SEO tools.

## P2
Shopify/Etsy sales/channel integration, provider benchmarks based on authorized representative data, agencies and multi-member workspace role permissions.

No scraping, spam, automated merchant refunds, unapproved supplier messages or unauthorized direct print-provider contact.


Updated after readiness phase: local database isolation, auth, synchronization and Stripe fixture tests are implemented/passing. Prioritize hosted staging + actual authorized API validation, stable PG17 CI, provider policy/evidence and remaining operational/legal launch gates; do not redo completed local work.
