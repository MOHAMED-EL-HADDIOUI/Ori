import { prisma } from "./prisma.js";
import { liveSource } from "./config.js";
import { encryptSecret } from "./crypto.js";
import { redactText } from "./redact.js";

const SOURCES = ["drive", "notion", "slack"];

export function adapter(source) {
  const live = liveSource(source);
  return {
    source,
    live,
    mode: live ? "live" : "demo",
    async authorize() {
      if (!live) {
        return { ok: true, mode: "demo", account: demoAccount(source), oauth: false };
      }
      return { ok: true, mode: "live", oauth: true, account: "" };
    },
    async sync(teamId, connector, job = null) {
      const activeJob = job || await prisma.syncJob.create({
        data: { teamId, connectorId: connector.id, operation: "sync", status: "running", progress: 10, startedAt: new Date(), checkpoint: connector.checkpoint || "" },
      });
      const run = await prisma.syncRun.create({
        data: { connectorId: connector.id, status: "running" },
      });
      let lastErr = "";
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const docs = await prisma.document.findMany({ where: { teamId, source, deleted: false } });
          await prisma.syncRun.update({
            where: { id: run.id },
            data: { status: "ok", added: 0, updated: docs.length, finishedAt: new Date() },
          });
          await prisma.connector.update({
            where: { id: connector.id },
            data: {
              items: docs.length,
              lastSyncAt: new Date(),
              lastError: "",
              status: "connected",
              mode: connector.mode || (live ? "live" : "demo"),
              checkpoint: new Date().toISOString(),
            },
          });
          await prisma.syncJob.update({
            where: { id: activeJob.id },
            data: { status: "completed", progress: 100, updated: docs.length, finishedAt: new Date(), checkpoint: new Date().toISOString() },
          });
          return { jobId: activeJob.id, added: 0, updated: docs.length, deleted: 0, mode: connector.mode || (live ? "live" : "demo"), attempts: attempt + 1 };
        } catch (err) {
          lastErr = err.message || "sync failed";
          if (attempt < 2) await new Promise((r) => setTimeout(r, 50 * 2 ** attempt));
        }
      }
      await prisma.syncRun.update({
        where: { id: run.id },
        data: { status: "error", error: lastErr, finishedAt: new Date() },
      });
      await prisma.connector.update({
        where: { id: connector.id },
        data: { lastError: lastErr },
      });
      await prisma.syncJob.update({
        where: { id: activeJob.id },
        data: { status: "failed", error: lastErr.slice(0, 500), retryCount: 3, finishedAt: new Date() },
      });
      const e = new Error(lastErr);
      e.status = 502;
      e.code = "sync_failed";
      throw e;
    },
  };
}

function demoAccount(source) {
  if (source === "drive") return "docs@northwindlabs.com";
  if (source === "notion") return "Northwind Labs workspace";
  return "northwind-labs";
}

export async function listConnectors(teamId) {
  const rows = await prisma.connector.findMany({
    where: { teamId },
    include: { syncs: { orderBy: { startedAt: "desc" }, take: 5 } },
  });
  const by = Object.fromEntries(rows.map((r) => [r.source, r]));
  return SOURCES.map((source) => {
    const c = by[source];
    const live = liveSource(source);
    return {
      id: source,
      name: source === "drive" ? "Google Drive" : source === "notion" ? "Notion" : "Slack",
      status: c?.status || "disconnected",
      mode: c?.mode || (live ? "live" : "demo"),
      account: c?.account || demoAccount(source),
      items: c?.items || 0,
      lastSync: c?.lastSyncAt ? c.lastSyncAt.toISOString() : null,
      lastError: c?.lastError || "",
      liveAvailable: live,
      checkpoint: c?.checkpoint || "",
      oauth: live,
      syncs: (c?.syncs || []).map((s) => ({
        id: s.id,
        status: s.status,
        added: s.added,
        updated: s.updated,
        deleted: s.deleted,
        error: s.error,
        startedAt: s.startedAt,
        finishedAt: s.finishedAt,
      })),
    };
  });
}

export async function connectSource(teamId, source, userId, { forceDemo = false } = {}) {
  if (!SOURCES.includes(source)) throw Object.assign(new Error("unknown source"), { status: 404, code: "unknown_source" });
  const a = adapter(source);
  const auth = await a.authorize();
  if (auth.oauth && !forceDemo) {
    const err = new Error("Start OAuth for this source.");
    err.status = 409;
    err.code = "oauth_required";
    throw err;
  }
  const row = await prisma.connector.upsert({
    where: { teamId_source: { teamId, source } },
    update: {
      status: "connected",
      mode: forceDemo ? "demo" : a.mode,
      account: auth.account || demoAccount(source),
      lastError: auth.error || "",
      secretEnc: encryptSecret(""),
    },
    create: {
      teamId,
      source,
      status: "connected",
      mode: forceDemo ? "demo" : a.mode,
      account: auth.account || demoAccount(source),
    },
  });
  await a.sync(teamId, row);
  return listConnectors(teamId);
}

export async function disconnectSource(teamId, source) {
  await prisma.connector.updateMany({
    where: { teamId, source },
    data: { status: "disconnected", lastError: "", secretEnc: "", checkpoint: "" },
  });
  return listConnectors(teamId);
}

export async function syncSource(teamId, source) {
  const row = await prisma.connector.findUnique({ where: { teamId_source: { teamId, source } } });
  if (!row || row.status !== "connected") {
    const err = new Error("Connect this source first.");
    err.status = 400;
    err.code = "not_connected";
    throw err;
  }
  const active = await prisma.syncJob.findFirst({ where: { connectorId: row.id, status: { in: ["queued", "running"] } } });
  if (active) {
    const err = new Error("A synchronization job is already running for this source.");
    err.status = 409;
    err.code = "sync_in_progress";
    throw err;
  }
  return adapter(source).sync(teamId, row);
}

export function normalizeDoc(teamId, raw) {
  const body = redactText(raw.body || "");
  const snippet = redactText(raw.snippet || "");
  return {
    id: raw.id,
    teamId,
    source: raw.source,
    externalId: raw.id,
    type: raw.type,
    title: raw.title,
    path: raw.path || "",
    url: raw.url || "",
    owner: raw.owner || "",
    snippet: snippet.text,
    body: body.text,
    tags: Array.isArray(raw.tags) ? raw.tags.join(",") : String(raw.tags || ""),
    createdOn: raw.updated || "",
    updatedOn: raw.updated || "",
    redacted: body.redacted || snippet.redacted,
    deleted: false,
    restricted: false,
  };
}
