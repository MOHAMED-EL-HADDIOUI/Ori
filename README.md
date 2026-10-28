# Ori

Internal knowledge assistant for product teams of 5–30. Answers “where’s the doc?” from Drive, Notion, and Slack with citations.

Demo workspace: **Northwind Labs**. Connectors run in **labeled demo mode** unless OAuth client IDs are set.

## Stack

- Frontend: React 18, Vite, React Router (`frontend/`, port 5173)
- Backend: Node, Express (`backend/`, port 3001)
- Database: Prisma + SQLite (`backend/dev.db`). Schema provider is SQLite; switching to PostgreSQL requires changing `provider` in `backend/prisma/schema.prisma`, not only `DATABASE_URL`.
- Vite proxies `/api` to the API.

## Quick start

```bash
cp .env.example backend/.env
cd backend && npm install && npx prisma db push && npm run seed
cd ../frontend && npm install
bash start.sh
```

Or from the repo root:

```bash
bash start.sh
```

Open http://localhost:5173

Demo login: `maya@northwindlabs.com` / `ori-demo-14`  
Other seeded users use the same password (`jules@`, `priya@`, `sam@`, `asha@northwindlabs.com`).

## Scripts

```bash
# backend
cd backend
npx prisma db push
npm run seed
npm test
npm start

# frontend
cd frontend
npm run dev
npm run build
```

## Environment

See `.env.example`. Required for local demo:

- `DATABASE_URL` — default `file:./dev.db`
- `SESSION_SECRET`
- `TOKEN_ENCRYPTION_KEY`
- `DEMO_MODE=true`

Live connectors (optional; leave empty to stay in demo):

- `GOOGLE_DRIVE_CLIENT_ID` / `GOOGLE_DRIVE_CLIENT_SECRET`
- `NOTION_CLIENT_ID` / `NOTION_CLIENT_SECRET`
- `SLACK_CLIENT_ID` / `SLACK_CLIENT_SECRET` / `SLACK_SIGNING_SECRET`

Do not put LLM keys from the agent environment into this project. Ori Help can use optional `USER_LLM_API_KEY`, `USER_LLM_BASE_URL`, and `USER_LLM_MODEL` settings; leave them blank to use cited extractive answers.

For production, set `NODE_ENV=production`, use long unique values for `SESSION_SECRET` and `TOKEN_ENCRYPTION_KEY`, and configure explicit HTTPS origins with `CORS_ORIGIN` and `APP_ORIGIN`. The server refuses to start in production when these are absent.

## Database and deployment

Local development uses SQLite. Apply migrations with:

```bash
cd backend
npx prisma migrate deploy
npx prisma generate
```

The development seed is only run when `DEMO_MODE` is not `false`; production must set `DEMO_MODE=false` and provision the first platform administrator explicitly. For PostgreSQL, change the Prisma datasource provider to `postgresql`, set a PostgreSQL `DATABASE_URL`, create a reviewed migration from a staging copy, then deploy it with `prisma migrate deploy`. Changing only `DATABASE_URL` is insufficient.

Back up the production database before every migration and validate restoration from a backup in a non-production environment. Connector sync jobs are persisted in the database; run the API process continuously for manual syncs and add a dedicated worker before enabling scheduled sync intervals at scale.

## API

All JSON responses use `{ success, data, error }`. Session cookie `ori_session` or header `x-ori-session`.

| Method | Path | Who |
| --- | --- | --- |
| GET | `/api/health` | public |
| POST | `/api/login` | public |
| POST | `/api/demo` | public |
| POST | `/api/logout` | auth |
| GET | `/api/me` | auth |
| POST | `/api/ask` | auth |
| POST | `/api/help/ask` | public, rate-limited |
| POST | `/api/slack/ori` | auth |
| GET | `/api/docs/:id` | auth |
| GET | `/api/recent` | auth |
| POST | `/api/feedback` | auth |
| GET | `/api/connectors` | auth |
| POST | `/api/connectors/:id/toggle` | admin |
| POST | `/api/connectors/:id/sync` | admin |
| GET | `/api/catalog` | auth |
| POST | `/api/catalog` | auth |
| POST | `/api/catalog/:id/remove` | admin |
| GET | `/api/team` | auth |
| POST | `/api/team/invite` | admin |
| POST | `/api/team/invite/revoke` | admin |
| GET | `/api/invite/:token` | public |
| POST | `/api/invite/accept` | public |
| POST | `/api/team/remove` | admin |
| GET | `/api/log` | admin |
| GET | `/api/setup` | auth |
| POST | `/api/setup/progress` | auth |
| POST | `/api/setup/workspace` | admin |
| POST | `/api/team/invite/accept` | auth |
| POST | `/api/admin/retention` | admin |
| POST | `/api/admin/purge` | owner |
| POST | `/api/saved` | auth |
| GET | `/api/pricing` | auth |
| POST | `/api/pricing/quote` | auth |
| POST | `/api/pricing/select` | admin |
| GET | `/api/admin` | admin |
| POST | `/api/admin/search-config` | admin |
| GET | `/api/admin/export` | owner |
| GET | `/api/admin/settings` | admin |
| POST | `/api/admin/settings` | admin |
| GET | `/api/admin/help-articles` | admin |
| POST | `/api/admin/help-articles` | admin |
| POST | `/api/admin/help-articles/:id` | admin |
| GET | `/api/platform/overview` | platform admin |
| GET | `/api/platform/workspaces` | platform admin |
| POST | `/api/platform/workspaces/:id/status` | platform admin |
| GET/POST | `/api/platform/settings` | platform admin |

## Pricing (server-side)

- $12 / user / month, min 5, max 30
- Annual 20% off → $115.20 / user / year
- 5 seats monthly $60, annual $576
- 30 seats monthly $360, annual $3456
- No payment provider: plan selection stays `trial`

## Security

- Roles: owner, admin, member. Enforced on the server.
- Documents are queried by `teamId`. Cross-team IDs 404.
- Secrets (wifi, door codes, keys) are redacted at index time and refused at query time.
- Connector tokens would be encrypted at rest; demo mode stores no live tokens.
- Rate limit on `/api/ask` and `/api/slack/ori`.

## Tests

```bash
cd backend && npm test
```

## Known limits

- Drive / Notion / Slack OAuth is not live without credentials. Sync re-counts the seeded corpus and is labeled demo.
- No email delivery for invites; copy the `/invite/:token` link from Team.
- No Stripe. Do not treat trial selection as a paid subscription.
- SQLite for local demo. PostgreSQL is not a drop-in `DATABASE_URL` swap; the Prisma provider is SQLite.
- Automated secret detection is not perfect; admins can export and purge.
- Workspace notes added from Sources are stored per team, searchable immediately, and redacted before indexing.
