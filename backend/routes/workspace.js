import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { audit, requireAuth, requireRole } from "../lib/auth.js";
import { asyncRoute, fail, ok } from "../lib/respond.js";
import { connectSource, disconnectSource, listConnectors, syncSource } from "../lib/connectors.js";
import { quote, quotePlan } from "../lib/pricing.js";
import { config } from "../lib/config.js";
import { randomToken } from "../lib/crypto.js";
import { authorizeUrl, clientFor, signState } from "../lib/oauth.js";
import { email as validEmail, str } from "../lib/validate.js";
import { redactText } from "../lib/redact.js";

const r = Router();
r.use(requireAuth);

r.get(
  "/health",
  asyncRoute(async (_req, res) => {
    await prisma.$queryRaw`SELECT 1`;
    ok(res, { ok: true, service: "ori", db: true });
  })
);

r.get(
  "/team",
  asyncRoute(async (req, res) => {
    const { team } = req.actor;
    const members = await prisma.membership.findMany({
      where: { teamId: team.id },
      include: { user: true },
      orderBy: { joinedAt: "asc" },
    });
    const sub = await prisma.subscription.findUnique({ where: { teamId: team.id } });
    const invites = await prisma.invite.findMany({
      where: { teamId: team.id, status: "pending" },
      orderBy: { createdAt: "desc" },
    });
    ok(res, {
      id: team.id,
      name: team.name,
      slug: team.slug,
      size: members.filter((m) => m.status === "active").length,
      pendingInvites: invites.length,
      industry: team.industry,
      workspace: team.workspace,
      setupStep: team.setupStep,
      setupDone: team.setupDone,
      subscription: sub,
      people: members.map((m) => ({
        id: m.user.id,
        name: m.user.name,
        email: m.user.email,
        slack: m.user.slack,
        role: m.role,
        status: m.status,
        joinedAt: m.joinedAt,
      })),
      invites: invites.map((i) => ({
        id: i.id,
        email: i.email,
        role: i.role,
        status: i.status,
        createdAt: i.createdAt,
        token: i.token,
      })),
    });
  })
);

r.get(
  "/connectors",
  asyncRoute(async (req, res) => {
    ok(res, await listConnectors(req.actor.team.id));
  })
);

r.post(
  "/connectors/:id/toggle",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const source = req.params.id;
    const list = await listConnectors(req.actor.team.id);
    const cur = list.find((c) => c.id === source);
    if (!cur) return fail(res, 404, "unknown_source", "Unknown connector.");
    if (cur.status === "connected") {
      await disconnectSource(req.actor.team.id, source);
      await audit(req.actor.team.id, req.actor.user.id, "connector.disconnect", source);
    } else {
      await connectSource(req.actor.team.id, source, req.actor.user.id, { forceDemo: true });
      await audit(req.actor.team.id, req.actor.user.id, "connector.connect", source);
    }
    ok(res, await listConnectors(req.actor.team.id));
  })
);

r.get(
  "/connectors/:id/oauth/start",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const source = req.params.id;
    if (!["drive", "notion", "slack"].includes(source)) return fail(res, 404, "unknown_source", "Unknown connector.");
    const creds = clientFor(source);
    if (!creds.clientId || !creds.clientSecret) {
      return fail(res, 400, "not_configured", "OAuth client ID and secret are not set. Stay in labeled demo mode or add credentials.");
    }
    const state = signState({
      teamId: req.actor.team.id,
      userId: req.actor.user.id,
      source,
      exp: Date.now() + 10 * 60 * 1000,
    });
    ok(res, { url: authorizeUrl(source, { clientId: creds.clientId, state }), source, mode: "live" });
  })
);

r.post(
  "/connectors/:id/sync",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const result = await syncSource(req.actor.team.id, req.params.id);
    await audit(req.actor.team.id, req.actor.user.id, "connector.sync", req.params.id, result);
    ok(res, result);
  })
);

