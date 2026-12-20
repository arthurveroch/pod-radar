# POD Radar

Private-beta MVP for independent Printify order monitoring, investigation workflow and verified refund tracking. The public website and demonstration are English-language. No provider actions are automated.

## Stack

- Next.js 16.5.3 App Router, React 19, TypeScript, Route Handlers
- Prisma 7.10.1 + PostgreSQL (Prisma 8 is currently pre-release)
- Better Auth with email/password, verification and reset
- CSS Modules, Lucide icons
- Stripe Checkout and customer portal; Resend email
- Optional OpenAI Responses API (`gpt-6-luna` default; feature flag)
- Vitest, Playwright, GitHub Actions

Exact dependency versions are locked in package-lock.json.

## Start locally

Requires Node.js 24 (22.12+ supported), npm and PostgreSQL. The demo and public pages do not require a database or any API keys.

```bash
npm ci
npm run dev
# http://localhost:3000 and http://localhost:3000/demo
```

For authenticated flows:

```bash
cp .env.example .env
docker compose up -d db
openssl rand -base64 32 # use for BETTER_AUTH_SECRET
openssl rand -base64 32 # separate TOKEN_ENCRYPTION_KEY
npm run db:deploy
# Provision restricted DB login and run prisma/roles/tenant-grants.sql (see docs/PRODUCTION.md)
npm run dev
```

Set `RESEND_API_KEY`, `MAIL_FROM` (verified domain), and auth URL/secret before signup. Set a Stripe test secret, recurring USD $29 price and signed webhook secret before billing tests. See [setup](docs/SETUP.md).

**Do not enable real Printify access until the operator validates commercial/API terms, token scopes and the intended account.** Current beta is read-only and manual investigation only. Do not send live data from an unauthorized shop.

## Checks

```bash
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e # starts the compiled app (build first)
```

For workers, use `npm run worker` or call GET /api/jobs from a trusted scheduler with a Bearer CRON_SECRET every 15 minutes. Keep live functions disabled until the go/no-go checklist passes.

## Read next

- [Agent instructions](AGENTS.md)
- [Product / acceptance matrix](docs/MVP.md)
- [Architecture and conventions](docs/ARCHITECTURE.md)
- [Setup and deployment](docs/SETUP.md)
- [API contracts](docs/API.md)
- [Security and go/no-go](docs/SECURITY.md)
- [Roadmap](docs/ROADMAP.md)
- [AI decision](docs/AI.md)
- [Production readiness and external setup](docs/PRODUCTION.md)
- [Verification evidence](docs/TESTING.md)

This is a development baseline, not a production-ready SaaS. Fixture data is fictional; no real supplier compensation or payment is represented.
