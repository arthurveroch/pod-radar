# Verification record — initial MVP

Executed locally against the source committed to main (Node.js 24):

- npm install: passed.
- npm run typecheck: passed.
- npm test: 13 tests passed across 5 files (rules, claims, financial aggregation, adapter, encryption).
- npm run build: passed; App Router generated public and dynamic routes.
- Production server HTTP smoke: 200 for /, /demo, /demo/orders, /demo/incidents, /demo/incidents/incident-0, /demo/claims, /demo/refunds, /pricing, /free-order-audit, /login, /signup, /robots.txt, /sitemap.xml.
- Configuration-only auth smoke (no database connection required for absent session): GET /api/dashboard returned 401; GET /app redirected to /login (307); cross-origin POST /api/claims returned 403; unconfigured Stripe webhook rejected with 503.
- Playwright browser install was attempted but Chromium download failed in the execution environment. E2E scenario is committed and CI runs it when Chromium is available. Visual/mobile verification and interaction tests are not claimed as passed.

Not executed: real Postgres migration & tenant DB integration tests, actual Printify read, actual email verification/delivery, Stripe test-mode payment or webhook, OpenAI API request, real provider policy and support-request validation, and deployment. Use authorized staging credentials and complete remaining acceptance checks in MVP.md and SECURITY.md before live use.

The initial source is a development baseline, not a fully validated production release.


# Production-readiness iteration

Local tests used a disposable PostgreSQL 19 binary in the execution environment, not any merchant or hosted database. GitHub CI uses stable PostgreSQL 17. Both migrations applied; restricted role grants were installed. The initial migration was not rewritten.

- TypeScript and Next.js production build: passed.
- Vitest: 25/25 across 10 files including actual PostgreSQL row-level policies, composite relation rejection, pooled tenant context, concurrent atomic rate limiting, Better Auth verification/sign-in/reset/revocation with mocked email transport, Printify import idempotence/cooldown/disconnect race with mocked provider, signed Stripe events/replay/current-state reconciliation with mocked Stripe API.
- Playwright: 2/2 (desktop public demo flow and mobile viewport navigation/overflow), using a temporary local Chromium executable after the system launcher failed. No browser binary or test secrets committed.
- No production payment, provider write, real email, external API account call or deployment was made.

Remaining: stable PostgreSQL 17 CI run, actual authorized Printify data and terms, actual Resend delivery, Stripe test-mode Checkout/portal/webhook, OpenAI test with redacted input, monitored staging scheduler, larger data/load tests, expanded accessibility and multi-browser coverage, retention/deletion process, legal review and production approval.
