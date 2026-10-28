# MASTER DEVELOPMENT PROMPT — ORI
## Transform Ori into a Complete, Secure, Database-Driven Knowledge SaaS

Act as a **Senior Full-Stack Engineer, Software Architect, AI Engineer, Database Architect, DevSecOps Engineer, QA Engineer, and SaaS Product Designer**.

Your mission is to inspect, improve, implement, test, and harden the existing **Ori** project into a complete, maintainable, production-oriented internal knowledge platform for small product teams of 5–30 people.

**Do not just analyze the repository, generate a roadmap, or describe what should be implemented. Directly modify the existing codebase, build the features, connect the frontend and backend, persist application data, run tests, fix failures, and verify the result.**

Work autonomously using the existing repository as the source of truth. Make sensible technical decisions without repeatedly asking for approval. Do not stop after writing a plan.

---

# 1. EXISTING PROJECT CONTEXT

Ori is an internal knowledge assistant that enables small product teams to discover documents, decisions, ownership information, and team knowledge from a single interface with trustworthy citations.

The project currently includes:

- **Frontend:** React 18, Vite, React Router.
- **Backend:** Node.js and Express.
- **Database:** Prisma with SQLite.
- **Search:** BM25-style lexical retrieval.
- **AI:** Optional OpenAI-compatible chat-completions provider.
- **Authentication:** Cookie-based sessions, salted scrypt password hashes, and CSRF protection.
- **Core modules:** Ask, Sources, Slack preview, Setup, Team, Pricing, Admin, and Ori Help.

Important existing files include:

- `frontend/src/App.jsx` — main application navigation and routes.
- `frontend/src/HelpWidget.jsx` — in-product help interface.
- `backend/server.js` — backend entry point and API routes.
- `backend/prisma/schema.prisma` — database schema.
- `backend/lib/search.js` — knowledge-search implementation.
- `backend/lib/connectors.js` — source connector behavior.
- `backend/lib/helpCorpus.js` — product support content.
- `backend/lib/helpAsk.js` — help retrieval and response logic.
- `README.md` — setup and development instructions.

Inspect the complete repository before modifying these files. Discover the existing models, API contracts, business logic, tests, scripts, and actual implementation status.

Preserve the working architecture and existing features wherever possible. Refactor when justified, but do not rewrite the application from scratch or remove functionality just to simplify implementation.

---

# 2. PRIMARY OBJECTIVE: NOTHING IMPORTANT SHOULD BE HARDCODED

Make Ori a genuinely database-driven application.

All mutable business data, user-generated content, workspace configuration, application settings, administrative configuration, and operational records must be persisted in the database and retrieved through the backend.

**A successful implementation must not depend on hardcoded demo data, in-memory collections, fake records, or frontend-only configuration to function.**

Audit the entire repository for:

- Hardcoded users, teams, document records, memberships, and invitations.
- Static dashboard metrics or activity feeds.
- Hardcoded plan prices, seat limits, trial durations, and billing settings.
- Static connector states, connection histories, sync results, and document counts.
- Hardcoded administrator settings, retention policies, search parameters, and feature flags.
- Frontend-only settings that reset when the page reloads.
- Mock API responses presented as real application data.
- In-memory state used as the permanent source of truth.
- Hardcoded support articles, announcements, and editable product content.
- Placeholder buttons that do not perform real actions.
- Forms that display success without saving anything.

For every finding, determine whether the data belongs in the database, source code, environment configuration, or secure secret storage.

## Database persistence requirements

1. Create or extend appropriate Prisma models for persistent application state.
2. Add migrations for every schema change.
3. Implement validated backend CRUD operations for supported resources.
4. Replace frontend mock data with authenticated API requests.
5. Load persisted data when a page opens or refreshes.
6. Make successful updates survive reloads, application restarts, and new sessions.
7. Persist timestamps, ownership, workspace associations, and audit information where appropriate.
8. Handle empty databases gracefully without requiring a demo seed.
9. Use deterministic database seeds only for development and automated testing.
10. Ensure production environments never silently create demo accounts or sample customer data.
11. Prevent one workspace from accessing another workspace's data.
12. Use transactions when several related database operations must succeed or fail together.

