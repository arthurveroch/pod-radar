# HTTP contracts

All merchant endpoints require verified Better Auth session; unsafe methods reject cross-origin requests. Tenant comes from session, never body. JSON input is validated with Zod. Error responses include error + correlationId where common wrapper is used.

| Method / path | Input / output |
|---|---|
| GET /api/auth/*, POST /api/auth/* | Better Auth route handler |
| GET /api/dashboard | dashboard DTO, no secrets |
| GET /api/orders, /api/incidents, /api/claims | workspace-specific arrays |
| GET /api/incidents/:id | incident, order, local observations, related claim |
| POST /api/incidents/:id | action dismiss/reopen, nonempty reason |
| POST /api/integrations/printify/connect | token, consent:true; official API test + encrypted persistence, private-beta flag |
| POST /api/integrations/printify/select | ids array; shop quota and ownership |
| POST /api/integrations/printify/sync | empty body; bounded synchronous batch, imported/more/quotaReached |
| POST /api/integrations/printify/disconnect | empty; removes connection and deselects shops |
| POST /api/claims | action discriminated union; prepare(incidentId), edit(id,message), approve(id,message,consent:true), sent(id,reference?), update(id,status), financial(id,minor units,currency,source) |
| GET /api/refunds | currency-grouped metrics |
| GET/POST /api/settings | alertEmail, dailyDigest, timezone |
| POST /api/billing/checkout, /portal | empty; Stripe redirect URL |
| POST /api/webhooks/stripe | raw body; signature verification, subscription events |
| GET /api/jobs | machine auth; bounded, due sync + email jobs |
| POST /api/ai/draft | incidentId; opt-in model-generated wording only |
| POST /api/export | Tenant-scoped JSON export, rate-limited; excludes secrets, billing identifiers and tracking numbers |
| GET /api/health | Liveness only, no dependency metadata |
| POST /api/contact | email, message, optional empty honeypot |

State transitions: draft -> approved -> sent (manual confirmation) -> pending/action_required -> resolved/rejected. Editing draft or approved resets approval. Approval expires in 24 hours; approval must match exact stored text. One investigation per order for beta. Independent monitoring state can be resolved without closing claim. Concurrent updates use updatedAt comparison; financial evidence and previous amounts recorded in audit log.

Printify adapter calls only GET /v1/shops.json and GET /v1/shops/{id}/orders.json with limit 10, page. Keep provider writes disabled; documented support request endpoints require a separate validation spike and signed-off contract. Do not call them based on guessed schema. Official docs: https://developers.printify.com/

Production-readiness: merchant mutations have bounded JSON bodies (16 KiB, auth 32 KiB and Stripe raw 256 KiB), exact origin validation and safe no-store errors. Checkout is disabled unless BILLING_MODE is explicitly test/live and all matching keys are configured. Workspace-scoped reads and mutations run through tenantTx; the Stripe/control-plane boundary is deliberately separate. Sync pages are committed atomically, cursor advances only after successful page, and random lease tokens prevent stale fetch commits. Free audit is capped at 250 lifetime newly imported orders; Pro cap is 1,000 newly imported orders per UTC month (including unknown source dates), existing rows may still be refreshed. This proposed quota definition needs owner approval before charging.
