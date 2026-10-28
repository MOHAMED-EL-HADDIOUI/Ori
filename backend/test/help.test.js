import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { helpAsk } from "../lib/helpAsk.js";
import { HELP_ARTICLES } from "../lib/helpCorpus.js";

test("corpus covers required help topics", () => {
  const ids = HELP_ARTICLES.map((a) => a.id);
  for (const id of ["sign-in", "invite", "connectors", "ask", "slack", "pricing", "roles", "redaction", "theme"]) {
    assert.ok(ids.includes(id), `missing ${id}`);
  }
});

test("how do I sign in ranks the sign-in article", async () => {
  const r = await helpAsk({ query: "how do I sign in" });
  assert.equal(r.mode, "extractive");
  assert.equal(r.citations[0].id, "sign-in");
  assert.match(r.answer, /sign in|demo|maya/i);
});

test("unknown query returns mode none", async () => {
  const r = await helpAsk({ query: "quantum flux capacitor schematic" });
  assert.equal(r.mode, "none");
  assert.equal(r.citations.length, 0);
  assert.match(r.answer, /sign-in, invites, connectors/i);
});

test("empty query returns mode none", async () => {
  const r = await helpAsk({ query: "   " });
  assert.equal(r.mode, "none");
});

test("without USER_LLM env, mode is extractive", async () => {
  const prevKey = process.env.USER_LLM_API_KEY;
  const prevUrl = process.env.USER_LLM_BASE_URL;
  delete process.env.USER_LLM_API_KEY;
  delete process.env.USER_LLM_BASE_URL;
  try {
    const r = await helpAsk({ query: "how do invites work" });
    assert.equal(r.mode, "extractive");
    assert.equal(r.citations[0].id, "invite");
  } finally {
    if (prevKey !== undefined) process.env.USER_LLM_API_KEY = prevKey;
    if (prevUrl !== undefined) process.env.USER_LLM_BASE_URL = prevUrl;
  }
});

test("stubbed chat fetch yields llm mode", async () => {
  const prevKey = process.env.USER_LLM_API_KEY;
  const prevUrl = process.env.USER_LLM_BASE_URL;
  process.env.USER_LLM_API_KEY = "test-user-key";
  process.env.USER_LLM_BASE_URL = "https://llm.example.com/v1";
  try {
    let called = false;
    const fetchImpl = async (url, opts) => {
      called = true;
      assert.match(String(url), /chat\/completions/);
      const body = JSON.parse(opts.body);
      assert.ok(body.messages.some((m) => /sign-in|invite|connector/i.test(m.content) || m.role === "system"));
      return {
        ok: true,
        json: async () => ({ choices: [{ message: { content: "Rewritten help answer." } }] }),
      };
    };
    const r = await helpAsk({ query: "how do I sign in", fetchImpl });
    assert.equal(called, true);
    assert.equal(r.mode, "llm");
    assert.equal(r.answer, "Rewritten help answer.");
    assert.equal(r.citations[0].id, "sign-in");
  } finally {
    if (prevKey !== undefined) process.env.USER_LLM_API_KEY = prevKey;
    else delete process.env.USER_LLM_API_KEY;
    if (prevUrl !== undefined) process.env.USER_LLM_BASE_URL = prevUrl;
    else delete process.env.USER_LLM_BASE_URL;
  }
});

test("failed chat fetch falls back to extractive", async () => {
  const prevKey = process.env.USER_LLM_API_KEY;
  const prevUrl = process.env.USER_LLM_BASE_URL;
  process.env.USER_LLM_API_KEY = "test-user-key";
  process.env.USER_LLM_BASE_URL = "https://llm.example.com/v1";
  try {
    const fetchImpl = async () => {
      throw new Error("timeout");
    };
    const r = await helpAsk({ query: "how do I sign in", fetchImpl });
    assert.equal(r.mode, "extractive");
    assert.equal(r.citations[0].id, "sign-in");
  } finally {
    if (prevKey !== undefined) process.env.USER_LLM_API_KEY = prevKey;
    else delete process.env.USER_LLM_API_KEY;
    if (prevUrl !== undefined) process.env.USER_LLM_BASE_URL = prevUrl;
    else delete process.env.USER_LLM_BASE_URL;
  }
});

test("help sources never mention MCAI_LLM or OPENAI_API_KEY", () => {
  const files = [
    "lib/helpAsk.js",
    "lib/helpLlm.js",
    "lib/helpCorpus.js",
    "routes/help.js",
  ];
  for (const f of files) {
    let src = "";
    try {
      src = readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
    } catch {
      continue;
    }
    assert.equal(/MCAI_LLM|OPENAI_API_KEY/.test(src), false, f);
  }
});
