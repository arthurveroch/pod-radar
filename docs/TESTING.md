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
