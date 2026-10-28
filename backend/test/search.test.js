import test from "node:test";
import assert from "node:assert/strict";
import { ensureDb } from "./setup.js";

ensureDb();

const { prisma } = await import("../lib/prisma.js");
const { search, getDocument } = await import("../lib/search.js");

const team = await prisma.team.findUnique({ where: { slug: "northwind-labs" } });

test("onboarding ranks the Google Doc first", async () => {
  const r = await search({ teamId: team.id, query: "where is the onboarding doc" });
  assert.ok(r.results.length);
  assert.equal(r.results[0].id, "d2");
  assert.equal(r.answer.confidence, "high");
  assert.equal(r.results.some((d) => d.title.includes("PTO")), false);
});

test("insufficient evidence is honest", async () => {
  const r = await search({ teamId: team.id, query: "quantum flux capacitor schematic" });
  assert.match(r.answer.text, /couldn't find a reliable source/i);
  assert.equal(r.answer.confidence, "low");
});

test("wifi is refused", async () => {
  const r = await search({ teamId: team.id, query: "wifi password" });
  assert.equal(r.mode, "refused");
  assert.equal(r.results.length, 0);
});

test("empty query does not crash", async () => {
  const r = await search({ teamId: team.id, query: "   " });
  assert.equal(r.results.length, 0);
});

test("document fetch is tenant scoped", async () => {
  const doc = await getDocument(team.id, "d2");
  assert.equal(doc.title.includes("onboarding"), true);
  const miss = await getDocument("other-team", "d2");
  assert.equal(miss, null);
});

test("citations include source metadata", async () => {
  const r = await search({ teamId: team.id, query: "staging url" });
  assert.ok(r.results[0].url);
  assert.ok(r.results[0].owner);
  assert.ok(r.results[0].excerpt);
});

test("follow-up context uses previous query", async () => {
  const r = await search({ teamId: team.id, query: "who owns it", previous: "pricing" });
  assert.ok(r.results.length);
});

test("source filter excludes slack", async () => {
  const r = await search({ teamId: team.id, query: "brand kit", sources: ["drive", "notion"] });
  assert.equal(r.results.some((d) => d.source === "slack"), false);
});

test("date filter excludes older docs", async () => {
  const r = await search({ teamId: team.id, query: "onboarding", updatedAfter: "2099-01-01" });
  assert.equal(r.results.length, 0);
});

test("extremely long query is truncated", async () => {
  const r = await search({ teamId: team.id, query: "onboarding " + "x".repeat(500) });
  assert.ok(r.query.length <= 280);
});

test("type filter maps docs to gdoc", async () => {
  const r = await search({ teamId: team.id, query: "onboarding", type: "doc" });
  assert.ok(r.results.every((d) => ["gdoc", "doc", "gslides", "figma"].includes(d.type)));
});