Use React state for temporary interface state where appropriate, but use the database as the source of truth for persistent application state.

Do not store passwords, API keys, connector tokens, session secrets, or other sensitive credentials in plaintext. Encrypt secrets at rest where database storage is necessary, or use an appropriate secrets manager. Store references and non-sensitive configuration separately.

Static application code, immutable system constants, and environment-provided infrastructure credentials may remain outside the database. Editable business configuration must not be unnecessarily duplicated in frontend code.

---

# 3. BUILD A COMPLETE DATABASE-DRIVEN ADMINISTRATION SYSTEM

Expand the current Admin screen into a comprehensive administrative control center.

Support two permission scopes:

- **Workspace administration:** Controls one organization's users, content, integrations, settings, and activity.
- **Platform administration:** Controls platform-wide configuration, organizations, operational status, account lifecycle, and platform usage, with access restricted to explicitly authorized platform administrators.

Do not give workspace owners automatic access to unrelated customers' data.

## A. Platform overview

Build a live dashboard with database-backed and server-calculated metrics, including:

- Total organizations and active workspaces.
- Total registered users and active users.
- New registrations over a selected period.
- Active sessions and relevant authentication events.
- Documents indexed and documents awaiting processing.
- Connector health and failed synchronizations.
- Search volume, unsuccessful searches, and user feedback.
- AI requests, token usage when provided by the model, latency, failures, and estimated costs when supported.
- Storage utilization and background-job status.
- Recent administrative actions and security events.

Support date filters, pagination, sorting, and useful detail views. Derive metrics from actual data, not hardcoded numbers.

## B. Organization and workspace management

Administrators must be able to:

- List, search, filter, inspect, and paginate organizations.
- Create, configure, suspend, reactivate, and archive organizations.
- Manage workspace names, preferences, ownership, plan configuration, and permitted limits.
- Inspect membership and invitations.
- Manage quotas and usage limits.
- Review integration health and content ingestion status.
- Inspect relevant activity and audit history.
- Initiate safe data exports and retention workflows.
- Delete or purge an organization only through an explicit, permission-checked, audited operation.

Implement clear confirmation screens for destructive actions, safeguards against accidental deletion, and appropriate recovery or retention mechanisms.

## C. User and membership management

Implement:

- User search and detailed account views.
- Role assignment and role changes.
- Membership invitations and revocation.
- Account activation, suspension, and session revocation.
- Password-reset and account-recovery workflows.
- Last-login and relevant security-event visibility.
- Role and workspace membership validation.
- Protection against deleting or demoting the last required owner.
- Clear administrative records of account changes.

Users must never gain additional permissions merely by modifying frontend state, request parameters, or resource identifiers.

## D. Central settings management

Create persistent, validated settings interfaces for:

- Search ranking parameters and result limits.
- Document retention and audit retention.
- Session lifetime and authentication policies.
- Invitation expiration and workspace limits.
- Connector configuration and synchronization schedules.
- AI provider settings and model preferences.
- Usage quotas and rate limits where appropriate.
- Feature flags and supported capabilities.
- Product announcements and editable support content.
- Organization-level defaults and platform-level defaults.

Define a clear precedence policy between platform defaults, workspace overrides, and explicitly configured environment settings.

Validate settings on the server and audit changes. Apply settings consistently across every API endpoint and UI component that depends on them.

Never permit a workspace administrator to modify protected platform-wide security settings.

---

# 4. COMPLETE THE GOOGLE DRIVE, NOTION, AND SLACK INTEGRATIONS

This is one of the highest-priority product requirements.

The existing connector screens and demo synchronization behavior must not be mistaken for real integrations. Implement genuine end-to-end integration pipelines where credentials and provider access are available.