r.get(
  "/catalog",
  asyncRoute(async (req, res) => {
    const source = req.query.source ? String(req.query.source) : "";
    const q = req.query.q ? String(req.query.q).toLowerCase() : "";
    const owner = req.query.owner ? String(req.query.owner) : "";
    const sort = req.query.sort === "title" ? "title" : "updatedOn";
    const dir = req.query.dir === "asc" ? "asc" : "desc";
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 20));
    const where = { teamId: req.actor.team.id, deleted: false };
    if (source) where.source = source;
    if (owner) where.owner = { contains: owner };
    const all = await prisma.document.findMany({ where, orderBy: { [sort]: dir } });
    const filtered = q ? all.filter((d) => d.title.toLowerCase().includes(q)) : all;
    const start = (page - 1) * pageSize;
    const items = filtered.slice(start, start + pageSize).map((d) => ({
      id: d.id,
      title: d.title,
      source: d.source,
      owner: d.owner,
      updated: d.updatedOn,
      type: d.type,
      path: d.path,
      url: d.url,
      deleted: d.deleted,
      indexed: !d.deleted,
    }));
    ok(res, { items, total: filtered.length, page, pageSize, pages: Math.max(1, Math.ceil(filtered.length / pageSize)) });
  })
);

r.post(
  "/catalog",
  asyncRoute(async (req, res) => {
    const title = str(req.body?.title, { name: "Title", min: 2, max: 120, required: true });
    const body = str(req.body?.body, { name: "Content", min: 12, max: 20000, required: true });
    const owner = str(req.body?.owner, { name: "Owner", max: 120 }) || req.actor.user.name;
    const clean = redactText(body);
    const snippet = redactText(clean.text.slice(0, 500));
    const today = new Date().toISOString().slice(0, 10);
    const doc = await prisma.document.create({
      data: {
        id: `manual_${randomToken(12)}`,
        teamId: req.actor.team.id,
        source: "manual",
        externalId: randomToken(16),
        type: "note",
        title,
        path: `Workspace notes/${title}`,
        owner,
        snippet: snippet.text,
        body: clean.text,
        tags: "manual,note",
        createdOn: today,
        updatedOn: today,
        redacted: clean.redacted || snippet.redacted,
      },
    });
    await audit(req.actor.team.id, req.actor.user.id, "document.create", doc.id, { title: doc.title });
    ok(res, { id: doc.id, title: doc.title, source: doc.source, owner: doc.owner, updated: doc.updatedOn }, 201);
  })
);

r.post(
  "/catalog/:id/remove",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const result = await prisma.document.updateMany({
      where: { id: req.params.id, teamId: req.actor.team.id, source: "manual", deleted: false },
      data: { deleted: true },
    });
    if (!result.count) return fail(res, 404, "not_found", "Manual document not found.");
    await audit(req.actor.team.id, req.actor.user.id, "document.remove", req.params.id);
    ok(res, { removed: true });
  })
);

r.get(
  "/pricing",
  asyncRoute(async (req, res) => {
    const sub = await prisma.subscription.findUnique({ where: { teamId: req.actor.team.id } });
    const plan = await prisma.plan.findUnique({ where: { code: sub?.planCode || "ori-team" } });
    ok(res, plan ? quotePlan(plan, { seats: sub?.seats, annual: sub?.annual }) : quote({ seats: sub?.seats || 5, annual: sub?.annual }));
  })
);

r.post(
  "/pricing/quote",
  asyncRoute(async (req, res) => {
    const code = str(req.body?.planCode, { name: "planCode", max: 80 }) || "ori-team";
    const plan = await prisma.plan.findFirst({ where: { code, active: true } });
    if (!plan) return fail(res, 404, "plan_not_found", "The requested plan is unavailable.");
    ok(res, quotePlan(plan, { seats: req.body?.seats, annual: req.body?.annual }));
  })
);

r.post(
  "/pricing/select",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const code = str(req.body?.planCode, { name: "planCode", max: 80 }) || "ori-team";
    const plan = await prisma.plan.findFirst({ where: { code, active: true } });
    if (!plan) return fail(res, 404, "plan_not_found", "The requested plan is unavailable.");
    const activeMembers = await prisma.membership.count({ where: { teamId: req.actor.team.id, status: "active" } });
    const q = quotePlan(plan, { seats: Math.max(activeMembers, Number(req.body?.seats) || plan.minSeats), annual: req.body?.annual });
    const sub = await prisma.subscription.upsert({
      where: { teamId: req.actor.team.id },
      update: { plan: plan.name, planCode: plan.code, seats: q.seats, annual: q.annual, trialDays: plan.trialDays, status: "trial" },
      create: { teamId: req.actor.team.id, plan: plan.name, planCode: plan.code, seats: q.seats, annual: q.annual, trialDays: plan.trialDays, status: "trial" },
    });
    await audit(req.actor.team.id, req.actor.user.id, "subscription.select", "plan", { seats: q.seats, annual: q.annual });
    ok(res, { subscription: sub, quote: q, payment: "demo" });
  })
);

