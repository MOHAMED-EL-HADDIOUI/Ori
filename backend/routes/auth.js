import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { asyncRoute, fail, ok, rateLimit } from "../lib/respond.js";
import { COOKIE, cookieOpts, destroySession, login, publicUser, requireAuth, audit, loadActor } from "../lib/auth.js";
import { hashPassword, verifyPassword } from "../lib/crypto.js";
import { email as validEmail, str } from "../lib/validate.js";
import { issueCsrf } from "../lib/csrf.js";

const r = Router();

r.post(
  "/login",
  rateLimit(40),
  asyncRoute(async (req, res) => {
    const email = validEmail(req.body?.email);
    const password = str(req.body?.password, { name: "password", required: true, max: 200 });
    const { token, user, membership } = await login(email, password);
    await audit(membership.teamId, user.id, "auth.login", "session");
    res.cookie(COOKIE, token, cookieOpts());
    issueCsrf(res);
    ok(res, { token, user: publicUser(user, membership), teamId: membership.teamId });
  })
);

r.post(
  "/logout",
  asyncRoute(async (req, res) => {
    const token = req.cookies?.[COOKIE] || req.headers["x-ori-session"];
    const actor = await loadActor(req);
    await destroySession(token);
    if (actor) await audit(actor.team.id, actor.user.id, "auth.logout", "session");
    res.clearCookie(COOKIE, { path: "/" });
    ok(res, { ok: true });
  })
);

r.get(
  "/me",
  requireAuth,
  asyncRoute(async (req, res) => {
    const { user, membership, team } = req.actor;
    ok(res, { user: publicUser(user, membership), team: { id: team.id, name: team.name, slug: team.slug } });
  })
);

r.post(
  "/demo",
  rateLimit(40),
  asyncRoute(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { email: "maya@northwindlabs.com" } });
    if (!user) return fail(res, 500, "not_seeded", "Run npm run seed in backend first.");
    const { token, membership } = await login("maya@northwindlabs.com", "ori-demo-14");
    await audit(membership.teamId, user.id, "auth.demo_login", "session");
    res.cookie(COOKIE, token, cookieOpts());
    issueCsrf(res);
    ok(res, { token, user: publicUser(user, membership), teamId: membership.teamId });
  })
);

r.get(
  "/invite/:token",
  asyncRoute(async (req, res) => {
    const invite = await prisma.invite.findUnique({ where: { token: String(req.params.token || "") } });
    if (!invite || invite.status !== "pending") return fail(res, 404, "not_found", "Invite not found.");
    if (invite.expiresAt < new Date()) return fail(res, 410, "expired", "Invite expired.");
    const team = await prisma.team.findUnique({ where: { id: invite.teamId } });
    ok(res, { email: invite.email, role: invite.role, team: team?.name, expiresAt: invite.expiresAt });
  })
);

r.post(
  "/invite/accept",
  asyncRoute(async (req, res) => {
    const token = str(req.body?.token, { name: "token", required: true, max: 80 });
    const password = str(req.body?.password, { name: "password", required: true, min: 8, max: 200 });
    const name = str(req.body?.name, { name: "name", required: true, min: 2, max: 80 });
    const invite = await prisma.invite.findUnique({ where: { token } });
    if (!invite || invite.status !== "pending") return fail(res, 404, "not_found", "Invite not found.");
    if (invite.expiresAt < new Date()) return fail(res, 410, "expired", "Invite expired.");
    const result = await prisma.$transaction(async (tx) => {
      let user = await tx.user.findUnique({ where: { email: invite.email } });
      if (user) {
        if (!verifyPassword(password, user.passwordHash)) {
          throw Object.assign(new Error("Use your existing password to accept this invite."), { status: 401, code: "invalid_credentials" });
        }
        if (name && name !== user.name) user = await tx.user.update({ where: { id: user.id }, data: { name } });
      } else {
        user = await tx.user.create({ data: { email: invite.email, name, passwordHash: hashPassword(password) } });
      }
      await tx.membership.upsert({
        where: { teamId_userId: { teamId: invite.teamId, userId: user.id } },
        update: { status: "active", role: invite.role },
        create: { teamId: invite.teamId, userId: user.id, role: invite.role, status: "active" },
      });
      await tx.invite.update({ where: { id: invite.id }, data: { status: "accepted" } });
      return user;
    });
    const user = result;
    await audit(invite.teamId, user.id, "team.invite.accept", invite.email);
    const { token: session, membership } = await login(invite.email, password);
    res.cookie(COOKIE, session, cookieOpts());
    issueCsrf(res);
    ok(res, { token: session, user: publicUser(user, membership), teamId: membership.teamId });
  })
);

export default r;