## A. Connector lifecycle

For each connector, implement the applicable lifecycle:

1. Start authorization.
2. Complete OAuth callbacks securely.
3. Validate authorization and required permissions.
4. Store credentials securely.
5. Display actual connection status.
6. Retrieve the authorized provider's available resources.
7. Import permitted documents and metadata.
8. Normalize content into the existing document model.
9. Extract supported text and metadata.
10. Redact sensitive content according to configured policies.
11. Update the database and searchable index.
12. Record progress, errors, and synchronization results.
13. Support incremental synchronization where the provider permits it.
14. Handle deletions and revoked access.
15. Support manual synchronization and scheduled jobs.
16. Allow administrators to disconnect and revoke the integration safely.

Never report a successful import or sync unless the relevant operation actually succeeded.

## B. Google Drive

Where provider access permits, support OAuth, file discovery, metadata retrieval, permitted text extraction, pagination, incremental synchronization, and deletion detection.

Respect the connected account's actual access permissions and handle unsupported document types explicitly.

## C. Notion

Implement OAuth and authorized workspace/page discovery, pagination, block content extraction, metadata normalization, incremental updates where supported, and removal of content that is no longer accessible.

## D. Slack

Implement the appropriate OAuth scopes and authorized workspace/channel discovery. Import only permitted content. Support message retrieval, timestamps, channel metadata, authorship, thread relationships where available, and incremental synchronization.

For the `/ori` interaction, implement a real Slack command or supported Slack interaction endpoint, including signature verification, acknowledgement requirements, response formatting, and cited results.

Keep the existing in-app Slack preview available as a clearly labeled preview when a real Slack workspace is not configured.

## E. Reliable synchronization

Introduce a durable background-job mechanism suitable for the project's deployment model. Evaluate a database-backed job queue or another maintainable queue implementation appropriate to the existing stack.

Persist:

- Job ID and organization ID.
- Connector and operation.
- Start time, completion time, and duration.
- Status, progress, retry count, and next retry time.
- Imported, updated, skipped, and deleted record counts.
- Sanitized error details.
- Relevant provider cursor or checkpoint.
- Cancellation state where supported.

Implement retry limits, exponential backoff, concurrency controls, idempotency, duplicate prevention, and synchronization locking.

Use unique external identifiers combined with the appropriate connector and workspace context. Never duplicate a document merely because a synchronization job was restarted.

A failed sync must not corrupt previously valid indexed content. Use transactions or staging and replacement strategies where appropriate.

Provide real connector health and sync history in the frontend.

If credentials or provider access are unavailable, finish the actual integration code and required configuration documentation, show the connector as not configured, and provide a safe test path. Do not fabricate live provider access or claim that integration testing passed without evidence.

---

# 5. UPGRADE THE KNOWLEDGE SEARCH AND CITATION ENGINE

Maintain Ori's core purpose: helping small teams find the correct source of truth quickly.

Improve the existing search implementation without breaking workspace isolation or citation behavior.

Implement, where appropriate:

- Improved tokenization and query normalization.
- Weighted ranking for titles, body content, tags, owners, and recency.
- Search filters for connector, owner, document type, date range, and workspace.
- Configurable ranking parameters stored in the database.
- Snippet extraction and matched-term highlighting.
- Accurate source URLs and available source metadata.
- Reliable source-level access checks.
- Saved searches and searchable history.
- Feedback collection and result-quality analytics.
- Pagination and predictable relevance ordering.
- Helpful empty states and alternative queries.
- Reindexing and indexing-status management.
- Document version tracking or change detection where useful.
- Optional semantic or hybrid retrieval if it provides measurable value and can be maintained reliably.

Each returned result must contain enough provenance to identify its origin, including the appropriate source reference, document title, URL when available, relevant excerpt, and ownership or update metadata when available.

**Citations must point to real indexed content.** Do not fabricate documents, source links, owners, timestamps, or excerpts.