r.get(
  "/setup",
  asyncRoute(async (req, res) => {
    const team = await prisma.team.findUnique({ where: { id: req.actor.team.id } });
    const connectors = await listConnectors(team.id);
    const count = await prisma.document.count({ where: { teamId: team.id, deleted: false } });
    ok(res, {
      step: team.setupStep,
      done: team.setupDone,
      workspace: { name: team.name, slug: team.slug },
      connectors,
      indexed: count,
      steps: [
        { id: "workspace", title: "Confirm workspace", detail: team.name, done: true },
        {
          id: "connect",
          title: "Connect sources",
          detail: "Drive, Notion, and/or Slack — or stay on the labeled demo corpus.",
          done: connectors.some((c) => c.status === "connected"),
        },
        { id: "index", title: "Index and verify", detail: `${count} documents indexed.`, done: count > 0 },
        { id: "test", title: "Test Ori", detail: "Ask a question on the Ask page.", done: team.setupDone },
      ],
    });
  })
);

r.post(
  "/setup/progress",
  asyncRoute(async (req, res) => {
    const step = Math.min(4, Math.max(0, Number(req.body?.step) || 0));
    const done = Boolean(req.body?.done) || step >= 4;
    const team = await prisma.team.update({
      where: { id: req.actor.team.id },
      data: { setupStep: step, setupDone: done },
    });
    ok(res, { step: team.setupStep, done: team.setupDone });
  })
);

r.post(
  "/setup/workspace",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const name = str(req.body?.name, { name: "name", required: true, min: 2, max: 80 });
    const team = await prisma.team.update({
      where: { id: req.actor.team.id },
      data: { name },
    });
    await audit(req.actor.team.id, req.actor.user.id, "setup.workspace", "team", { name });
    ok(res, { id: team.id, name: team.name, slug: team.slug });
  })
);

r.get(
  "/log",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const via = req.query.via ? String(req.query.via) : "";
    const user = req.query.user ? String(req.query.user) : "";
    const from = req.query.from ? String(req.query.from) : "";
    const to = req.query.to ? String(req.query.to) : "";
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Number(req.query.pageSize) || 16);
    const where = { teamId: req.actor.team.id };
    if (via) where.via = via;
    if (user) where.user = { name: { contains: user } };
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from);
      if (to) where.createdAt.lte = new Date(to);
    }
    const [rows, total] = await Promise.all([
      prisma.queryLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: true, feedback: true },
      }),
      prisma.queryLog.count({ where }),
    ]);
    ok(res, {
      total,
      page,
      items: rows.map((row) => ({
        id: row.id,
        query: row.query,
        via: row.via,
        confidence: row.confidence,
        hits: row.hits,
        tookMs: row.tookMs,
        mode: row.mode,
        at: row.createdAt,
        user: row.user?.name,
        helpful: row.feedback[0]?.helpful ?? null,
        sources: row.sources,
      })),
    });
  })
);

r.post(
  "/team/invite/accept",
  asyncRoute(async (req, res) => {
    const token = String(req.body?.token || "").trim();
    if (!token) return fail(res, 400, "invalid", "Invite token required.");
    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite || invite.status !== "pending") return fail(res, 404, "not_found", "Invite not found.");
    if (invite.expiresAt < new Date()) return fail(res, 410, "expired", "Invite expired.");
    if (invite.email !== req.actor.user.email.toLowerCase()) {
      return fail(res, 403, "forbidden", "This invite is for a different email.");
    }
    const existing = await prisma.membership.findUnique({
      where: { teamId_userId: { teamId: invite.teamId, userId: req.actor.user.id } },
    });
    if (existing) {
      await prisma.membership.update({ where: { id: existing.id }, data: { status: "active", role: invite.role } });
    } else {
      await prisma.membership.create({
        data: { teamId: invite.teamId, userId: req.actor.user.id, role: invite.role, status: "active" },
      });
    }
    await prisma.invite.update({ where: { id: invite.id }, data: { status: "accepted" } });
    await audit(invite.teamId, req.actor.user.id, "team.invite.accept", invite.email);
    ok(res, { teamId: invite.teamId, role: invite.role, status: "accepted" });
  })
);

