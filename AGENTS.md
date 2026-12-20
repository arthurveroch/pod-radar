# Instructions for coding agents

Read docs/ARCHITECTURE.md, docs/MVP.md, docs/SECURITY.md and docs/API.md before modifications. The product is English; technical comments/docs may be in English. Do not invent completed integrations or silently change feature scope.

- Preserve App Router and Route Handlers. Do not replace Better Auth, Prisma, CSS Modules, Stripe, Resend or OpenAI without owner approval.
- Model/domain logic in models and services; controller boundaries in controllers; Next routes are thin; views in components, one folder per page with shared reusable-ui.
- Never access Prisma from a client component. Every owned query must use tenantTx and be constrained to the session-derived workspace, never from a client-provided tenant ID. Do not use the privileged db() for ordinary tenant queries; preserve RLS and composite foreign-key constraints. Use lockWorkspace in integration/financial mutations sharing synchronization state.
- Use integer minor units with an explicit currency; never sum currencies; never treat cost exposure or approval as confirmed refunds.
- Do not infer eligibility or trigger supplier actions based on a delay, a model answer or absent data. Do not enable provider writes without a verified contract and explicit immutable approval.
- No buyer PII in logs, imports, fixtures or AI requests. Never commit credentials or environment files.
- Keep external integration behind capability flags; distinguish demo from live.
- Add a test for each new rule or transition and update the docs. Run npm run typecheck, npm test, npm run build and relevant E2E tests.
- Work in a branch for future changes; keep commits focused. Review existing migration history before changing schema: create new migrations rather than rewriting applied ones.
- Read docs/PRODUCTION.md before deployment work; never activate live billing, real Printify or paid services without owner confirmation. Record incomplete requirements and test gaps honestly in docs/MVP.md. Do not label live features production-ready without an authorized staging test.