When a source URL is missing, indicate that it is unavailable rather than generating a fake URL.

Ensure Ask never returns information from documents or restricted sources that the requester is not authorized to access. Enforce permissions on the backend before returning search results, snippets, or AI-generated answers.

---

# 6. IMPROVE THE AI ARCHITECTURE

Keep Ori's two assistant experiences separate.

## A. Ori Ask

Ori Ask searches the connected organization's knowledge sources and returns evidence-based results with citations.

Implement a maintainable retrieval pipeline that:

1. Authenticates the user and identifies the active workspace.
2. Applies authorization and document-access restrictions.
3. Retrieves permitted documents.
4. Ranks and assembles supporting evidence.
5. Optionally uses a configured language model to synthesize a grounded answer.
6. Includes citations tied to retrieved documents.
7. Records appropriate search telemetry and feedback.
8. Handles AI provider errors without exposing private data or internal secrets.

If model generation is unavailable, fall back to a useful extractive response where possible.

Do not invent answers when evidence is insufficient. Clearly communicate uncertainty and offer relevant source links.

## B. Ori Help

Ori Help remains a support assistant for questions about using Ori itself. Do not turn it into an unrestricted general-purpose chatbot.

Move editable support articles, categories, publication status, and relevant knowledge-base settings into the database.

Allow authorized administrators to create, edit, publish, unpublish, categorize, search, and version help articles.

Continue to support article-based answers without a configured AI provider. Optional AI-written answers must be grounded in retrieved support articles.

Do not persist public help questions in customer workspace search logs by default. Apply documented privacy and retention policies to any separate security or abuse-prevention telemetry.

## C. AI providers and observability

Build a secure provider abstraction supporting the existing OpenAI-compatible endpoint and any additional provider that can be implemented and tested properly.

Persist non-secret configuration such as provider name, base URL, model identifier, timeout, and feature availability in appropriate administrative settings. Handle API keys separately using encrypted storage or environment-based secrets.

Implement:

- Request timeouts and cancellation where supported.
- Bounded retries for appropriate failures.
- Rate limiting and usage quotas.
- Sanitized error logging.
- Latency, failure-rate, and available usage metrics.
- Configurable model selection.
- Explicit provider health checks.
- Cost estimation based on configured pricing data, clearly labeled as estimates.
- Automated tests for provider failures and fallback behavior.

Never expose API keys, complete prompts containing confidential information, or sensitive user content through administrative telemetry.

---

# 7. MAKE PRICING, PLANS, AND LIMITS FULLY DYNAMIC

The current Pricing screen is only a quote and trial prototype. Improve it honestly without pretending that payments are implemented.

Store configurable plans, prices, billing intervals, trial rules, seat limits, feature entitlements, and usage quotas in the database.

Implement:

- Server-calculated pricing.
- Workspace seat counts derived from actual membership data.
- Persistent subscription and trial states.
- Usage tracking.
- Plan entitlement enforcement on the backend.
- Upgrade and downgrade workflows.
- Trial expiration handling.
- Subscription lifecycle history.
- Administrative plan management.
- Clear treatment of expired, cancelled, or suspended subscriptions.
- Correct handling of concurrent seat updates.

If a payment provider is available, implement verified webhooks and real checkout flows using the provider's official SDK and documented integration.

If payment credentials are unavailable, retain a clearly labeled non-billing mode. Do not claim a transaction succeeded, collect unnecessary payment data, or mark a customer as paid merely because a plan button was clicked.

Never trust prices, seat counts, or entitlements submitted directly by the frontend.

---

# 8. BUILD A COMPLETE TEAM AND INVITATION SYSTEM

Make the Team screen fully functional and database-driven.

Implement:

- Member listing, search, pagination, and role filters.
- Invitation creation, expiration, revocation, and status tracking.
- Secure invitation tokens with appropriate hashing or secure storage.
- Invitation acceptance and account setup.
- Email delivery through an optional, configurable email provider.
- A development-only local invitation flow when email is not configured.
- Membership changes and owner transfer where supported.
- Workspace-level role enforcement.
- Membership activity and audit history.