r.post(
  "/team/invite",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const email = validEmail(req.body?.email);
    const role = ["member", "admin"].includes(req.body?.role) ? req.body.role : "member";
    const [active, pending, settings] = await Promise.all([
      prisma.membership.count({ where: { teamId: req.actor.team.id, status: "active" } }),
      prisma.invite.count({ where: { teamId: req.actor.team.id, status: "pending" } }),
      prisma.workspaceSetting.upsert({ where: { teamId: req.actor.team.id }, update: {}, create: { teamId: req.actor.team.id } }),
    ]);
    const seatLimit = settings.seatLimit;
    if (active + pending >= seatLimit) {
      return fail(res, 400, "capacity", `This workspace allows ${seatLimit} seats including pending invites.`);
    }
    const existing = await prisma.invite.findFirst({ where: { teamId: req.actor.team.id, email, status: "pending" } });
    if (existing) return fail(res, 409, "duplicate_invite", "That email already has a pending invite.");
    const invite = await prisma.invite.create({
      data: {
        teamId: req.actor.team.id,
        email,
        role,
        token: randomToken(16),
        inviterId: req.actor.user.id,
        expiresAt: new Date(Date.now() + settings.inviteExpiryDays * 86400 * 1000),
      },
    });
    await audit(req.actor.team.id, req.actor.user.id, "team.invite", email, { role });
    ok(res, {
      id: invite.id,
      email: invite.email,
      role: invite.role,
      status: invite.status,
      delivery: "local",
      note: "No email provider configured. Share the invite link locally.",
      token: invite.token,
      path: `/invite/${invite.token}`,
    }, 201);
  })
);

r.post(
  "/team/invite/revoke",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const id = String(req.body?.id || "");
    const invite = await prisma.invite.findFirst({ where: { id, teamId: req.actor.team.id, status: "pending" } });
    if (!invite) return fail(res, 404, "not_found", "Invite not found.");
    await prisma.invite.update({ where: { id: invite.id }, data: { status: "revoked" } });
    await audit(req.actor.team.id, req.actor.user.id, "team.invite.revoke", invite.email);
    ok(res, { id: invite.id, status: "revoked" });
  })
);

r.post(
  "/team/role",
  requireRole("owner"),
  asyncRoute(async (req, res) => {
    const userId = String(req.body?.userId || "");
    const role = req.body?.role;
    if (!["member", "admin", "owner"].includes(role)) return fail(res, 400, "invalid_role", "Invalid role.");
    const m = await prisma.membership.findFirst({ where: { teamId: req.actor.team.id, userId } });
    if (!m) return fail(res, 404, "not_found", "Member not found.");
    if (m.role === "owner" && role !== "owner") {
      const owners = await prisma.membership.count({
        where: { teamId: req.actor.team.id, role: "owner", status: "active" },
      });
      if (owners <= 1) return fail(res, 400, "last_owner", "Keep at least one owner.");
    }
    await prisma.membership.update({ where: { id: m.id }, data: { role } });
    await audit(req.actor.team.id, req.actor.user.id, "team.role", userId, { role });
    ok(res, { userId, role });
  })
);

r.post(
  "/team/remove",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const userId = String(req.body?.userId || "");
    if (userId === req.actor.user.id) return fail(res, 400, "self", "You cannot remove yourself.");
    const m = await prisma.membership.findFirst({ where: { teamId: req.actor.team.id, userId } });
    if (!m) return fail(res, 404, "not_found", "Member not found.");
    if (m.role === "owner" && req.actor.membership.role !== "owner") {
      return fail(res, 403, "forbidden", "Only an owner can remove another owner.");
    }
    if (m.role === "owner") {
      const owners = await prisma.membership.count({
        where: { teamId: req.actor.team.id, role: "owner", status: "active" },
      });
      if (owners <= 1) return fail(res, 400, "last_owner", "Keep at least one owner.");
    }
    await prisma.membership.update({ where: { id: m.id }, data: { status: "removed" } });
    await prisma.session.deleteMany({ where: { teamId: req.actor.team.id, userId } });
    await audit(req.actor.team.id, req.actor.user.id, "team.remove", userId);
    ok(res, { userId, status: "removed" });
  })
);

