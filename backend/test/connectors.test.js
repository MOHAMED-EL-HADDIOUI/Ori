import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ensureDb, env } from "./setup.js";

const dir = path.dirname(fileURLToPath(import.meta.url));
const backend = path.join(dir, "..");
ensureDb();

const { prisma } = await import("../lib/prisma.js");
const { listConnectors, syncSource, disconnectSource, connectSource, normalizeDoc } = await import("../lib/connectors.js");

const team = await prisma.team.findUnique({ where: { slug: "northwind-labs" } });

test("listConnectors returns three labeled demo sources", async () => {
  const list = await listConnectors(team.id);
  assert.equal(list.length, 3);
  assert.ok(list.every((c) => c.mode === "demo"));
});

test("disconnect then connect is persisted", async () => {
  await disconnectSource(team.id, "notion");
  let list = await listConnectors(team.id);
  assert.equal(list.find((c) => c.id === "notion").status, "disconnected");
  await connectSource(team.id, "notion");
  list = await listConnectors(team.id);
  assert.equal(list.find((c) => c.id === "notion").status, "connected");
});

test("sync of disconnected source fails", async () => {
  await disconnectSource(team.id, "slack");
  await assert.rejects(() => syncSource(team.id, "slack"), /Connect this source first/);
  await connectSource(team.id, "slack");
});

test("normalizeDoc redacts secrets and sets teamId", () => {
  const d = normalizeDoc(team.id, {
    id: "tmp-secret",
    source: "drive",
    type: "doc",
    title: "Office notes",
    body: "Wifi password: hunter2-extra",
    snippet: "Wifi password: hunter2-extra",
    tags: ["office"],
    owner: "Sam",
    url: "https://example.test/doc",
    path: "People",
    updated: "2026-10-01",
  });
  assert.equal(d.teamId, team.id);
  assert.equal(d.body.includes("hunter2"), false);
  assert.equal(d.redacted, true);
});

test("seed is idempotent on documents", async () => {
  const before = await prisma.document.count({ where: { teamId: team.id } });
  spawnSync("node", ["prisma/seed.js"], { cwd: backend, env: env() });
  const after = await prisma.document.count({ where: { teamId: team.id } });
  assert.equal(before, after);
});