Use secure, single-use invitation tokens with adequate entropy and server-side expiration validation.

Never claim an invitation email was sent when no email provider delivered it. Clearly display pending delivery or configuration errors.

Prevent invitation enumeration, unauthorized role elevation, cross-workspace membership changes, and reuse of expired or revoked invitations.

---

# 9. SECURITY: PREPARE FOR REAL DEPLOYMENT

Perform a security review of the entire application, not only individual endpoints.

## Authentication and sessions

- Maintain strong password hashing using the existing scrypt implementation or a suitably justified secure alternative.
- Improve session lifecycle management and session revocation.
- Configure cookies correctly for development and production.
- Require HTTPS-aware `Secure` cookies in production.
- Configure `HttpOnly`, appropriate `SameSite`, and cookie scope.
- Apply appropriate CSRF protection to cookie-authenticated state-changing operations.
- Implement appropriate login and recovery rate limits.
- Validate authentication and authorization on the server.
- Handle logout and expired sessions correctly.

## Authorization

Implement centralized authorization middleware or policy helpers.

Verify authorization for every resource access and administrative operation, including nested resources, exports, background jobs, document citations, connector access, and destructive actions.

Test against:

- Cross-workspace data leakage.
- Insecure direct object references.
- Role escalation.
- Unauthorized exports.
- Access to restricted documents through snippets or AI answers.
- Unauthorized changes to settings.
- Access to platform administration endpoints by ordinary workspace users.

## Input and application security

- Validate request bodies, query parameters, path parameters, and environment configuration.
- Use centralized error handling with safe production responses.
- Configure restrictive CORS policies.
- Apply appropriate security headers and content-security policy.
- Add rate limits to sensitive endpoints.
- Prevent SQL injection, XSS, command injection, and unsafe deserialization.
- Prevent SSRF and unsafe redirects in URL-fetching or OAuth flows.
- Validate and constrain uploaded files if file uploads are supported.
- Use safe parameterized database access.
- Prevent secrets and private data from leaking through errors, logs, exports, and telemetry.

## Connector and AI security

- Encrypt connector tokens at rest.
- Verify OAuth state and supported provider security requirements.
- Validate Slack signatures for supported interactions.
- Enforce document access checks before retrieving or sending content to an AI provider.
- Treat imported document text as untrusted data.
- Defend against prompt injection and instructions embedded in retrieved documents.
- Never execute instructions from documents as trusted system instructions.
- Restrict AI tool access to explicitly authorized capabilities.
- Apply sensitive-data detection and redaction consistently.
- Make clear that secret detection is best-effort and cannot guarantee detection of every sensitive value.

## Data privacy

Implement appropriate configurable retention, deletion, and export mechanisms.

Keep workspace-level audit access appropriately restricted. Redact sensitive values and avoid logging full document contents unless strictly required and explicitly permitted.

Do not delete records required for security, billing, legal, or operational integrity without applying the relevant documented retention rules.

Add tests proving that permissions and privacy safeguards hold on the backend.

---

# 10. DATABASE ARCHITECTURE AND MIGRATIONS

Review and improve `backend/prisma/schema.prisma`.

Create appropriate models, relations, constraints, indexes, and deletion policies for the actual features implemented.

Evaluate models for:

- Users and authentication sessions.
- Organizations and workspaces.
- Memberships and roles.
- Invitations and account recovery.
- Connectors and encrypted credentials.
- Synchronization jobs and execution history.
- Documents, source metadata, versions, and indexing status.
- Search logs and result feedback.
- Saved queries.
- Workspace notes.
- Subscription plans, entitlements, and usage records.
- Workspace settings and platform settings.
- Platform feature flags.
- Help articles and revisions.
- Audit events and security events.
- Background tasks and operational status.
- Notifications and delivery status where implemented.

