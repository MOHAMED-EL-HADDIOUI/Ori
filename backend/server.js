import "./lib/loadEnv.js";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config, validateProductionConfig } from "./lib/config.js";
import { prisma } from "./lib/prisma.js";
import { onError, ok, requestId } from "./lib/respond.js";
import { loadRules } from "./lib/redact.js";
import { csrfGuard, issueCsrf } from "./lib/csrf.js";
import { exchangeCode, readState, storeTokens } from "./lib/oauth.js";
import { audit } from "./lib/auth.js";
import { syncSource } from "./lib/connectors.js";
import authRoutes from "./routes/auth.js";
import askRoutes from "./routes/ask.js";
import workspaceRoutes from "./routes/workspace.js";
import helpRoutes from "./routes/help.js";
import platformRoutes from "./routes/platform.js";

const app = express();
validateProductionConfig();

app.disable("x-powered-by");
app.use(requestId);
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true, limit: "32kb" }));
app.use(cookieParser());
app.use(csrfGuard);
app.get("/api/csrf", (_req, res) => {
  ok(res, { token: issueCsrf(res) });
});
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
  next();
});

app.get("/api/connectors/:id/oauth/callback", async (req, res) => {
  const source = req.params.id;
  const app = String(config.appOrigin || "http://localhost:5173").replace(/\/$/, "");
  const failTo = `${app}/sources?oauth=error`;
  const parsed = readState(req.query.state);
  if (!parsed || parsed.source !== source || parsed.exp < Date.now()) {
    return res.redirect(failTo);
  }
  try {
    const tokens = await exchangeCode(source, String(req.query.code || ""));
    await prisma.connector.upsert({
      where: { teamId_source: { teamId: parsed.teamId, source } },
      update: { status: "connected", mode: "live" },
      create: { teamId: parsed.teamId, source, status: "connected", mode: "live" },
    });
    await storeTokens(parsed.teamId, source, tokens);
    await syncSource(parsed.teamId, source);
    await audit(parsed.teamId, parsed.userId, "connector.oauth", source);
    return res.redirect(`${app}/sources?oauth=ok&source=${encodeURIComponent(source)}`);
  } catch {
    return res.redirect(failTo);
  }
});

app.get("/api/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    ok(res, { ok: true, service: "ori", db: true, demo: config.demoMode });
  } catch {
    ok(res, { ok: true, service: "ori", db: false, demo: config.demoMode });
  }
});

app.use("/api", authRoutes);
app.use("/api", askRoutes);
app.use("/api", helpRoutes);
app.use("/api", workspaceRoutes);
app.use("/api", platformRoutes);

app.use((_req, res) => {
  res.status(404).json({ success: false, data: null, error: { code: "not_found", message: "Unknown endpoint." } });
});
app.use(onError);

await loadRules(prisma);

const server = app.listen(config.port, "0.0.0.0", () => {
  console.log(`ori api on ${config.port}`);
});

function shutdown() {
  server.close(() => prisma.$disconnect().then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 4000);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

export default app;
