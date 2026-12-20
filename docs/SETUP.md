# Setup, environments and operations

## Local development

1. Install Node.js 24 and npm. Run npm ci.
2. Run npm run dev; visit /demo to explore without credentials.
3. For real accounts, copy .env.example to .env; use Docker Compose PostgreSQL 17 or a dedicated Postgres database.
4. Generate two independent secure random secrets (BETTER_AUTH_SECRET and TOKEN_ENCRYPTION_KEY). Set APP_URL/BETTER_AUTH_URL to the exact deployment origin. Set database connection. Run npm run db:deploy. Provision a separate restricted role and set TENANT_DATABASE_URL (see PRODUCTION.md). Production-mode merchant routes fail closed without it.
5. Configure a verified Resend sender/domain. Sign up, verify, sign in and request a reset test. No test accounts/credentials are included.
6. Stripe test mode (explicitly set BILLING_MODE=test): create a $29/month recurring USD price, provide STRIPE_SECRET_KEY, STRIPE_PRICE_ID and STRIPE_WEBHOOK_SECRET. Configure the signed endpoint /api/webhooks/stripe with customer.subscription.created/updated/deleted. Enable customer portal. Test success, failure and cancellation; return redirect does not activate rights.
7. Only with authorized Printify beta access: set PRINTIFY_BETA_ENABLED=true, verify minimal read scopes and validate costs/currency. Never configure a guessed currency. Start one selected shop, run a small audit, inspect evidence. No live write endpoints are present.
8. Optionally add OpenAI API key and ENABLE_AI_DRAFTS=true (default false).

## Deployment

Read [PRODUCTION.md](PRODUCTION.md) and run npm run check:env before staging; use npm run check:env -- --production for HTTPS requirements.

Deploy a Next.js Node runtime app to Vercel or a comparable service; use a hosted PostgreSQL service. Use separate staging and production instances/secrets. Build: npm run build. Apply migrations in an explicit controlled deployment step, not on request. Do not deploy the dev compose password externally.

Scheduler: execute npm run worker in a process with equivalent environment every 15 minutes initially, or send GET /api/jobs with Authorization: Bearer <CRON_SECRET> (minimum 32 chars). Configure cadence based on host plan and runtime; do not assume Vercel cron on every plan. Each job is bounded; cursor state allows batches across invocations. Observe current sync status/errors. Large datasets require a dedicated distributed queue and retry strategy.

Email: Resend has provider idempotency key and retry limits; disable preferences when needed. Contact needs CONTACT_EMAIL and production abuse protection.

Operational checklist: configure custom domain + HTTPS, secure cookies, protect database network, backups with restore drill, monitoring, alerts, rate limit, log redaction, dependency scanning, legal review, data retention/export/deletion request handling and incident response. Production integrations have not been verified from this repository alone.