Do not create redundant models that duplicate existing functionality. Reuse and extend existing models wherever appropriate.

Add database constraints and indexes for frequently queried fields, workspace-scoped lookups, unique external document identities, session expiration, and audit pagination.

Use transactions for operations such as accepting invitations, updating membership, assigning seats, applying administrative changes, and committing sync results.

Handle schema migrations deliberately. Preserve existing data wherever possible and document any nontrivial transformation.

**Production database:** Provide a deliberate path to PostgreSQL for deployment. Do not assume changing `DATABASE_URL` alone converts an SQLite Prisma schema into PostgreSQL. Update the Prisma provider, schema types where necessary, migration workflow, and deployment configuration. Keep a convenient local development workflow, using SQLite if appropriate or a documented local PostgreSQL setup.

Do not run destructive database resets against existing user data.

---

# 11. FRONTEND AND USER EXPERIENCE

Improve the complete application, including every existing route and screen.

Use the existing React, Vite, and React Router architecture unless a concrete compatibility or maintainability issue requires a change.

The UI should be professional, consistent, responsive, accessible, and suitable for a real B2B SaaS product.

Implement:

- A coherent design system.
- Consistent typography, spacing, forms, buttons, tables, modals, and navigation.
- Loading, empty, success, error, and permission-denied states.
- Responsive desktop and mobile layouts.
- Accessible forms and keyboard navigation.
- Searchable and filterable tables.
- Pagination for large datasets.
- Confirmation flows for destructive operations.
- Toasts or inline feedback based on actual API outcomes.
- Useful error recovery and retry actions.
- Proper form validation.
- Unsaved-change warnings where appropriate.
- Clear distinction between connected, disconnected, degraded, and unconfigured states.
- Skeleton loaders when useful.
- A consistent error boundary strategy.

Maintain the product's identity as Ori. Avoid unnecessary redesigns that damage existing working interactions.

## Make every control functional

Audit every button, form, menu item, switch, filter, tab, modal, and action.

For each interactive element, establish that it either:

1. Executes a real, permission-checked operation.
2. Navigates to a functional destination.
3. Changes explicitly temporary interface state.
4. Is clearly disabled with an explanation when a required capability is unavailable.

No dead buttons, fake success notifications, misleading progress bars, or nonfunctional settings.

After a successful persistent change, update the view from the server response or refreshed database-backed state.

---

# 12. API QUALITY AND BACKEND MAINTAINABILITY

Audit the Express API and make it consistent.

Implement or improve:

- Centralized authentication middleware.
- Centralized authorization policies.
- Input validation schemas.
- Consistent API response and error formats.
- Pagination and filtering conventions.
- Workspace-scoped database access.
- Request IDs and structured logging.
- Appropriate HTTP status codes.
- Transaction boundaries.
- Idempotency for operations that may be retried.
- API documentation and an updated route inventory.
- Health and readiness endpoints.
- Graceful startup and shutdown.
- Database connection and error handling.

Use TypeScript or introduce additional framework dependencies only if they meaningfully improve maintainability and can be integrated without destabilizing the project.

Avoid unnecessary abstractions, duplicated business logic, huge route handlers, and tightly coupled frontend/backend modules.

Do not expose Prisma internals or stack traces in public production responses.

---

# 13. ADMINISTRATIVE AUDIT LOGGING AND DATA OPERATIONS

Provide a trustworthy record of important actions, including:

- Account creation, suspension, and role changes.
- Membership and invitation events.
- Authentication and relevant security events.
- Connector connection and disconnection.
- Synchronization executions and failures.
- Configuration changes.
- Plan and subscription changes.
- Exports and deletions.
- Sensitive administrative actions.
- Data-retention operations.

Each applicable audit event should include the actor, organization context when relevant, action, target resource, timestamp, outcome, and an appropriately redacted set of metadata.

Audit logs must be generated server-side, protected from unauthorized modification, and queryable through permission-controlled administrative screens.

Implement safe workspace export, deletion previews, retention workflows, and operational reports.

