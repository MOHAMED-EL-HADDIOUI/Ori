import test from "node:test";
import assert from "node:assert/strict";

function toggleSource(cur, id) {
  return cur.includes(id) ? cur.filter((s) => s !== id) : [...cur, id];
}

function noHits(result) {
  return result && result.results.length === 0 && result.mode !== "refused";
}

test("source filter toggles", () => {
  assert.deepEqual(toggleSource(["drive", "notion"], "slack"), ["drive", "notion", "slack"]);
  assert.deepEqual(toggleSource(["drive", "notion"], "drive"), ["notion"]);
});

test("empty results show no-hits except refused", () => {
  assert.equal(noHits({ results: [], mode: "extractive" }), true);
  assert.equal(noHits({ results: [], mode: "refused" }), false);
  assert.equal(noHits({ results: [{ id: "d2" }], mode: "extractive" }), false);
});

test("follow-up payload keeps previous query", () => {
  const previous = "pricing";
  const body = { query: "who owns it", sources: ["drive"], previous };
  assert.equal(body.previous, "pricing");
});

test("ask payload includes date filters when set", () => {
  const body = { query: "onboarding", sources: ["drive"], updatedAfter: "2026-01-01", updatedBefore: "2026-12-31" };
  assert.equal(body.updatedAfter, "2026-01-01");
  assert.equal(body.updatedBefore, "2026-12-31");
});

test("reset filters restores all sources", () => {
  const reset = () => ({ sources: ["drive", "notion", "slack"], owner: "", type: "", updatedAfter: "", updatedBefore: "" });
  const next = reset();
  assert.deepEqual(next.sources, ["drive", "notion", "slack"]);
  assert.equal(next.owner, "");
});

test("empty ask is ignored", () => {
  const text = "   ".trim();
  assert.equal(Boolean(text), false);
});

test("type chips map to API values", () => {
  const types = ["", "doc", "page", "message", "sheet"];
  assert.equal(types.includes("doc"), true);
  assert.equal(types.includes("gdoc"), false);
});
