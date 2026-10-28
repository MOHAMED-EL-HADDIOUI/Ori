import { createHmac } from "node:crypto";
import { config, liveSource } from "./config.js";
import { prisma } from "./prisma.js";
import { encryptSecret } from "./crypto.js";
import { HttpError } from "./respond.js";

const SCOPES = {
  drive: "https://www.googleapis.com/auth/drive.readonly",
  notion: "",
  slack: "search:read,channels:history,channels:read",
};

export function redirectUri(source) {
  const base = (config.apiOrigin || `http://127.0.0.1:${config.port}`).replace(/\/$/, "");
  return `${base}/api/connectors/${source}/oauth/callback`;
}

export function signState(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", config.sessionSecret).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function readState(token) {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const expect = createHmac("sha256", config.sessionSecret).update(body).digest("base64url");
  if (expect.length !== sig.length) return null;
  const a = Buffer.from(expect);
  const b = Buffer.from(sig);
  if (a.length !== b.length) return null;
  let ok = 0;
  for (let i = 0; i < a.length; i++) ok |= a[i] ^ b[i];
  if (ok !== 0) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export function authorizeUrl(source, { clientId, state, redirect }) {
  const redir = encodeURIComponent(redirect || redirectUri(source));
  const st = encodeURIComponent(state);
  if (source === "drive") {
    return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(clientId)}&redirect_uri=${redir}&response_type=code&scope=${encodeURIComponent(SCOPES.drive)}&state=${st}&access_type=offline&prompt=consent`;
  }
  if (source === "notion") {
    return `https://api.notion.com/v1/oauth/authorize?client_id=${encodeURIComponent(clientId)}&response_type=code&owner=user&redirect_uri=${redir}&state=${st}`;
  }
  if (source === "slack") {
    return `https://slack.com/oauth/v2/authorize?client_id=${encodeURIComponent(clientId)}&scope=${encodeURIComponent(SCOPES.slack)}&redirect_uri=${redir}&state=${st}`;
  }
  throw new HttpError(404, "unknown_source", "Unknown connector.");
}

export function clientFor(source) {
  if (source === "drive") return config.drive;
  if (source === "notion") return config.notion;
  if (source === "slack") return config.slack;
  return { clientId: "", clientSecret: "" };
}

export async function exchangeCode(source, code, { fetchImpl = fetch } = {}) {
  const creds = clientFor(source);
  const redir = redirectUri(source);
  if (!creds.clientId || !creds.clientSecret) {
    throw new HttpError(400, "not_configured", "OAuth credentials are not set.");
  }
  let url;
  let opts;
  if (source === "drive") {
    url = "https://oauth2.googleapis.com/token";
    opts = {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redir,
        grant_type: "authorization_code",
      }),
    };
  } else if (source === "notion") {
    url = "https://api.notion.com/v1/oauth/token";
    const basic = Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString("base64");
    opts = {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Basic ${basic}` },
      body: JSON.stringify({ grant_type: "authorization_code", code, redirect_uri: redir }),
    };
  } else {
    url = "https://slack.com/api/oauth.v2.access";
    opts = {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: redir,
      }),
    };
  }
  const res = await fetchImpl(url, opts);
  if (!res.ok) {
    throw new HttpError(502, "oauth_exchange", "Token exchange failed. Connection stays disconnected.");
  }
  const body = await res.json().catch(() => ({}));
  if (source === "slack" && body.ok === false) {
    throw new HttpError(502, "oauth_exchange", body.error || "Slack OAuth failed.");
  }
  return {
    access: body.access_token || body.accessToken || "",
    refresh: body.refresh_token || "",
    expires: body.expires_in ? Date.now() + Number(body.expires_in) * 1000 : 0,
    account: body.team?.name || body.workspace_name || body.email || "",
  };
}

export async function storeTokens(teamId, source, tokens) {
  const secretEnc = encryptSecret(JSON.stringify({
    access: tokens.access,
    refresh: tokens.refresh,
    expires: tokens.expires,
  }));
  await prisma.connector.updateMany({
    where: { teamId, source },
    data: {
      secretEnc,
      status: "connected",
      mode: liveSource(source) ? "live" : "demo",
      account: tokens.account || "",
      lastError: "",
    },
  });
}

export { SCOPES };
