# Ori Help Assistant

Date: 2026-10-27

A floating in-product help assistant that answers how-to questions about Ori itself. It is not team-document search and not a replacement for Ask.

## Goal

Let anyone on login, invite, or the authenticated shell ask “how do I use Ori?” and get a cited answer from a curated product-help corpus.

Success:

- Sign-in, invite, connectors, Ask, Slack, pricing, roles, and redaction questions get a useful cited answer without an LLM key.
- The widget is usable on mobile (44px target, docked panel) and follows light/dark tokens.
- Demo mode never reads platform LLM environment variables.

## Non-goals

- Tickets or human handoff
- Persistent chat history
- Searching Drive / Notion / Slack team docs (that remains Ask)
- Streaming tokens
- Using `MCAI_LLM_*` or any Agent runtime key

## Architecture

Three units:

1. **Help corpus** (`backend/lib/helpCorpus.js`) — static articles with `id`, `title`, `tags`, `body`. Product help only.
2. **Help ask** (`backend/lib/helpAsk.js` + `backend/routes/help.js`) — retrieve, optionally rewrite, respond.
3. **Help widget** (`frontend/src/HelpWidget.jsx`) — floating button + panel, mounted once from `App`.

```text
User question
  -> POST /api/help/ask { query, previous? }
  -> BM25 over help corpus
  -> if USER_LLM_API_KEY and USER_LLM_BASE_URL set: chat rewrite from top articles
  -> else extractive excerpt from top article
  -> { answer, citations, mode }
```

The route is public so login and invite can use it. CSRF still applies (existing cookie + header; `ensureCsrf` already runs on app load). Rate limit uses `rateLimit(config.rateLimitAsk)` — 60/min per IP+path, same helper as `/api/ask`. Help questions are not written to `queryLog`.

## Corpus

Seeded in code, not Prisma. Topics:

| id | title |
| --- | --- |
| sign-in | Sign in and demo access |
| invite | Accepting an invite |
| connectors | Drive, Notion, Slack connectors |
| ask | Asking where the doc is |
| slack | Slack mock and /ori |
| pricing | Seats, trial, quotes |
| roles | Owner, admin, member |
| redaction | Secrets Ori will not return |
| theme | Light and dark theme |

Each article is 1–3 short paragraphs plus concrete steps. Retrieval never mixes this corpus with team documents.

## Retrieval and answering

`search()` in `backend/lib/search.js` is Prisma-bound to team documents, so help retrieval does not call it. `helpAsk.js` scores the static corpus with the same tokenize / term-frequency / BM25 formulas (copied, not imported from the unexported search helpers). Rank by score. Take top 3. Query is sliced to 280 characters, matching `/api/ask`.

- No hit above a low threshold → `mode: "none"`, short fallback: “I can help with sign-in, invites, connectors, Ask, Slack, pricing, and roles.” plus suggested chips.
- Hits, no LLM config → `mode: "extractive"`. Answer is the top article’s first ~400 characters (sentence-trimmed) plus title.
- Hits and `USER_LLM_*` set → POST `{base}/chat/completions` with the articles as context, 2.5s timeout, model `USER_LLM_MODEL` or `deepseek-chat`. On success `mode: "llm"`. On any failure, fall back to extractive. Never throw the LLM error to the client.

`previous` is an optional last user question used only as extra query text, not as a stored thread.

Response shape:

```json
{
  "success": true,
  "data": {
    "answer": "…",
    "citations": [{ "id": "sign-in", "title": "Sign in and demo access" }],
    "mode": "extractive"
  }
}
```

## LLM key policy

Code reads only:

- `USER_LLM_API_KEY`
- `USER_LLM_BASE_URL`
- `USER_LLM_MODEL`

`.env.example` keeps empty placeholders. The implementation must not scan the process environment for other key names and must not write Agent keys into the project.

## Frontend

`HelpWidget` is rendered once inside `ThemeProvider` in `App` so it appears on boot, login, invite, and the shell.

- Button: bottom-right, 44×44, `aria-label="Ori Help"`, `aria-expanded`, `aria-controls="ori-help-panel"`. Sits above toasts (`z-index` 25; toasts stay 30).
- Panel: ~360×min(70dvh), header “Ori Help”, close control, suggested chips, transcript, text field + send. On viewports ≤980px the panel docks full-width above the bottom edge.
- Session-only messages in React state. Closing the panel keeps the transcript for the tab; reload clears it.
- Suggested chips: Sign in, Invite, Connectors, Pricing. Clicking sends that question.
- Empty query is ignored. Busy state disables send. Errors render as a banner inside the panel.

Visual language: existing tokens (`--white`, `--ink`, `--teal`, `--radius`, `--shadow`). No new palette. Icon: existing `spark` (or a dedicated `help` stroke icon in `icons.jsx`).

## Error handling

| Case | Behavior |
| --- | --- |
| Empty query | Ignore |
| No match | `mode: "none"` fallback + chips |
| LLM timeout/error | Extractive answer |
| 429 | Panel copy: “Too many help questions. Try again in a minute.” |
| Network/5xx | Panel banner with the server message |
| CSRF miss | Existing bootstrap already issues a token on load |

## Testing

Backend (`backend/test/help.test.js`):

- Ranks “how do I sign in” to the sign-in article
- Unknown query returns `mode: "none"`
- Without `USER_LLM_*`, mode is `extractive`
- With a stubbed chat fetch, mode is `llm` and the stub is called with help context
- Failed chat fetch falls back to extractive
- Rate limit returns 429
- Handler source does not reference `MCAI_LLM` or `OPENAI_API_KEY`

Frontend (`frontend/src/HelpWidget.test.js`):

- Suggested chip maps to a query string
- Empty input is not sent
- 429 and no-match copy are selected by helpers

## Files

- `backend/lib/helpCorpus.js`
- `backend/lib/helpAsk.js`
- `backend/lib/helpLlm.js` (chat completions; null if unconfigured)
- `backend/routes/help.js`
- `backend/test/help.test.js`
- `frontend/src/HelpWidget.jsx`
- `frontend/src/HelpWidget.test.js`
- `frontend/src/App.jsx` (mount)
- `frontend/src/styles.css` (widget)
- `frontend/src/icons.jsx` (help icon if needed)
- `.env.example` (comment only if not already present)

## Out of scope recap

No tickets, no persistence, no team-doc RAG, no streaming, no Agent key reuse.
