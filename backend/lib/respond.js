import { randomUUID } from "node:crypto";

export function requestId(req, res, next) {
  req.id = req.headers["x-request-id"] || randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
}

export function ok(res, data, status = 200) {
  return res.status(status).json({ success: true, data, error: null });
}

export function fail(res, status, code, message, extra) {
  return res.status(status).json({
    success: false,
    data: extra || null,
    error: { code, message },
  });
}

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function onError(err, req, res, _next) {
  const status = err.status || 500;
  const code = err.code || "internal_error";
  const message = status >= 500 ? "Something went wrong." : err.message;
  if (status >= 500) console.error(JSON.stringify({ level: "error", id: req.id, err: err.message }));
  return fail(res, status, code, message);
}

export function asyncRoute(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

const buckets = new Map();

export function rateLimit(max, windowMs = 60_000) {
  return (req, res, next) => {
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const hit = buckets.get(key) || { n: 0, t: now };
    if (now - hit.t > windowMs) {
      hit.n = 0;
      hit.t = now;
    }
    hit.n += 1;
    buckets.set(key, hit);
    if (hit.n > max) {
      return fail(res, 429, "rate_limited", "Too many requests. Try again in a minute.");
    }
    next();
  };
}