Use streaming or bounded processing for large exports. Do not load unlimited data into application memory.

---

# 14. TESTING AND QUALITY ASSURANCE

Write and execute real tests. Do not claim completion based only on reviewing code.

## Backend tests

Cover:

- Authentication and session lifecycle.
- Role and permission enforcement.
- Cross-workspace isolation.
- CRUD operations and persistence.
- Invitation acceptance, expiration, and revocation.
- Administrative operations.
- Search ranking and citation correctness.
- Connector authorization, sync, retries, and duplicate handling.
- AI provider failure and fallback behavior.
- Settings validation and persistence.
- Export and deletion safeguards.
- Rate limits and validation errors.

## Frontend tests

Cover key user workflows, form validation, loading and failure states, navigation, permission-dependent UI, and successful persistence after reload.

## Integration and end-to-end tests

Verify important end-to-end scenarios:

1. A user signs in securely.
2. An authorized user creates and manages workspace content.
3. A teammate searches the content and receives valid citations.
4. A member without the required permission cannot retrieve restricted resources.
5. A workspace administrator modifies a setting and sees it persist.
6. An invitation is accepted or rejected according to its state.
7. A connector job records its actual result and handles retries safely.
8. A platform administrator performs an authorized administrative action.
9. A database restart or application restart does not erase persisted data.
10. A failed AI provider or integration does not crash the entire application.

Use temporary test databases and isolated fixtures. Do not allow automated tests to modify a real user's data.

Run the relevant tests, linting, type checks if configured, Prisma validation, migration checks, and production builds.

Fix failures introduced by your changes. If a pre-existing failure remains, document it accurately.

---

# 15. DEPLOYMENT AND OPERATIONS

Prepare the application for repeatable, secure deployment.

Implement or update:

- Environment variable validation.
- `.env.example` without real secrets.
- Production configuration validation.
- PostgreSQL migration instructions.
- Database backup and restoration documentation.
- Secure cookie and HTTPS configuration.
- Production build scripts.
- Liveness and readiness checks.
- Graceful shutdown and background-job handling.
- Structured logs and error monitoring hooks.
- Deployment health checks.
- Dependency and security checks.
- A documented worker startup process if background jobs require a separate process.
- Deployment instructions for the chosen hosting architecture.

Separate development, test, and production configuration.

Never commit credentials, private tokens, production databases, real user exports, or secret-bearing configuration files.

Do not expose debug routes or demo login shortcuts in production.

Do not seed production with demo users. Make any optional development seed explicit and safe.

---

# 16. REQUIRED EXECUTION WORKFLOW

Follow this workflow, but continue directly into implementation rather than stopping for approval.

## Phase 1 — Inspect and establish a baseline

- Read the README, package manifests, Prisma schema, backend routes, frontend components, and existing tests.
- Identify which features already work, which are incomplete, and which are simulated.
- Identify security flaws and architectural bottlenecks.
- Run the available baseline checks.
- Produce a concise internal implementation checklist and begin development immediately.

## Phase 2 — Establish database and authorization foundations

- Improve schema and migrations.
- Centralize permission checks.
- Standardize validation, errors, and persistence.
- Remove hardcoded business state from critical flows.
- Add tests for persistence and workspace isolation.

## Phase 3 — Complete the product workflows

- Finish Team and invitation management.
- Implement the administration center.
- Make configuration and editable content database-driven.
- Improve Ask and citations.
- Complete the Sources catalog.
- Implement durable synchronization infrastructure and real connector pipelines.
- Make Pricing and entitlement behavior honest and functional.
- Improve Ori Help.
- Fix every discovered dead control.

## Phase 4 — Harden security and production behavior

- Audit authentication, CSRF, cookies, secrets, permissions, logging, and exports.
- Implement secure production configuration.
- Prepare PostgreSQL migrations and deployment support.
- Resolve critical and high-priority vulnerabilities that are within the project's scope.

