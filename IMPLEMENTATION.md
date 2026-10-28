# Ori implementation checklist

Executed against the master development prompt. Mutable state lives in Prisma (SQLite). Demo connectors only unless OAuth env vars are set.

- [x] Env, health, graceful shutdown
- [x] Prisma schema, db push, idempotent seed
- [x] Auth, RBAC, tenant isolation
- [x] BM25 search, citations, redaction, date filters
- [x] Connector interface (labeled demo adapters, sync history, retry)
- [x] Ask, Slack, Sources, Setup, Team, Pricing, Admin
- [x] Tests, README, start.sh
- [x] Invite accept flow, last-owner guard, CSRF bootstrap, 404
- [ ] Live Drive / Notion / Slack OAuth (blocked on credentials)
- [ ] Email delivery for invites
- [ ] Stripe / paid subscriptions
- [ ] PostgreSQL provider swap
