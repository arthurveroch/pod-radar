# Architecture and ownership

Modular monolith, MVC-inspired (the Next.js App Router is the web framework, not a traditional MVC router).

| Folder | Responsibility |
|---|---|
| src/app | File-based public, demo, protected pages and thin HTTP Route Handlers; metadata; route validation at boundary. |
| src/components | View layer. Grouped by page/domain: landing, overview, orders, incidents, claims, refunds, settings, billing, auth, contact, public-page. |
| src/components/reusable-ui | Shared presentation primitives, layout, navigation and CSS modules. |
| src/controllers | Request orchestration, schema parsing, session guard, mapping errors and HTTP responses. Small route-specific endpoints still use the common HTTP wrapper. |
| src/models | Domain types, normalized data and workspace-scoped Prisma read models; standalone fixtures. |
| src/services | Business use cases: deterministic rules, claims state machine, finance, Printify adapter, integration sync, email, billing, jobs and AI. |
| src/lib | Infrastructure: auth, db, session, HTTP, cryptography and client fetch helpers. |
| src/workers | Entry point for asynchronous job execution. |
| prisma | Prisma schema and append-only migrations, PostgreSQL. |
| tests | Vitest unit tests and Playwright E2E specifications. |
| docs | Product, design, integration contracts, security and deployment decisions. |

Flow: HTTP Route Handler -> session-derived workspace -> controller/service -> models/Prisma -> safe view DTO. Public views can be statically rendered. Private routes are dynamic, noindex. Browser interaction uses fetch to same-origin APIs, not direct storage. Demo owns no database rows.

Provider adapter: `listShops`, `listOrders(shop,page)`, `normalizeOrder`, `capabilities`. Read-only. Pagination tracks the next completed page using Shop.cursor; a random renewable lease and workspace advisory lock fence stale responses and serialize changes. Provider I/O is outside data-plane transactions. No historical events are fabricated: status observation starts from first import. Source and normalized status remain separate.

Auth: single owner workspace, Better Auth user hooks plus idempotent on-demand provisioning, verified sessions. Multi-member roles remain future work. Tenant-facing data queries use tenantTx with transaction-local pod.workspace_id and a distinct restricted PostgreSQL role. Database policies and composite foreign keys enforce row and relation scope. Auth provisioning, worker scans, billing reconciliation and global rate buckets use the privileged control-plane connection; keep these entrypoints narrow. Database credentials must not be accessible to a frontend.

Design: dark navy #101620, mint #62DFB1, light neutral app surface; native CSS Modules, responsive grids, accessible labels and status text. Page folders own their presentation; global CSS is restricted to reset/tokens/base typography.

Migrations: do not hand-edit a migration applied to shared DB. Generate locally, review SQL, commit, deploy via prisma migrate deploy. PostgreSQL money fields are integers. No secret is in the public repo.
