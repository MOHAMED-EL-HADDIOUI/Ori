export const team = {
  name: "Northwind Labs",
  size: 14,
  industry: "B2B product",
  workspace: "northwind-labs.slack.com",
};

export const connectors = [
  {
    id: "drive",
    name: "Google Drive",
    status: "connected",
    account: "docs@northwindlabs.com",
    lastSync: "2 min ago",
    items: 86,
  },
  {
    id: "notion",
    name: "Notion",
    status: "connected",
    account: "Northwind Labs workspace",
    lastSync: "4 min ago",
    items: 41,
  },
  {
    id: "slack",
    name: "Slack",
    status: "connected",
    account: "northwind-labs",
    lastSync: "1 min ago",
    items: 128,
  },
];

export const docs = [
  {
    id: "d1",
    source: "notion",
    type: "page",
    title: "Q4 Product Spec — Ori Knowledge Bot",
    path: "Product / Specs / Ori",
    url: "https://notion.so/northwind/ori-q4-spec",
    owner: "Maya Chen",
    updated: "2026-10-21",
    tags: ["product", "spec", "ori", "q4"],
    snippet:
      "Ori answers 'where's the doc for X?' across Drive, Notion, and Slack for teams of 5–30. Success metric: time-to-doc under 20 seconds.",
    body: `Ori is an internal knowledge bot for small product teams. It connects Google Drive, Notion, and Slack and answers questions like "where's the onboarding doc?" or "who owns billing?"

Positioning: crowded category, so we only serve product teams of 5–30 people. No enterprise search. No 10k-seat deployments.

Q4 scope:
- Connect Drive folders, Notion workspace, Slack public channels
- Natural language ask with cited sources
- Recency and owner ranking
- Slack slash command /ori

Out of scope: email, Confluence, private DMs, auto-write to docs.

Owners: Maya (PM), Jules (eng), Priya (design).`,
  },
  {
    id: "d2",
    source: "drive",
    type: "gdoc",
    title: "New hire onboarding — Product & Eng",
    path: "People / Onboarding / 2026",
    url: "https://docs.google.com/document/d/onboarding-pe",
    owner: "Sam Okonkwo",
    updated: "2026-10-14",
    tags: ["onboarding", "new hire", "people", "eng", "product"],
    snippet:
      "Day 1–14 checklist: laptop, GitHub, Notion access, Drive shared drive, Slack channels, first PR, product walkthrough with Maya.",
    body: `Welcome to Northwind Labs. This is the onboarding doc for product and engineering.

Day 1
- Collect laptop from Sam
- Join Slack: #eng, #product, #ship, #random
- Accept Notion invite (workspace: Northwind Labs)
- Shared Drive: Northwind / Product, Northwind / Eng

Week 1
- Read Q4 product spec
- Pair with Jules on a small PR
- Shadow one customer call

Week 2
- Own a tiny ship
- Write a 1-pager in Notion under Product / Specs

Questions: ping Sam in #people.`,
  },
  {
    id: "d3",
    source: "drive",
    type: "gsheet",
    title: "Q4 hiring tracker",
    path: "People / Hiring",
    url: "https://docs.google.com/spreadsheets/d/hiring-q4",
    owner: "Sam Okonkwo",
    updated: "2026-10-24",
    tags: ["hiring", "recruiting", "headcount", "people"],
    snippet:
      "Open roles: Senior backend, Product designer, Founding AE. Pipeline in columns: sourced, screen, onsite, offer.",
    body: `Q4 hiring tracker for Northwind Labs (14 people today, target 18 by Jan).

Open roles:
1. Senior backend engineer — owner Jules — 4 candidates in onsite
2. Product designer — owner Priya — 2 screens this week
3. Founding AE — owner Maya — sourcing only

Comp bands live in the Comp & levels doc. Do not share this sheet outside leadership.`,
  },
  {
    id: "d4",
    source: "notion",
    type: "page",
    title: "Comp & levels",
    path: "People / Handbook",
    url: "https://notion.so/northwind/comp-levels",
    owner: "Sam Okonkwo",
    updated: "2026-09-02",
    tags: ["comp", "levels", "salary", "handbook", "people"],
    snippet:
      "IC1–IC5 and M1–M2. Cash + equity. Review cycle is April and October. Raises require written calibration notes.",
    body: `Levels: IC1 intern-adjacent, IC2 mid, IC3 senior, IC4 staff, IC5 principal. Managers M1, M2.

Cash bands are in the attached sheet (leadership only). Equity is 4-year vest, 1-year cliff.

Review: April and October. Calibration is a 90-minute session. Managers write notes in Notion under People / Reviews.`,
  },
  {
    id: "d5",
    source: "slack",
    type: "thread",
    title: "#eng — where is the staging URL?",
    path: "#eng",
    url: "https://northwind-labs.slack.com/archives/C01ENG/p1729",
    owner: "Jules Park",
    updated: "2026-10-22",
    tags: ["staging", "url", "deploy", "eng", "infra"],
    snippet:
      "Jules: staging is https://ori-staging.northwindlabs.dev — auth is Google SSO. Prod is ori.northwindlabs.com. Do not use the old Heroku URL.",
    body: `Thread in #eng, Oct 22.

Asha: where's staging for Ori?
Jules: https://ori-staging.northwindlabs.dev — Google SSO. Prod: ori.northwindlabs.com. Old Heroku URL is dead.
Asha: thanks. Preview deploys still on Vercel?
Jules: yes, preview.* only. Don't share staging outside the team.`,
  },
  {
    id: "d6",
    source: "drive",
    type: "gdoc",
    title: "Incident runbook — API 5xx",
    path: "Eng / Runbooks",
    url: "https://docs.google.com/document/d/runbook-5xx",
    owner: "Jules Park",
    updated: "2026-10-08",
    tags: ["incident", "runbook", "oncall", "api", "5xx", "eng"],
    snippet:
      "If /ask returns 5xx: check Redis, then Postgres, then Drive/Notion tokens. Page Jules if error rate > 2% for 5 minutes.",
    body: `On-call: Jules (primary), Asha (backup). PagerDuty: Northwind-Ori.

Symptoms: /api/ask 5xx, Slack /ori timeouts.

Steps:
1. Check status page (status.northwindlabs.com)
2. Redis: search cache. If down, app still works, just slower.
3. Postgres: corpus index. If down, serve last cached answers only.
4. Connector tokens: Drive, Notion, Slack. Refresh in admin.
5. If error rate > 2% for 5 min, page Jules.

Postmortem template is in Notion / Eng / Incidents.`,
  },
  {
    id: "d7",
    source: "notion",
    type: "database",
    title: "Incident log",
    path: "Eng / Incidents",
    url: "https://notion.so/northwind/incidents",
    owner: "Jules Park",
    updated: "2026-10-18",
    tags: ["incident", "postmortem", "eng", "log"],
    snippet:
      "Last incident: Oct 18 Slack token expiry. 14 minutes of failed /ori commands. Fix: rotate tokens 7 days before expiry.",
    body: `Incident database.

2026-10-18 SEV2 Slack token expiry. /ori failed 14 min. Owner Jules. Action: rotate tokens 7 days before expiry, calendar reminder.

2026-09-04 SEV3 Drive rate limit during full reindex. Action: incremental sync only after 9am.

Template: date, sev, summary, timeline, customer impact, actions.`,
  },
  {
    id: "d8",
    source: "notion",
    type: "page",
    title: "Brand voice & naming",
    path: "Brand / Voice",
    url: "https://notion.so/northwind/brand-voice",
    owner: "Priya Nair",
    updated: "2026-10-11",
    tags: ["brand", "voice", "naming", "design", "copy"],
    snippet:
      "Product name is Ori. Not 'internal search', not 'GPT for docs'. Voice: calm, specific, slightly dry. Never say 'unlock' or 'supercharge'.",
    body: `Name: Ori (from orienteering — find the point).

Voice: calm, specific, slightly dry. We help small teams find the doc, not "unlock knowledge".

Don't: supercharge, unlock, AI-powered, seamless, 10x.
Do: where's the doc, who owns it, last updated, source.

Logo and color tokens live in Figma: Northwind / Brand. Primary ink #1C1917, paper #F6F1E8, accent #C45C26.`,
  },
  {
    id: "d9",
    source: "drive",
    type: "figma",
    title: "Ori web — Ask flow (Figma)",
    path: "Design / Ori / Web",
    url: "https://www.figma.com/file/ori-ask-flow",
    owner: "Priya Nair",
    updated: "2026-10-19",
    tags: ["figma", "design", "ask", "ui", "web"],
    snippet:
      "Ask field, cited sources, connector chips. Empty state is a list of recent team questions, not a blank hero.",
    body: `Figma file for Ori web.

Frames: Landing, Ask, Answer with citations, Sources, Team.
Empty ask state shows recent questions from the team so new hires learn what to ask.

Citation cards: source icon, title, owner, updated, snippet. Click opens original.

Mobile is not in Q4.`,
  },
  {
    id: "d10",
    source: "slack",
    type: "canvas",
    title: "#product — pricing decision thread",
    path: "#product",
    url: "https://northwind-labs.slack.com/archives/C01PROD/p1731",
    owner: "Maya Chen",
    updated: "2026-10-16",
    tags: ["pricing", "billing", "plan", "product"],
    snippet:
      "Maya: we ship one plan, $12/user/month, min 5 seats. No free tier. Annual 20% off. Billing owner is Maya until we hire AE.",
    body: `Thread in #product, Oct 16.

Maya: one plan. $12 per user per month. Minimum 5 seats because we only serve small teams, not individuals.
Jules: Stripe now or later?
Maya: Stripe Checkout in Q4. Invoices for the first 10 design partners.
Priya: put this in the pricing page copy, not a feature matrix.

Canonical pricing doc is the Notion page "Pricing & packaging".`,
  },
  {
    id: "d11",
    source: "notion",
    type: "page",
    title: "Pricing & packaging",
    path: "Product / GTM",
    url: "https://notion.so/northwind/pricing",
    owner: "Maya Chen",
    updated: "2026-10-16",
    tags: ["pricing", "packaging", "gtm", "billing", "stripe"],
    snippet:
      "Ori Team: $12/user/mo, min 5, max 30 seats. Drive + Notion + Slack. Annual 20% off. No free tier, 14-day trial.",
    body: `Ori Team plan.

$12 / user / month. Minimum 5 seats, hard cap 30 (we are not building for 200-person companies).

Includes: Drive, Notion, Slack connectors, Slack /ori, cited answers, admin audit of queries.

Trial: 14 days, no credit card. After trial, Stripe Checkout.

Not included: SSO beyond Google, SCIM, on-prem, Confluence, email.

Owner: Maya. Stripe keys in 1Password vault "Ori prod".`,
  },
  {
    id: "d12",
    source: "drive",
    type: "gdoc",
    title: "Customer interview notes — Acme Design (8 people)",
    path: "Research / Interviews / 2026-10",
    url: "https://docs.google.com/document/d/interview-acme",
    owner: "Maya Chen",
    updated: "2026-10-09",
    tags: ["research", "interview", "customer", "acme"],
    snippet:
      "Acme's designer spends ~40 min/week hunting the latest brand PDF. Slack is the index. They would pay if Ori cites the file, not a summary.",
    body: `Interview: Lena, design lead at Acme Design, 8 people. Oct 9.

Pain: brand PDFs live in Drive, decisions in Slack, process in Notion. New contractors ask "where's the latest brand kit?" every week.

Quote: "Don't summarize the brand kit. Tell me which file is current and who last touched it."

Willingness to pay: $10–15/user if it actually finds the file. They already pay Notion and Slack.

Follow-up: send design partner agreement.`,
  },
  {
    id: "d13",
    source: "notion",
    type: "page",
    title: "Design partner list",
    path: "GTM / Partners",
    url: "https://notion.so/northwind/design-partners",
    owner: "Maya Chen",
    updated: "2026-10-23",
    tags: ["design partner", "gtm", "customers", "pipeline"],
    snippet:
      "8 design partners. 3 live (Acme Design, Harbor Studio, Pixel & Co). Target 10 by Nov 15. All under 20 people.",
    body: `Design partners — small product/design studios only.

Live:
- Acme Design (8) — Lena — live Oct 12
- Harbor Studio (11) — Omar — live Oct 18
- Pixel & Co (6) — Rhea — live Oct 21

Verbal:
- Northstar Apps (15)
- Foldline (9)

Rule: no company over 30 people. If they ask for Confluence, pass.`,
  },
  {
    id: "d14",
    source: "drive",
    type: "gslides",
    title: "Board update — October 2026",
    path: "Company / Board",
    url: "https://docs.google.com/presentation/d/board-oct-2026",
    owner: "Maya Chen",
    updated: "2026-10-20",
    tags: ["board", "update", "metrics", "company"],
    snippet:
      "14 people, 3 live design partners, ask-to-doc p50 = 9s in internal dogfood. Raise timing: not this quarter.",
    body: `October board update.

Team: 14. Hiring 4 more (backend, design, AE).
Product: Ori dogfood inside Northwind. p50 time-to-doc 9 seconds on seeded corpus.
GTM: 3 design partners live, 2 verbal.
Burn: 18 months runway.
Ask: none this quarter. Next update January.`,
  },
  {
    id: "d15",
    source: "slack",
    type: "thread",
    title: "#ship — Friday release notes Oct 24",
    path: "#ship",
    url: "https://northwind-labs.slack.com/archives/C01SHIP/p1734",
    owner: "Asha Rahman",
    updated: "2026-10-24",
    tags: ["release", "ship", "changelog", "friday"],
    snippet:
      "Shipped: Slack /ori citations, Drive PDF text extract, recency boost. Known: Notion databases still flatten poorly.",
    body: `Asha in #ship, Oct 24:

Shipped this week:
- Slack /ori now shows citation cards
- Drive PDF text extraction
- Recency boost for docs updated < 14 days

Known:
- Notion databases flatten to one blob
- Private Slack channels are ignored on purpose

Tag Maya if a design partner hits the Notion issue.`,
  },
  {
    id: "d16",
    source: "notion",
    type: "page",
    title: "Engineering handbook",
    path: "Eng / Handbook",
    url: "https://notion.so/northwind/eng-handbook",
    owner: "Jules Park",
    updated: "2026-10-05",
    tags: ["handbook", "eng", "git", "stack", "process"],
    snippet:
      "Stack: Node, Postgres, Redis. GitHub org northwind-labs. Main is protected. Preview deploys on every PR. On-call is weekly.",
    body: `Eng handbook.

Stack: Node (API), Postgres (index), Redis (cache), Vite/React (web).
Repo: github.com/northwind-labs/ori
Branch: main protected, squash merge, preview URL on every PR.

On-call: weekly, Jules <-> Asha. Runbooks in Drive / Eng / Runbooks.

We don't do scrum. Weekly ship note in #ship on Friday.`,
  },
  {
    id: "d17",
    source: "drive",
    type: "gdoc",
    title: "VPN & access — how to get into staging",
    path: "Eng / Access",
    url: "https://docs.google.com/document/d/vpn-access",
    owner: "Asha Rahman",
    updated: "2026-09-28",
    tags: ["vpn", "access", "staging", "security", "eng"],
    snippet:
      "No VPN. Staging is Google SSO. Prod admin is 1Password + Google. Request access in #it, not DM.",
    body: `We do not run a VPN.

Staging: Google SSO, northwindlabs.com accounts only.
Prod admin: 1Password vault "Ori prod" + Google.
AWS: Jules and Asha only.

Request access in #it. Sam provisions Google. Jules provisions GitHub.`,
  },
  {
    id: "d18",
    source: "notion",
    type: "page",
    title: "PTO & holidays",
    path: "People / Handbook",
    url: "https://notion.so/northwind/pto",
    owner: "Sam Okonkwo",
    updated: "2026-08-12",
    tags: ["pto", "holiday", "time off", "people", "handbook"],
    snippet:
      "Unlimited PTO with a 15-day minimum expected. Company holidays: US federal + one floating. Put PTO on the team calendar.",
    body: `Unlimited PTO, expect at least 15 days. US federal holidays plus one floating day.

Put time off on the shared Google Calendar "Northwind team". Slack status too.

Parental leave: 12 weeks. Talk to Sam 8 weeks before.`,
  },
  {
    id: "d19",
    source: "drive",
    type: "gsheet",
    title: "Vendor & SaaS spend",
    path: "Finance / Vendors",
    url: "https://docs.google.com/spreadsheets/d/vendors",
    owner: "Maya Chen",
    updated: "2026-10-15",
    tags: ["vendors", "saas", "spend", "finance", "tools"],
    snippet:
      "Notion, Slack, Google Workspace, GitHub, Figma, Vercel, Stripe, 1Password, PagerDuty. Cancel unused seats quarterly.",
    body: `SaaS list.

Google Workspace — annual
Slack Pro — monthly
Notion Plus — monthly
GitHub Team
Figma Org
Vercel Pro
Stripe
1Password Business
PagerDuty

Owner of this sheet: Maya. New tools need a note in #it before buying.`,
  },
  {
    id: "d20",
    source: "slack",
    type: "thread",
    title: "#it — Figma seats for contractors",
    path: "#it",
    url: "https://northwind-labs.slack.com/archives/C01IT/p1722",
    owner: "Priya Nair",
    updated: "2026-10-07",
    tags: ["figma", "seats", "contractors", "it", "access"],
    snippet:
      "Priya: contractors get view-only Figma. Edit seats only for full-time. Sam will provision. Don't forward the org invite link.",
    body: `Priya in #it:

Contractors: Figma view-only.
Full-time: edit.
Never forward the org invite. Sam provisions.

Maya: same rule for Notion — guests on a single page, not workspace members.`,
  },
  {
    id: "d21",
    source: "notion",
    type: "page",
    title: "Security policy (short)",
    path: "Company / Security",
    url: "https://notion.so/northwind/security",
    owner: "Jules Park",
    updated: "2026-09-30",
    tags: ["security", "policy", "passwords", "2fa", "company"],
    snippet:
      "1Password required. 2FA on Google, GitHub, Slack, Notion. No production data on laptops. Customer docs stay in their tenant.",
    body: `Security, short version.

- 1Password for all work passwords
- 2FA on Google, GitHub, Slack, Notion, AWS
- No production customer docs on disk
- Ori indexes customer tenants separately — never mix corpora
- Report lost laptop to Sam immediately

Longer policy is the Drive doc "Information security policy".`,
  },
  {
    id: "d22",
    source: "drive",
    type: "gdoc",
    title: "Information security policy",
    path: "Company / Legal",
    url: "https://docs.google.com/document/d/info-sec-policy",
    owner: "Jules Park",
    updated: "2026-09-30",
    tags: ["security", "legal", "policy", "compliance"],
    snippet:
      "Formal info-sec policy. Data classes: public, internal, customer. Customer data never leaves their Ori workspace.",
    body: `Information security policy, Northwind Labs.

Data classes: public, internal, customer-confidential.
Customer corpora are isolated per workspace.
Backups encrypted. Logs retained 30 days.
Vendors: list in Vendor & SaaS spend sheet.

Questions to Jules.`,
  },
  {
    id: "d23",
    source: "notion",
    type: "page",
    title: "OKRs — Q4 2026",
    path: "Company / OKRs",
    url: "https://notion.so/northwind/okr-q4-2026",
    owner: "Maya Chen",
    updated: "2026-10-01",
    tags: ["okr", "q4", "goals", "company"],
    snippet:
      "O1: 10 design partners. O2: p50 time-to-doc < 15s. O3: /ori used weekly by 70% of dogfood team.",
    body: `Q4 OKRs.

O1 Ship Ori to 10 design partners under 30 people.
KR: 10 signed, 7 weekly active.

O2 Make "where's the doc" actually fast.
KR: p50 < 15s, p90 < 40s, citation click-through > 40%.

O3 Habit inside Northwind.
KR: 70% of team uses /ori or the web ask weekly.

Not an OKR: fundraising, new connectors.`,
  },
  {
    id: "d24",
    source: "drive",
    type: "gdoc",
    title: "Brand kit — current (Oct 2026)",
    path: "Brand / Kits",
    url: "https://docs.google.com/document/d/brand-kit-oct",
    owner: "Priya Nair",
    updated: "2026-10-11",
    tags: ["brand", "kit", "logo", "color", "design"],
    snippet:
      "Current brand kit. Ink #1C1917, paper #F6F1E8, clay #C45C26. Logo SVG in Drive / Brand / Assets. Old teal kit is retired.",
    body: `This is the current brand kit. Ignore anything named "v1 teal".

Ink #1C1917
Paper #F6F1E8
Clay #C45C26
Moss #3F5E46

Type: Fraunces for display, Source Serif + system sans for UI.

Assets: Drive / Brand / Assets / 2026-10.
Figma: Northwind / Brand.

If a contractor asks for the kit, send this doc, not the old PDF in Slack.`,
  },
  {
    id: "d25",
    source: "slack",
    type: "thread",
    title: "#design — old teal kit is retired",
    path: "#design",
    url: "https://northwind-labs.slack.com/archives/C01DES/p1718",
    owner: "Priya Nair",
    updated: "2026-10-11",
    tags: ["brand", "kit", "teal", "retired", "design"],
    snippet:
      "Priya: stop using the teal PDF in Slack. Current kit is the Oct Drive doc + Figma Brand file. Teal is not Ori.",
    body: `Priya in #design, Oct 11:

The teal PDF from 2025 is retired. Current kit:
- Drive doc "Brand kit — current (Oct 2026)"
- Figma Northwind / Brand

If you see teal on a slide, ping me.`,
  },
  {
    id: "d26",
    source: "notion",
    type: "page",
    title: "Who owns what",
    path: "Company / Directory",
    url: "https://notion.so/northwind/who-owns-what",
    owner: "Sam Okonkwo",
    updated: "2026-10-22",
    tags: ["owners", "directory", "raci", "people"],
    snippet:
      "Maya: product, GTM, pricing. Jules: API, infra, security. Priya: brand, web UI. Sam: people, access. Asha: search quality, on-call backup.",
    body: `Owners.

Maya Chen — product, GTM, pricing, board
Jules Park — API, infra, security, GitHub
Priya Nair — brand, Ori web UI, Figma
Sam Okonkwo — people, hiring, Google access, PTO
Asha Rahman — search ranking, Slack bot, on-call backup

If a doc has no owner, it is not canonical.`,
  },
  {
    id: "d27",
    source: "drive",
    type: "gdoc",
    title: "Offer letter template",
    path: "People / Templates",
    url: "https://docs.google.com/document/d/offer-template",
    owner: "Sam Okonkwo",
    updated: "2026-09-18",
    tags: ["offer", "template", "hiring", "legal", "people"],
    snippet:
      "Offer letter template. Comp from the bands sheet. Equity from Carta. Counsel reviewed Sep 2026. Do not edit the legal block.",
    body: `Offer letter template. Sam fills role, cash, equity, start date.

Legal block is locked. Counsel reviewed September 2026.
Equity grant via Carta. Start date always a Monday.

Send from Sam's Google account, not Maya's.`,
  },
  {
    id: "d28",
    source: "slack",
    type: "thread",
    title: "#eng — Notion API token rotation",
    path: "#eng",
    url: "https://northwind-labs.slack.com/archives/C01ENG/p1730",
    owner: "Asha Rahman",
    updated: "2026-10-18",
    tags: ["notion", "token", "rotation", "api", "eng"],
    snippet:
      "Asha: Notion token rotated after the Oct 18 incident. New token in 1Password Ori prod. Expires 2027-01-18. Calendar set.",
    body: `Asha in #eng after the incident:

Notion internal integration token rotated.
Stored in 1Password vault Ori prod, item "Notion connector".
Expiry 2027-01-18. Calendar reminder 7 days prior.
Drive and Slack tokens checked the same day — Slack was the one that actually expired.`,
  },
  {
    id: "d29",
    source: "notion",
    type: "page",
    title: "Search ranking notes",
    path: "Eng / Search",
    url: "https://notion.so/northwind/ranking",
    owner: "Asha Rahman",
    updated: "2026-10-24",
    tags: ["search", "ranking", "relevance", "eng"],
    snippet:
      "Score = lexical overlap + recency + source prior (Notion page > Slack thread for specs). Owner match is a small boost. Never hide Slack.",
    body: `Ranking for Ori ask.

1. Lexical overlap on title, tags, body
2. Recency: docs < 14 days get a boost (Friday ship notes, hiring tracker)
3. Source prior: Notion/Drive pages outrank Slack for "the doc". Slack still appears as context.
4. Owner match if query names a person
5. Always return citations. If confidence is low, say so and still list candidates.

We do not train a custom LLM. Answers are extractive with a short synthesis.`,
  },
  {
    id: "d30",
    source: "drive",
    type: "gdoc",
    title: "Design partner agreement",
    path: "Legal / Templates",
    url: "https://docs.google.com/document/d/dpa",
    owner: "Maya Chen",
    updated: "2026-10-06",
    tags: ["legal", "design partner", "agreement", "dpa"],
    snippet:
      "Design partner agreement. 90 days, no fee, we can quote anonymized. Data stays in their workspace. Counsel: Northline LLP.",
    body: `Design partner agreement, 90 days, no fee.

We may use anonymized quotes. We may not name the company without email OK.
Customer data stays in their Ori workspace.
Counsel: Northline LLP. Last review Oct 6 2026.

Maya sends this. Not Sam.`,
  },
  {
    id: "d31",
    source: "slack",
    type: "thread",
    title: "#random — office snack budget",
    path: "#random",
    url: "https://northwind-labs.slack.com/archives/C01RND/p1701",
    owner: "Sam Okonkwo",
    updated: "2026-10-03",
    tags: ["snacks", "office", "budget", "random"],
    snippet:
      "Sam: snack budget is $200/month, Venmo Sam. Not a product doc. Yes we still have an office on Tuesdays.",
    body: `Sam: $200/mo snacks. Venmo Sam. Office Tuesdays only, 4th floor, 88 Market.

This is not in the handbook on purpose.`,
  },
  {
    id: "d32",
    source: "notion",
    type: "page",
    title: "Office & Tuesday in-person",
    path: "People / Handbook",
    url: "https://notion.so/northwind/office",
    owner: "Sam Okonkwo",
    updated: "2026-10-03",
    tags: ["office", "tuesday", "hybrid", "people"],
    snippet:
      "Optional Tuesdays at 88 Market St, 4th floor. Door code in 1Password. No assigned desks. Remote-first otherwise.",
    body: `Remote-first. Optional Tuesdays, 88 Market Street, 4th floor.

Door code: 1Password item "Office door".
Wifi: Northwind-Staff, password in 1Password.
No assigned desks. Kitchen snacks: see Sam.

Do not put the door code in Slack.`,
  },
  {
    id: "d33",
    source: "drive",
    type: "gdoc",
    title: "API authentication — Ori public API (draft)",
    path: "Eng / Specs",
    url: "https://docs.google.com/document/d/api-auth",
    owner: "Jules Park",
    updated: "2026-10-17",
    tags: ["api", "auth", "tokens", "spec", "eng"],
    snippet:
      "Draft: workspace API keys, scoped to ask + list sources. No OAuth app until 2027. Keys in admin, rotate in 90 days.",
    body: `Public API is draft, not shipped.

Workspace API key, header x-ori-key.
Scopes: ask, sources.read. No write.
Rotate every 90 days.
Not in Q4. Design partners should use the web UI and /ori.`,
  },
  {
    id: "d34",
    source: "notion",
    type: "page",
    title: "Slack bot spec — /ori",
    path: "Product / Specs / Slack",
    url: "https://notion.so/northwind/slash-ori",
    owner: "Asha Rahman",
    updated: "2026-10-12",
    tags: ["slack", "bot", "slash", "spec", "ori"],
    snippet:
      "/ori <question> replies in-thread with answer + 3 citations. Ephemeral if the channel is #random. Never posts to DMs unprompted.",
    body: `/ori question

Behavior:
- Public channels: in-thread reply, visible
- #random: ephemeral
- Private channels: not indexed, bot says so
- Unprompted DMs: never

Citations: title, source, owner, link.

Install: Slack app "Ori" in the Northwind workspace. Asha owns the app credentials.`,
  },
  {
    id: "d35",
    source: "drive",
    type: "gsheet",
    title: "Dogfood query log (internal)",
    path: "Product / Dogfood",
    url: "https://docs.google.com/spreadsheets/d/dogfood-queries",
    owner: "Maya Chen",
    updated: "2026-10-25",
    tags: ["dogfood", "queries", "metrics", "product"],
    snippet:
      "Top internal queries: onboarding doc, staging URL, brand kit, pricing, who owns billing, PTO, incident runbook.",
    body: `Internal dogfood queries this month.

where's the onboarding doc
staging url
current brand kit
pricing
who owns billing
PTO policy
incident runbook
hiring tracker
Figma for contractors
comp bands

Failures: "wifi password" (correctly refused — it's in 1Password, not indexed).`,
  },
  {
    id: "d36",
    source: "notion",
    type: "page",
    title: "How we run 1:1s",
    path: "People / Handbook",
    url: "https://notion.so/northwind/one-on-ones",
    owner: "Sam Okonkwo",
    updated: "2026-09-22",
    tags: ["1:1", "one-on-one", "people", "handbook", "manager"],
    snippet:
      "Weekly 30 minutes. Employee owns the agenda in a private Notion page. Managers do not cancel twice in a row.",
    body: `1:1s are weekly, 30 minutes, employee-owned agenda.

Template lives in People / Templates / 1:1. Keep it private.
Managers: if you must skip, reschedule the same week. Two cancels in a row and Sam will ping you.

This is not a status meeting. Status belongs in #ship.`,
  },
  {
    id: "d37",
    source: "drive",
    type: "gdoc",
    title: "Customer support macros",
    path: "GTM / Support",
    url: "https://docs.google.com/document/d/support-macros",
    owner: "Maya Chen",
    updated: "2026-10-13",
    tags: ["support", "macros", "email", "gtm"],
    snippet:
      "Macros for design-partner email. If they cannot find a doc, tell them to type /ori in Slack, not to email Maya.",
    body: `Support is still Maya plus whoever is on Slack.

Macro — cannot find a doc:
"Try /ori <what you need> in Slack. If Ori cites the wrong file, reply with the title you expected."

Macro — connector broken:
"We'll re-auth Drive/Notion/Slack from Ori → Sources. Takes about two minutes. Ping #it if the button fails."

No Zendesk. Inbox is partners@northwindlabs.com.`,
  },
  {
    id: "d38",
    source: "slack",
    type: "thread",
    title: "#product — do we index private Slack?",
    path: "#product",
    url: "https://northwind-labs.slack.com/archives/C01PROD/p1736",
    owner: "Maya Chen",
    updated: "2026-10-19",
    tags: ["privacy", "slack", "private", "product"],
    snippet:
      "Maya: private channels and DMs stay out. If a decision only lives in a DM, it is not a decision — write it in Notion.",
    body: `Maya in #product, Oct 19:

Private Slack is out of scope on purpose. Ori is the index for shared work, not surveillance.

Jules: we could add an opt-in private channel flag.
Maya: no. If it matters, it gets a Notion page or a Drive doc.

Canonical: Slack bot spec and the Q4 product spec.`,
  },
  {
    id: "d39",
    source: "notion",
    type: "page",
    title: "Expense policy",
    path: "Finance / Policy",
    url: "https://notion.so/northwind/expenses",
    owner: "Maya Chen",
    updated: "2026-08-28",
    tags: ["expense", "reimburse", "finance", "policy"],
    snippet:
      "Submit in Expensify within 30 days. Under $75, no pre-approval. Laptops and software still go through #it.",
    body: `Expenses: Expensify, within 30 days of the receipt.

Under $75: just submit.
$75–$500: Slack your manager in the thread, then submit.
Software and laptops: #it first, even if cheap — we already have seats.

Travel: economy. Maya approves anything over $500.`,
  },
  {
    id: "d40",
    source: "drive",
    type: "gsheet",
    title: "Seat count & billing emails",
    path: "Finance / Ori",
    url: "https://docs.google.com/spreadsheets/d/seats",
    owner: "Maya Chen",
    updated: "2026-10-26",
    tags: ["seats", "billing", "stripe", "finance"],
    snippet:
      "Northwind dogfood: 14 seats. Design partners billed from Nov 1. Stripe customer IDs in column D. Maya is the billing email.",
    body: `Seat sheet.

Northwind Labs — 14 seats, not billed (dogfood).
Acme Design — 8, Stripe cus_acme, starts Nov 1.
Harbor Studio — 11, cus_harbor, Nov 1.
Pixel & Co — 6, cus_pixel, Nov 1.

Billing email: maya@northwindlabs.com until AE is hired.
Cap is 30. If a partner asks for 40, pass.`,
  },
];

