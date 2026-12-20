# Production readiness runbook

Status: local verification passes; **not authorized for commercial launch**. No real third-party account was used, no deployment created and no payment initiated. The feature branch can be reviewed and merged independently of deployment.

## Accounts and secrets the owner must configure

| Service | Owner action | Environment names |
|---|---|---|
| PostgreSQL (Neon/Supabase/other) | Create separate staging database; owner/migration connection plus restricted login as below. Use TLS. | DATABASE_URL, DIRECT_URL (optional), TENANT_DATABASE_URL |
| Application | Choose staging domain and base origin; generate independent strong secrets | APP_URL, BETTER_AUTH_URL, BETTER_AUTH_SECRET, CRON_SECRET, TOKEN_ENCRYPTION_KEY |
| Resend | Verify sender domain, configure API key, test signup/reset/digest/support | RESEND_API_KEY, MAIL_FROM, CONTACT_EMAIL |
| Printify | Obtain written/contractual authorization for beta access and confirm token minimum read scope, authorized merchant store(s), actual currency/cost semantics; OAuth approval remains a public-launch gate | PRINTIFY_BETA_ENABLED=true only when authorized; PRINTIFY_BILLING_CURRENCY only if verified; merchant token via Settings |
| Stripe | Use test account/keys and test recurring price, webhook secret, customer portal; no live charge or production billing flag before approval | BILLING_MODE=test, STRIPE_SECRET_KEY, STRIPE_PRICE_ID, STRIPE_WEBHOOK_SECRET |
| OpenAI (optional) | Create scoped key, set budget and test redacted suggestions | ENABLE_AI_DRAFTS=true, OPENAI_API_KEY, OPENAI_MODEL |
| Hosting | Link repository and staging branch when explicitly approved; configure Node 24, HTTPS, environment variables, health and monitoring | Vercel configuration included; no automatic paid schedule or deploy |

Do not paste any private key into GitHub issues, chat or source. Use hosting secret store/local ignored .env. Defaults are BILLING_MODE=disabled, PRINTIFY_BETA_ENABLED=false and ENABLE_AI_DRAFTS=false. No automatic claims or provider writes. Test mode never uses a live key.

## Database provisioning

1. Backup any existing database; run migrations on disposable/staging DB first. The initial migration is immutable. New composite FK constraints intentionally fail if existing rows violate tenant coherence; resolve any violations by reviewing data before deployment rather than dropping constraints.
2. Run `npm run db:deploy` using migration owner or DIRECT_URL. The control-plane DATABASE_URL must be trusted and capable of auth/workspace provisioning and worker/billing scans. The owner role bypasses RLS; keep credentials server-only.
3. As DBA, create a **distinct** login named pod_radar_tenant with an independent password, NOSUPERUSER NOBYPASSRLS NOINHERIT, no owner-role membership or ownership. Grant connect to the chosen database where necessary. Execute prisma/roles/tenant-grants.sql as the database owner on that database after migrating. On a managed host confirm you can create a restricted login; if not, do not deploy authenticated tenant data. Restrict default PUBLIC grants and ensure this login has no inherited elevated privileges. Set TENANT_DATABASE_URL to its TLS connection string.
4. Production tenantTx checks that RLS is active on every owned table before each transaction and sets transaction-local context. Test two authorized staging accounts, known IDs, and direct tenant login with no context (must see zero tenant rows). Do not use DB superuser as TENANT_DATABASE_URL.
5. For CI, scripts/provision-test-db.ts is intentionally limited to localhost disposable databases suffixed _test. Never use it to configure production.

## Deployment sequence (manual / owner-approved)

- Merge reviewed PR when CI passes; keep staging and production DB/account credentials separate.
- Run `npm run check:env` in the staging environment. `npm run check:env -- --production` requires HTTPS and rejects missing/mismatched configuration without external calls. It does not prove service access.
- On staging, apply migrations and restricted role grants; install/build with Node 24. Vercel settings in vercel.json do not create an account or initiate deployment.
- GET /api/health is liveness only; also verify login, dashboard and restricted tenant transactions. Configure TLS, backups and a restore drill, infrastructure monitoring, and trusted proxy/IP settings.
- Start scheduler **only with approval**: external trusted scheduler GET /api/jobs with Bearer CRON_SECRET, or node worker via npm run worker; start every 15 minutes and observe duration/rate budgets. No automatic Vercel cron is configured. Test failed provider/token, rate limits, email retries, no duplicate imports, and scheduler overlap. The bounded worker is not yet a distributed queue.
- Verify purchase in Stripe test mode, signed webhook, customer portal, failed payment/cancellation, duplicate concurrent checkout and stale webhook events. Test true Resend delivery and actual authorized Printify ingestion. Confirm Pro import quota semantics (1,000 newly imported distinct orders per UTC month, existing refreshes free) and $29 price with owner; both are proposed.
- Validate OpenAI quality/cost on redacted inputs only; no model decides eligibility. Keep disabled if not needed.

## Release gate

- Real provider data/permissions and OAuth or explicitly authorized alternative for public use; manual support channel, provider policy evidence, and no claim/financial automation until contract tested.
- Stable PG17 CI + hosted two-tenant and auth checks, real Stripe test and email delivery, monitored worker/load tests, privacy/legal review, retention and deletion workflow, backup restore, support process, accessibility and performance review.
- JSON export is implemented and excludes credentials/Stripe IDs/tracking; account deletion remains support-operated and requires retention/billing policy. Merchant-provided free text may be present in their export.
- Pilot five authorized merchants; measure false positives and real credits, not illustrative figures. Review quota and pricing, legal notices, current vendor terms and public launch approval.

## Coolify (Dockerfile build pack)

Use the repository root as the build context, `/Dockerfile` as the Dockerfile path and port `3000`. Set the health check to `GET /api/health` (liveness only). Supply secrets as runtime environment variables, not build arguments; the build does not need live API credentials. Keep the staging and production services separate, with HTTPS and the appropriate database roles.

The container runs as an unprivileged user on Node 24. It deliberately retains Prisma CLI and tsx for manual migration and worker commands. Before accepting traffic, run `npm run check:env -- --production`, apply `npm run db:deploy` and the restricted-role grants from the database provisioning section. These are not triggered automatically on application startup. Configure a separate scheduler only after approval. Rebuild and smoke-test the image on an approved staging environment before routing production traffic.

## Rollback

Disable feature flags first, stop scheduler, retain evidence, roll back app commit only if compatible with applied schema. Do not reverse migrations destructively; create a reviewed forward migration. In a suspected token leak revoke tokens at provider, rotate app secrets, investigate access and notify as legally required. Never log raw token or payment details.
