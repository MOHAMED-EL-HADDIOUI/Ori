import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requirePlatformAdmin } from "../lib/auth.js";
import { asyncRoute, fail, ok } from "../lib/respond.js";
import { str } from "../lib/validate.js";

const r = Router();
r.use(requireAuth, requirePlatformAdmin);

r.get(
  "/platform/overview",
  asyncRoute(async (req, res) => {
    const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
    const since = new Date(Date.now() - days * 86400 * 1000);
    const [organizations, activeWorkspaces, users, activeUsers, registrations, sessions, docs, pendingJobs, failedJobs, searches, emptySearches, feedback, ai, audits] = await Promise.all([
      prisma.team.count(),
      prisma.team.count({ where: { status: "active" } }),
      prisma.user.count(),
      prisma.user.count({ where: { status: "active" } }),
      prisma.user.count({ where: { createdAt: { gte: since } } }),
      prisma.session.count({ where: { expiresAt: { gt: new Date() }, revokedAt: null } }),
      prisma.document.count({ where: { deleted: false } }),
      prisma.syncJob.count({ where: { status: { in: ["queued", "running"] } } }),
      prisma.syncJob.count({ where: { status: "failed", createdAt: { gte: since } } }),
      prisma.queryLog.count({ where: { createdAt: { gte: since } } }),
      prisma.queryLog.count({ where: { createdAt: { gte: since }, hits: 0 } }),
      prisma.feedback.count({ where: { createdAt: { gte: since } } }),
      prisma.aiRequest.aggregate({ where: { createdAt: { gte: since } }, _count: { id: true }, _avg: { latencyMs: true }, _sum: { estimatedCostCents: true } }),
      prisma.auditEvent.findMany({ orderBy: { createdAt: "desc" }, take: 20, include: { team: { select: { name: true } }, user: { select: { name: true, email: true } } } }),
    ]);
    ok(res, {
      periodDays: days,
      metrics: { organizations, activeWorkspaces, users, activeUsers, registrations, activeSessions: sessions, indexedDocuments: docs, pendingJobs, failedJobs, searches, emptySearches, feedback, aiRequests: ai._count.id, aiLatencyMs: Math.round(ai._avg.latencyMs || 0), aiEstimatedCostCents: ai._sum.estimatedCostCents || 0 },
      audits: audits.map((event) => ({ id: event.id, at: event.createdAt, action: event.action, resource: event.resource, workspace: event.team?.name || "", actor: event.user?.name || event.user?.email || "System" })),
    });
  })
);

r.get(
  "/platform/workspaces",
  asyncRoute(async (req, res) => {
    const q = str(req.query.q, { name: "q", max: 100 });
    const status = str(req.query.status, { name: "status", max: 20 });
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 20));
    const where = {};
    if (q) where.OR = [{ name: { contains: q } }, { slug: { contains: q } }];
    if (status) where.status = status;
    const [items, total] = await Promise.all([
      prisma.team.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize, include: { _count: { select: { members: true, documents: true, connectors: true } } } }),
      prisma.team.count({ where }),
    ]);
    ok(res, { total, page, pages: Math.max(1, Math.ceil(total / pageSize)), items: items.map((team) => ({ id: team.id, name: team.name, slug: team.slug, status: team.status, createdAt: team.createdAt, members: team._count.members, documents: team._count.documents, connectors: team._count.connectors })) });
  })
);

r.post(
  "/platform/workspaces/:id/status",
  asyncRoute(async (req, res) => {
    const status = str(req.body?.status, { name: "status", required: true, max: 20 });
    if (!["active", "suspended", "archived"].includes(status)) return fail(res, 400, "invalid", "Invalid workspace status.");
    const team = await prisma.team.update({ where: { id: req.params.id }, data: { status, archivedAt: status === "archived" ? new Date() : null } });
    await prisma.auditEvent.create({ data: { teamId: team.id, userId: req.actor.user.id, action: "platform.workspace_status", resource: team.id, metadata: JSON.stringify({ status }) } });
    ok(res, { id: team.id, status: team.status });
  })
);

r.get(
  "/platform/settings",
  asyncRoute(async (_req, res) => {
    ok(res, await prisma.platformSetting.findMany({ orderBy: { key: "asc" } }));
  })
);

r.post(
  "/platform/settings",
  asyncRoute(async (req, res) => {
    const key = str(req.body?.key, { name: "key", required: true, min: 2, max: 80 });
    const value = str(req.body?.value, { name: "value", required: true, max: 4000 });
    const setting = await prisma.platformSetting.upsert({ where: { key }, update: { value, updatedBy: req.actor.user.id }, create: { key, value, updatedBy: req.actor.user.id } });
    await prisma.auditEvent.create({ data: { teamId: req.actor.team.id, userId: req.actor.user.id, action: "platform.setting", resource: key } });
    ok(res, setting);
  })
);

export default r;
