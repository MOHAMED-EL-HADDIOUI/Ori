import "./loadEnv.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(new URL(".", import.meta.url)));

export const config = {
  port: Number(process.env.PORT || 3001),
  databaseUrl: process.env.DATABASE_URL || "file:./dev.db",
  sessionSecret: process.env.SESSION_SECRET || "dev-only-session",
  tokenKey: process.env.TOKEN_ENCRYPTION_KEY || "dev-only-token-key",
  demoMode: String(process.env.DEMO_MODE || "true") !== "false",
  corsOrigin: process.env.CORS_ORIGIN || true,
  apiOrigin: process.env.API_ORIGIN || `http://127.0.0.1:${Number(process.env.PORT || 3001)}`,
  appOrigin: process.env.APP_ORIGIN || process.env.CORS_ORIGIN || "http://localhost:5173",
  sessionDays: 14,
  minSeats: 5,
  maxSeats: 30,
  pricePerUser: 12,
  annualDiscount: 0.2,
  trialDays: 14,
  rateLimitAsk: 60,
  root,
  drive: {
    clientId: process.env.GOOGLE_DRIVE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET || "",
  },
  notion: {
    clientId: process.env.NOTION_CLIENT_ID || "",
    clientSecret: process.env.NOTION_CLIENT_SECRET || "",
  },
  slack: {
    clientId: process.env.SLACK_CLIENT_ID || "",
    clientSecret: process.env.SLACK_CLIENT_SECRET || "",
    signingSecret: process.env.SLACK_SIGNING_SECRET || "",
  },
};

export function liveSource(source) {
  if (source === "drive") return Boolean(config.drive.clientId && config.drive.clientSecret);
  if (source === "notion") return Boolean(config.notion.clientId && config.notion.clientSecret);
  if (source === "slack") return Boolean(config.slack.clientId && config.slack.clientSecret);
  return false;
}

export function validateProductionConfig() {
  if (process.env.NODE_ENV !== "production") return;
  const missing = [];
  if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET === "dev-only-session") missing.push("SESSION_SECRET");
  if (!process.env.TOKEN_ENCRYPTION_KEY || process.env.TOKEN_ENCRYPTION_KEY === "dev-only-token-key") missing.push("TOKEN_ENCRYPTION_KEY");
  if (!process.env.CORS_ORIGIN) missing.push("CORS_ORIGIN");
  if (!process.env.APP_ORIGIN) missing.push("APP_ORIGIN");
  if (missing.length) throw new Error(`Missing production configuration: ${missing.join(", ")}`);
}