export const people = [
  { name: "Maya Chen", role: "Product, GTM, pricing", slack: "@maya", email: "maya@northwindlabs.com" },
  { name: "Jules Park", role: "API, infra, security", slack: "@jules", email: "jules@northwindlabs.com" },
  { name: "Priya Nair", role: "Brand, Ori web UI", slack: "@priya", email: "priya@northwindlabs.com" },
  { name: "Sam Okonkwo", role: "People, hiring, access", slack: "@sam", email: "sam@northwindlabs.com" },
  { name: "Asha Rahman", role: "Search quality, Slack /ori", slack: "@asha", email: "asha@northwindlabs.com" },
];

export const pricing = {
  plan: "Ori Team",
  price: 12,
  period: "user / month",
  minSeats: 5,
  maxSeats: 30,
  trialDays: 14,
  annualDiscount: 0.2,
  includes: [
    "Google Drive, Notion, and Slack connectors",
    "Cited answers in the web app",
    "Slack slash command /ori",
    "Admin query log",
    "14-day trial, no credit card",
  ],
  excludes: ["Confluence, email, private DMs", "SSO beyond Google", "SCIM / on-prem", "Teams over 30 people"],
};

export const setupSteps = [
  { id: "drive", title: "Connect Google Drive", detail: "Shared drives only. Personal My Drive stays out." },
  { id: "notion", title: "Connect Notion", detail: "Workspace member with read on the team pages." },
  { id: "slack", title: "Install /ori", detail: "Public channels. Private channels and DMs are never indexed." },
  { id: "invite", title: "Invite 5–30 people", detail: "Hard cap 30. Under 5, a wiki is enough." },
];

export const recentQuestions = [
  "Where's the onboarding doc?",
  "What's the staging URL?",
  "Current brand kit — not the teal one",
  "Who owns pricing?",
  "Incident runbook for API 5xx",
  "PTO policy",
  "Design partner agreement",
  "Q4 OKRs",
];
