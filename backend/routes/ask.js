import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../lib/auth.js";
import { asyncRoute, fail, ok, rateLimit } from "../lib/respond.js";
import { getDocument, search } from "../lib/search.js";
import { config } from "../lib/config.js";

const r = Router();

async function activeSources(teamId, requested) {
  const connected = await prisma.connector.findMany({
    where: { teamId, status: "connected" },
  });
  const ids = connected.map((c) => c.source);
  const manualCount = await prisma.document.count({ where: { teamId, source: "manual", deleted: false } });
  if (manualCount) ids.push("manual");
  if (requested?.length) return requested.filter((s) => ids.includes(s));
  return ids;
}

r.post(
  "/ask",
  requireAuth,
  rateLimit(config.rateLimitAsk),
  asyncRoute(async (req, res) => {
    const query = String(req.body?.query || "").slice(0, 280);
    const sources = Array.isArray(req.body?.sources) ? req.body.sources : [];
    const owner = req.body?.owner ? String(req.body.owner).slice(0, 80) : "";
    const type = req.body?.type ? String(req.body.type).slice(0, 40) : "";
    const previous = req.body?.previous ? String(req.body.previous).slice(0, 280) : "";
    const updatedAfter = req.body?.updatedAfter ? String(req.body.updatedAfter).slice(0, 10) : "";
    const updatedBefore = req.body?.updatedBefore ? String(req.body.updatedBefore).slice(0, 10) : "";
    const { team, user } = req.actor;
    const weights = await prisma.searchConfig.findUnique({ where: { teamId: team.id } });
    const allowed = await activeSources(team.id, sources);
    const result = await search({
      teamId: team.id,
      query,
      sources: allowed,
      owner,
      type,
      previous,
      weights,
      updatedAfter,
      updatedBefore,
    });
    await prisma.queryLog.create({
      data: {
        teamId: team.id,
        userId: user.id,
        query,
        via: "web",
        confidence: result.answer?.confidence || "",
        hits: result.results.length,
        tookMs: result.tookMs,
        mode: result.mode,
        sources: allowed.join(","),
        category: result.mode,
      },
    });
    ok(res, result);
  })
);

r.post(
  "/slack/ori",
  requireAuth,
  rateLimit(config.rateLimitAsk),
  asyncRoute(async (req, res) => {
    const text = String(req.body?.text || req.body?.query || "").slice(0, 280);
    const { team, user } = req.actor;
    const weights = await prisma.searchConfig.findUnique({ where: { teamId: team.id } });
    const allowed = await activeSources(team.id);
    const previous = req.body?.previous ? String(req.body.previous).slice(0, 280) : "";
    const result = await search({ teamId: team.id, query: text, sources: allowed, weights, previous });
    await prisma.queryLog.create({
      data: {
        teamId: team.id,
        userId: user.id,
        query: text,
        via: "slack",
        confidence: result.answer?.confidence || "",
        hits: result.results.length,
        tookMs: result.tookMs,
        mode: result.mode,
        sources: allowed.join(","),
        category: result.mode,
      },
    });
    ok(res, {
      command: "/ori",
      channel: "#eng",
      demo: true,
      query: result.query,
      answer: result.answer,
      citations: result.results.slice(0, 3).map((d) => ({
        id: d.id,
        title: d.title,
        source: d.source,
        owner: d.owner,
        url: d.url,
        path: d.path,
        excerpt: d.excerpt,
      })),
      followups: result.followups,
      ephemeral: false,
    });
  })
);

r.get(
  "/docs/:id",
  requireAuth,
  asyncRoute(async (req, res) => {
    const doc = await getDocument(req.actor.team.id, req.params.id);
    if (!doc) return fail(res, 404, "not_found", "Document not found.");
    ok(res, doc);
  })
);

r.get(
  "/recent",
  requireAuth,
  asyncRoute(async (req, res) => {
    const [saved, recentLogs] = await Promise.all([
      prisma.savedQuery.findMany({
        where: { teamId: req.actor.team.id, userId: req.actor.user.id },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.queryLog.findMany({
        where: { teamId: req.actor.team.id, userId: req.actor.user.id, query: { not: "" } },
        orderBy: { createdAt: "desc" },
        take: 12,
        select: { query: true },
      }),
    ]);
    const defaults = [
      "Where's the onboarding doc?",
      "What's the staging URL?",
      "Current brand kit — not the teal one",
      "Who owns pricing?",
      "Incident runbook for API 5xx",
      "PTO policy",
      "Design partner agreement",
      "Q4 OKRs",
    ];
    const seen = new Set();
    const merged = [];
    for (const text of [...saved.map((s) => s.text), ...recentLogs.map((r) => r.query)]) {
      const key = text.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(text);
      if (merged.length >= 8) break;
    }
    ok(res, merged.length ? merged : defaults);
  })
);

r.post(
  "/feedback",
  requireAuth,
  asyncRoute(async (req, res) => {
    const helpful = Boolean(req.body?.helpful);
    const queryText = String(req.body?.query || "").slice(0, 280);
    const last = await prisma.queryLog.findFirst({
      where: { teamId: req.actor.team.id, userId: req.actor.user.id, query: queryText },
      orderBy: { createdAt: "desc" },
    });
    if (!last) return fail(res, 404, "not_found", "No matching query to rate.");
    const row = await prisma.feedback.create({
      data: {
        teamId: req.actor.team.id,
        userId: req.actor.user.id,
        queryId: last.id,
        helpful,
        note: String(req.body?.note || "").slice(0, 200),
      },
    });
    ok(res, { id: row.id, helpful });
  })
);

r.post(
  "/saved",
  requireAuth,
  asyncRoute(async (req, res) => {
    const text = String(req.body?.text || "").slice(0, 280);
    if (!text) return fail(res, 400, "invalid", "Query text required.");
    const existing = await prisma.savedQuery.findFirst({
      where: { teamId: req.actor.team.id, userId: req.actor.user.id, text },
    });
    if (existing) return ok(res, existing);
    const row = await prisma.savedQuery.create({
      data: { teamId: req.actor.team.id, userId: req.actor.user.id, text },
    });
    ok(res, row, 201);
  })
);

export default r;