r.get(
  "/admin",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const team = req.actor.team;
    const [connectors, sub, configRow, audits, queries, docs] = await Promise.all([
      listConnectors(team.id),
      prisma.subscription.findUnique({ where: { teamId: team.id } }),
      prisma.searchConfig.findUnique({ where: { teamId: team.id } }),
      prisma.auditEvent.findMany({ where: { teamId: team.id }, orderBy: { createdAt: "desc" }, take: 20 }),
      prisma.queryLog.findMany({ where: { teamId: team.id }, orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.document.count({ where: { teamId: team.id, deleted: false } }),
    ]);
    const lat = queries.map((q) => q.tookMs).sort((a, b) => a - b);
    const p50 = lat.length ? lat[Math.floor(lat.length * 0.5)] : null;
    ok(res, {
      team: { id: team.id, name: team.name, slug: team.slug, queryRetainD: team.queryRetainD },
      role: req.actor.membership.role,
      connectors,
      subscription: sub,
      searchConfig: configRow,
      indexed: docs,
      latency: { p50, samples: lat.length },
      audits: audits.map((a) => ({
        id: a.id,
        action: a.action,
        resource: a.resource,
        at: a.createdAt,
      })),
    });
  })
);

r.post(
  "/admin/search-config",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const num = (v, fallback) => {
      const n = Number(v);
      return Number.isFinite(n) ? n : fallback;
    };
    const data = {
      titleWeight: Math.min(40, Math.max(0, num(req.body?.titleWeight, 14))),
      recencyBoost: Math.min(20, Math.max(0, num(req.body?.recencyBoost, 3))),
      slackPenalty: Math.min(20, Math.max(0, num(req.body?.slackPenalty, 2))),
      maxResults: Math.min(20, Math.max(3, Math.round(num(req.body?.maxResults, 6)))),
    };
    const row = await prisma.searchConfig.upsert({
      where: { teamId: req.actor.team.id },
      update: data,
      create: { teamId: req.actor.team.id, ...data },
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.search_config", "search", data);
    ok(res, row);
  })
);

r.get(
  "/admin/settings",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const [settings, plans] = await Promise.all([
      prisma.workspaceSetting.upsert({ where: { teamId: req.actor.team.id }, update: {}, create: { teamId: req.actor.team.id } }),
      prisma.plan.findMany({ where: { active: true }, orderBy: { monthlyPriceCents: "asc" } }),
    ]);
    ok(res, { settings, plans: plans.map((plan) => ({ ...plan, features: JSON.parse(plan.features || "[]") })) });
  })
);

r.post(
  "/admin/settings",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const data = {
      inviteExpiryDays: Math.min(30, Math.max(1, Math.round(Number(req.body?.inviteExpiryDays) || 7))),
      seatLimit: Math.min(30, Math.max(5, Math.round(Number(req.body?.seatLimit) || 30))),
      syncIntervalM: Math.min(1440, Math.max(0, Math.round(Number(req.body?.syncIntervalM) || 0))),
      aiEnabled: req.body?.aiEnabled !== false,
      supportEnabled: req.body?.supportEnabled !== false,
    };
    const settings = await prisma.workspaceSetting.upsert({
      where: { teamId: req.actor.team.id }, update: data, create: { teamId: req.actor.team.id, ...data },
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.workspace_settings", "settings", data);
    ok(res, settings);
  })
);

