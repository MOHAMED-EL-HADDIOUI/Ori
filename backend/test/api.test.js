import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import { ensureDb } from "./setup.js";

ensureDb();

const { prisma } = await import("../lib/prisma.js");
const { onError, requestId } = await import("../lib/respond.js");
const authRoutes = (await import("../routes/auth.js")).default;
const askRoutes = (await import("../routes/ask.js")).default;
const workspaceRoutes = (await import("../routes/workspace.js")).default;

function app() {
  const a = express();
  a.use(requestId);
  a.use(cors({ origin: true, credentials: true }));
  a.use(express.json());
  a.use(cookieParser());
  a.use("/api", authRoutes);
  a.use("/api", askRoutes);
  a.use("/api", workspaceRoutes);
  a.use(onError);
  return a;
}

function listen(server) {
  return new Promise((resolve) => {
    const s = server.listen(0, "127.0.0.1", () => resolve(s));
  });
}

async function json(base, path, opts = {}) {
  const res = await fetch(base + path, {
    ...opts,
    headers: { "content-type": "application/json", ...(opts.headers || {}) },
  });
  const body = await res.json();
  return { status: res.status, body, headers: res.headers };
}

test("login and ask isolation", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;

  const denied = await json(base, "/api/ask", { method: "POST", body: JSON.stringify({ query: "onboarding" }) });
  assert.equal(denied.status, 401);

  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  assert.equal(login.body.success, true);
  const token = login.body.data.token;

  const ask = await json(base, "/api/ask", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ query: "where is the onboarding doc" }),
  });
  assert.equal(ask.body.success, true);
  assert.equal(ask.body.data.results[0].id, "d2");

  const member = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "priya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const log = await json(base, "/api/log", { headers: { "x-ori-session": member.body.data.token } });
  assert.equal(log.status, 403);

  const invite = await json(base, "/api/team/invite", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ email: `new-${Date.now()}@northwindlabs.com`, role: "member" }),
  });
  assert.equal(invite.status, 201);
  assert.equal(invite.body.data.delivery, "local");

  const catalog = await json(base, "/api/catalog?page=1&pageSize=10", { headers: { "x-ori-session": token } });
  assert.equal(catalog.body.success, true);
  assert.ok(catalog.body.data.total >= 10);
  assert.equal(catalog.body.data.items.length, 10);

  const cfg = await json(base, "/api/admin/search-config", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ titleWeight: 16, recencyBoost: 3, slackPenalty: 2, maxResults: 6 }),
  });
  assert.equal(cfg.body.success, true);
  assert.equal(cfg.body.data.titleWeight, 16);

  const retain = await json(base, "/api/admin/retention", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ queryRetainD: 30 }),
  });
  assert.equal(retain.body.success, true);
  assert.equal(retain.body.data.queryRetainD, 30);

  const other = await prisma.team.create({ data: { slug: `iso-${Date.now()}`, name: "Other" } });
  const stolen = await json(base, `/api/docs/d2`, { headers: { "x-ori-session": token } });
  assert.equal(stolen.body.success, true);
  const miss = await prisma.document.findFirst({ where: { id: "d2", teamId: other.id } });
  assert.equal(miss, null);

  const zeroWeight = await json(base, "/api/admin/search-config", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ titleWeight: 0, recencyBoost: 0, slackPenalty: 0, maxResults: 6 }),
  });
  assert.equal(zeroWeight.body.success, true);
  assert.equal(zeroWeight.body.data.titleWeight, 0);
});

test("wrong password fails", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const port = server.address().port;
  const bad = await json(`http://127.0.0.1:${port}`, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "nope" }),
  });
  assert.equal(bad.status, 401);
});

test("member cannot toggle connectors or export", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const member = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "priya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = member.body.data.token;
  const toggle = await json(base, "/api/connectors/drive/toggle", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: "{}",
  });
  assert.equal(toggle.status, 403);
  const exp = await json(base, "/api/admin/export", { headers: { "x-ori-session": token } });
  assert.equal(exp.status, 403);
});

