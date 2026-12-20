# Security boundaries and launch gates

- Session verification in private pages and APIs; tenant-scoped lookups (including known IDs). No user-controlled workspace selection. Single-owner MVP, no teams.
- AES-256-GCM encrypted token with unique random nonce and workspace-associated authenticated data. Independent secret key. Never log token or raw provider payload; no secret in dashboard DTO.
- Better Auth email verification and reset, minimum password length 12, auth rate limiting. Production distributed limit/abuse defense outstanding.
- Stripe raw-body signature verification and event dedup; customer metadata must match workspace; browser return never activates. Verify replay ordering and concurrency before billing live.
- Claim costs integer minor units and explicit currency; audit records history of financial changes. User manual evidence is not third-party verified. No automatic financial/provider action; no reprint, cancellation, address change or customer refund.
- AI opt-in; redacted categorical data only, no buyer PII or sensitive raw orders. Output is suggestion only; never trusted for eligibility, approvals, or calls. App requires merchant to copy/review.
- PII minimization: omit buyer addresses, names, email, full raw API payload. Order identifiers/tracking are restricted to workspace.
- Audit log is append-only from application routes (not cryptographically tamper-proof). Use DB privileges and policy in production.
- No DB RLS migration yet: tenant isolation uses service scoping. Add DB RLS with explicit transaction-scoped tenant context and service roles before public multi-tenant launch. Test two distinct tenants and their known IDs.
- Live Printify connection is fail-closed by default. Need provider permission and verified scope, API response schemas, currency semantics and sampling; do not confuse indicative thresholds with policy.
- Rate-limit contact, AI and auth via durable store; bounded sync, notification backoff and secure scheduler implemented but require concurrent/failure testing. Large page counts need dedicated queue with robust rate budgets.
- Review legal/terms, privacy/GDPR roles and retention, vendor agreements, export/delete, data residency and backup lifecycle prior to production. Current legal pages explicitly mark development-stage notices.

Security acceptance: zero unauthorized reads/writes; zero duplicate claim submissions; demonstrate token handling, modern TLS, webhook replay, race/disconnect, credit history, job retries, restore and incident response. Do not mark accepted until tested and documented.
