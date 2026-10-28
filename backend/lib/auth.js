import { prisma } from "./prisma.js";
import { config } from "./config.js";
import { fail, HttpError } from "./respond.js";
import { randomToken, verifyPassword } from "./crypto.js";

export const COOKIE = "ori_session";

export function cookieOpts() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: config.sessionDays * 86400 * 1000,
  };
}

export async function createSession(userId, teamId) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + config.sessionDays * 86400 * 1000);
  await prisma.session.create({ data: { token, userId, teamId, expiresAt } });
  return token;
}

export async function destroySession(token) {
  if (!token) return;
  await prisma.session.deleteMany({ where: { token } });
}

export async function login(email, password) {
  const user = await prisma.user.findUnique({ where: { email: String(email || "").toLowerCase() } });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new HttpError(401, "invalid_credentials", "Email or password is wrong.");
  }
  if (user.status !== "active") throw new HttpError(403, "account_inactive", "This account is not active.");
  const membership = await prisma.membership.findFirst({
    where: { userId: user.id, status: "active" },
    include: { team: true },
  });
  if (!membership) throw new HttpError(403, "no_team", "No workspace membership.");
  if (membership.team.status !== "active") throw new HttpError(403, "workspace_inactive", "This workspace is not active.");
  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  const token = await createSession(user.id, membership.teamId);
  return { token, user, membership };
}

export function readToken(req) {
  const hdr = req.headers.authorization;
  if (hdr?.startsWith("Bearer ")) return hdr.slice(7);
  return req.cookies?.[COOKIE] || req.headers["x-ori-session"] || "";
}

export async function loadActor(req) {
  const token = readToken(req);
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true, team: true },
  });
  if (!session || session.revokedAt || session.expiresAt < new Date() || session.user.status !== "active" || session.team.status !== "active") return null;
  const membership = await prisma.membership.findUnique({
    where: { teamId_userId: { teamId: session.teamId, userId: session.userId } },
  });
  if (!membership || membership.status !== "active") return null;
  return { user: session.user, team: session.team, membership, token };
}

export function requireAuth(req, res, next) {
  loadActor(req)
    .then((actor) => {
      if (!actor) return fail(res, 401, "unauthenticated", "Sign in to continue.");
      req.actor = actor;
      next();
    })
    .catch(next);
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.actor) return fail(res, 401, "unauthenticated", "Sign in to continue.");
    if (!roles.includes(req.actor.membership.role)) {
      return fail(res, 403, "forbidden", "You do not have permission for this action.");
    }
    next();
  };
}

export function requirePlatformAdmin(req, res, next) {
  if (!req.actor) return fail(res, 401, "unauthenticated", "Sign in to continue.");
  if (!req.actor.user.platformAdmin) return fail(res, 403, "forbidden", "Platform administrator access is required.");
  next();
}

export function publicUser(user, membership) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    slack: user.slack,
    role: membership?.role,
    teamId: membership?.teamId,
    platformAdmin: Boolean(user.platformAdmin),
  };
}

export async function audit(teamId, userId, action, resource, metadata = {}) {
  await prisma.auditEvent.create({
    data: { teamId, userId, action, resource, metadata: JSON.stringify(metadata) },
  });
}