test("duplicate invite is rejected", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const email = `dup-${Date.now()}@northwindlabs.com`;
  const first = await json(base, "/api/team/invite", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ email, role: "member" }),
  });
  assert.equal(first.status, 201);
  const second = await json(base, "/api/team/invite", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ email, role: "member" }),
  });
  assert.equal(second.status, 409);
});

test("deleted documents are excluded from search and 404 on fetch", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const team = await prisma.team.findUnique({ where: { slug: "northwind-labs" } });
  const goneId = `gone-${Date.now()}`;
  await prisma.document.create({
    data: {
      id: goneId,
      teamId: team.id,
      source: "drive",
      externalId: goneId,
      type: "doc",
      title: "Ephemeral onboarding-gone unique token",
      body: "This unique token should vanish after delete.",
      snippet: "unique token",
      owner: "Maya Chen",
      updatedOn: "2026-10-21",
      createdOn: "2026-10-21",
      deleted: true,
    },
  });
  t.after(async () => {
    await prisma.document.deleteMany({ where: { id: goneId } });
  });
  const ask = await json(base, "/api/ask", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ query: "ephemeral onboarding-gone unique token" }),
  });
  assert.equal(ask.body.data.results.some((d) => d.id === goneId), false);
  const doc = await json(base, `/api/docs/${goneId}`, { headers: { "x-ori-session": token } });
  assert.equal(doc.status, 404);
});

test("sync records history and connector mode is demo", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const sync = await json(base, "/api/connectors/drive/sync", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: "{}",
  });
  assert.equal(sync.body.success, true);
  assert.equal(sync.body.data.mode, "demo");
  const list = await json(base, "/api/connectors", { headers: { "x-ori-session": token } });
  const drive = list.body.data.find((c) => c.id === "drive");
  assert.equal(drive.mode, "demo");
  assert.ok(Array.isArray(drive.syncs));
  assert.ok(drive.syncs.length >= 1);
});

test("last owner cannot be demoted or removed", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const maya = login.body.data.user;
  const demote = await json(base, "/api/team/role", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ userId: maya.id, role: "member" }),
  });
  assert.equal(demote.status, 400);
  const self = await json(base, "/api/team/remove", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ userId: maya.id }),
  });
  assert.equal(self.status, 400);
});

test("invite accept creates a session", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const email = `join-${Date.now()}@northwindlabs.com`;
  const invite = await json(base, "/api/team/invite", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ email, role: "member" }),
  });
  assert.equal(invite.status, 201);
  assert.equal(invite.body.data.path, `/invite/${invite.body.data.token}`);
  const preview = await json(base, `/api/invite/${invite.body.data.token}`);
  assert.equal(preview.body.data.email, email);
  const accept = await json(base, "/api/invite/accept", {
    method: "POST",
    body: JSON.stringify({ token: invite.body.data.token, name: "Nina Park", password: "ori-join-14" }),
  });
  assert.equal(accept.body.success, true);
  assert.equal(accept.body.data.user.email, email);
  const me = await json(base, "/api/me", { headers: { "x-ori-session": accept.body.data.token } });
  assert.equal(me.body.data.user.role, "member");
});

test("invite can be revoked", async (t) => {
  const server = await listen(app());
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = await json(base, "/api/login", {
    method: "POST",
    body: JSON.stringify({ email: "maya@northwindlabs.com", password: "ori-demo-14" }),
  });
  const token = login.body.data.token;
  const email = `rev-${Date.now()}@northwindlabs.com`;
  const invite = await json(base, "/api/team/invite", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ email, role: "member" }),
  });
  const revoked = await json(base, "/api/team/invite/revoke", {
    method: "POST",
    headers: { "x-ori-session": token },
    body: JSON.stringify({ id: invite.body.data.id }),
  });
  assert.equal(revoked.body.success, true);
  const preview = await json(base, `/api/invite/${invite.body.data.token}`);
  assert.equal(preview.status, 404);
});