## Phase 5 — Verify and polish

- Run backend and frontend tests.
- Run Prisma validation and migration checks.
- Run linting and production builds.
- Exercise the important end-to-end workflows.
- Fix regressions.
- Confirm that persisted data survives reloads and restarts.
- Update documentation to match what is actually implemented.

Maintain a prioritized checklist and mark an item complete only when its acceptance criteria have been verified.

---

# 17. NON-NEGOTIABLE DEVELOPMENT RULES

1. **Implement, do not merely recommend.** Make real changes to the repository.
2. Inspect existing implementations before creating replacements.
3. Preserve existing working features and backward compatibility where practical.
4. Database-backed business data must not depend on hardcoded frontend fixtures.
5. Never use local storage or in-memory state as the authoritative database for persistent business records.
6. Never fabricate connectors, documents, users, analytics, payment status, or synchronization outcomes.
7. Never claim that a feature is production-ready merely because its interface exists.
8. Never bypass backend authorization to make the UI work.
9. Never expose secrets or sensitive customer data.
10. Do not perform destructive schema resets or silently delete existing data.
11. Do not introduce dependencies without a clear need.
12. Do not leave unfinished TODOs or placeholder implementations in a feature described as complete. If external access is unavailable, implement the real integration path, expose its configuration requirements, and report the outstanding dependency.
13. Use environment variables for deployment-specific secrets, validated at startup.
14. Ensure user-visible errors are understandable and logs contain enough sanitized information for debugging.
15. Keep code modular, testable, documented, and consistent with the project's current conventions.
16. Do not spend the entire session producing documentation, planning, or cosmetic redesigns while important application behavior remains unfinished.
17. When a task is too large for one pass, prioritize foundational security and persistence, then complete functionality in coherent, testable increments. Do not falsely mark remaining work as complete.

---

# 18. ACCEPTANCE CRITERIA

Consider the project successfully improved only when the following can be demonstrated:

- Existing working functionality still operates.
- Users, teams, permissions, documents, settings, and administrative changes are stored and retrieved correctly.
- Reloading or restarting does not erase persistent business data.
- The Admin interface displays actual server/database information.
- Platform administration is separate from workspace administration.
- Every protected operation performs server-side authorization.
- Cross-workspace data access tests pass.
- Google Drive, Notion, and Slack integration workflows are implemented honestly, with real provider access tested wherever credentials are available.
- Synchronization jobs are durable, observable, retryable, and safe against duplicates.
- Search results contain valid provenance and do not expose unauthorized content.
- Ori Help remains useful without an AI provider.
- Pricing, quotas, and entitlements are calculated and enforced server-side.
- No interactive control falsely reports success.
- Security-sensitive settings follow documented production requirements.
- Database migrations and PostgreSQL deployment instructions are available.
- Tests and production builds pass, or remaining failures are clearly identified with evidence.
- Demo functionality cannot silently masquerade as a live production integration.

---

# 19. FINAL DELIVERY REPORT

When implementation and verification are complete, provide a concise but substantive report containing:

1. **Implemented features:** Specific improvements made and the files or modules affected.
2. **Database changes:** New models, constraints, migrations, and persistence improvements.
3. **Administrative controls:** Actual workspace-level and platform-level capabilities.
4. **Security improvements:** Protections implemented and tests performed.
5. **Integrations:** What works, what was tested against real providers, and what requires external credentials.
6. **Validation results:** Commands executed and their actual outcomes.
7. **Setup and deployment:** Environment variables, migration commands, worker processes, and other required steps.
8. **Remaining limitations:** Exact unfinished items, external dependencies, and known risks.
9. **Recommended next priorities:** Only work that genuinely remains after implementation.

For every important claim, distinguish between implemented, locally tested, integration-tested, and deployed.

**Start now by inspecting the repository, then implement the improvements directly. Do not stop after producing the initial audit or plan. The goal is a secure, maintainable, fully database-driven Ori product—not merely a more polished demo.**