r.get(
  "/admin/help-articles",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const q = str(req.query.q, { name: "q", max: 100 }).toLowerCase();
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(50, Math.max(5, Number(req.query.pageSize) || 20));
    const where = q ? { OR: [{ title: { contains: q } }, { category: { contains: q } }, { body: { contains: q } }] } : {};
    const [items, total] = await Promise.all([
      prisma.helpArticle.findMany({ where, orderBy: { updatedAt: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.helpArticle.count({ where }),
    ]);
    ok(res, { items, total, page, pages: Math.max(1, Math.ceil(total / pageSize)) });
  })
);

r.post(
  "/admin/help-articles",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const title = str(req.body?.title, { name: "title", required: true, min: 2, max: 160 });
    const body = str(req.body?.body, { name: "body", required: true, min: 20, max: 12000 });
    const category = str(req.body?.category, { name: "category", max: 80 }) || "General";
    const requestedSlug = str(req.body?.slug, { name: "slug", max: 120 });
    const slug = (requestedSlug || title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (!slug) return fail(res, 400, "invalid", "A valid article slug is required.");
    const published = Boolean(req.body?.published);
    const article = await prisma.$transaction(async (tx) => {
      const created = await tx.helpArticle.create({ data: { slug, title, body, category, published } });
      await tx.helpArticleRevision.create({ data: { articleId: created.id, version: 1, title, body, category, authorId: req.actor.user.id } });
      return created;
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.help_article.create", article.id, { slug, published });
    ok(res, article, 201);
  })
);

r.post(
  "/admin/help-articles/:id",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const existing = await prisma.helpArticle.findUnique({ where: { id: req.params.id } });
    if (!existing) return fail(res, 404, "not_found", "Help article not found.");
    const title = str(req.body?.title, { name: "title", required: true, min: 2, max: 160 });
    const body = str(req.body?.body, { name: "body", required: true, min: 20, max: 12000 });
    const category = str(req.body?.category, { name: "category", max: 80 }) || "General";
    const published = Boolean(req.body?.published);
    const version = existing.version + 1;
    const article = await prisma.$transaction(async (tx) => {
      const updated = await tx.helpArticle.update({ where: { id: existing.id }, data: { title, body, category, published, version } });
      await tx.helpArticleRevision.create({ data: { articleId: existing.id, version, title, body, category, authorId: req.actor.user.id } });
      return updated;
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.help_article.update", article.id, { published, version });
    ok(res, article);
  })
);

r.get(
  "/admin/export",
  requireRole("owner"),
  asyncRoute(async (req, res) => {
    const teamId = req.actor.team.id;
    const [docs, members, logs] = await Promise.all([
      prisma.document.findMany({ where: { teamId, deleted: false }, select: { id: true, title: true, source: true, owner: true, updatedOn: true } }),
      prisma.membership.findMany({ where: { teamId }, include: { user: { select: { name: true, email: true } } } }),
      prisma.queryLog.findMany({ where: { teamId }, take: 200, orderBy: { createdAt: "desc" }, select: { query: true, via: true, hits: true, createdAt: true } }),
    ]);
    await audit(teamId, req.actor.user.id, "admin.export", "workspace");
    ok(res, { documents: docs, members: members.map((m) => ({ name: m.user.name, email: m.user.email, role: m.role })), queries: logs });
  })
);

r.post(
  "/admin/retention",
  requireRole("owner", "admin"),
  asyncRoute(async (req, res) => {
    const days = Math.min(365, Math.max(7, Number(req.body?.queryRetainD) || 90));
    const team = await prisma.team.update({
      where: { id: req.actor.team.id },
      data: { queryRetainD: days },
    });
    const cutoff = new Date(Date.now() - days * 86400 * 1000);
    const purged = await prisma.queryLog.deleteMany({
      where: { teamId: req.actor.team.id, createdAt: { lt: cutoff } },
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.retention", "queryLog", { days, purged: purged.count });
    ok(res, { queryRetainD: team.queryRetainD, purged: purged.count });
  })
);

r.post(
  "/admin/purge",
  requireRole("owner"),
  asyncRoute(async (req, res) => {
    const result = await prisma.document.updateMany({
      where: { teamId: req.actor.team.id, OR: [{ deleted: true }, { restricted: true }, { redacted: true }] },
      data: { deleted: true, body: "", snippet: "" },
    });
    await audit(req.actor.team.id, req.actor.user.id, "admin.purge", "documents", { count: result.count });
    ok(res, { purged: result.count });
  })
);

export default r;
