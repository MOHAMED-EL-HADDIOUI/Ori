# Ori Help Assistant Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a floating Ori Help widget that answers product how-to questions from a curated corpus, with optional USER_LLM rewrite.

**Architecture:** Static help articles scored with BM25 in `helpAsk.js`. Public `POST /api/help/ask` returns extractive or LLM answers. `HelpWidget` mounts once in App.

**Tech Stack:** Node, Express, React 18, Vite, node:test.

## Global Constraints

- Public help route; CSRF still applies; rateLimit(config.rateLimitAsk).
- Never read MCAI_LLM_* or OPENAI_API_KEY. Only USER_LLM_API_KEY, USER_LLM_BASE_URL, USER_LLM_MODEL.
- Do not call Prisma search(). Copy BM25 formulas into helpAsk.js.
- No queryLog, no persistence, no tickets, no team-doc RAG.
- Widget 44px, tokens only, z-index 25.

---

### Task 1: Help corpus + BM25 ask

**Files:**
- Create: `backend/lib/helpCorpus.js`
- Create: `backend/lib/helpAsk.js`
- Create: `backend/lib/helpLlm.js`
- Test: `backend/test/help.test.js`

- [ ] Write failing tests for ranking, none, extractive, llm stub, llm fallback
- [ ] Implement corpus, BM25 ask, optional chat rewrite
- [ ] Confirm tests pass

### Task 2: Public route

**Files:**
- Create: `backend/routes/help.js`
- Modify: `backend/server.js`
- Modify: `backend/test/api.test.js` (or help.test.js HTTP)
- Modify: `backend/lib/csrf.js` if login must skip CSRF — prefer requiring CSRF like other POSTs; tests send x-ori-session or csrf.

- [ ] Failing test: unauthenticated POST /api/help/ask returns 200 extractive
- [ ] Failing test: 429 after 61 hits
- [ ] Mount route, rate limit
- [ ] Source scan: no MCAI_LLM / OPENAI_API_KEY in help files

### Task 3: Widget helpers + UI

**Files:**
- Create: `frontend/src/HelpWidget.jsx`
- Create: `frontend/src/HelpWidget.test.js`
- Modify: `frontend/src/App.jsx`
- Modify: `frontend/src/styles.css`
- Modify: `frontend/src/icons.jsx`
- Modify: `frontend/package.json` test script

- [ ] Failing tests for chips, empty ignore, 429 copy
- [ ] Implement widget, mount in ThemeProvider, styles
- [ ] Frontend tests pass; preview widget on login
