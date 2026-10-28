import { randomToken } from "./crypto.js";
import { fail } from "./respond.js";

export const CSRF_COOKIE = "ori_csrf";

const SKIP = new Set(["/api/login", "/api/demo", "/api/csrf", "/api/invite/accept", "/api/health"]);

export function csrfCookieOpts() {
  return { httpOnly: false, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 14 * 86400 * 1000 };
}

export function issueCsrf(res) {
  const token = randomToken(16);
  res.cookie(CSRF_COOKIE, token, csrfCookieOpts());
  return token;
}

export function csrfGuard(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (req.headers["x-ori-session"]) return next();
  const path = (req.originalUrl || req.path).split("?")[0];
  if (SKIP.has(path) || path.endsWith("/oauth/callback")) return next();
  const cookie = req.cookies?.[CSRF_COOKIE];
  const header = req.headers["x-ori-csrf"];
  if (!cookie || !header || cookie !== header) {
    return fail(res, 403, "csrf", "Missing or invalid CSRF token.");
  }
  next();
}
