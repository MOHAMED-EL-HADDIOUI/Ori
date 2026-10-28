import { HttpError } from "./respond.js";

export function str(value, { name = "value", min = 0, max = 280, required = false } = {}) {
  const s = String(value ?? "").trim();
  if (required && !s) throw new HttpError(400, "invalid", `${name} is required.`);
  if (s.length < min && (required || s.length > 0)) {
    throw new HttpError(400, "invalid", `${name} is too short.`);
  }
  if (s.length > max) throw new HttpError(400, "invalid", `${name} is too long.`);
  return s.slice(0, max);
}

export function email(value) {
  const s = str(value, { name: "email", required: true, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new HttpError(400, "invalid_email", "Valid email required.");
  return s;
}

export function oneOf(value, allowed, name = "value") {
  if (!allowed.includes(value)) throw new HttpError(400, "invalid", `Invalid ${name}.`);
  return value;
}

export function integer(value, { name = "value", min = 0, max = 1e9, fallback } = {}) {
  const n = Number(value);
  if (!Number.isFinite(n)) {
    if (fallback !== undefined) return fallback;
    throw new HttpError(400, "invalid", `Invalid ${name}.`);
  }
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function stringList(value, allowed, max = 8) {
  if (!Array.isArray(value)) return [];
  return value.map((v) => String(v)).filter((v) => allowed.includes(v)).slice(0, max);
}
