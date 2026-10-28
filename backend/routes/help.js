import { Router } from "express";
import { answerHelp } from "../lib/helpAsk.js";
import { prisma } from "../lib/prisma.js";
import { config } from "../lib/config.js";
import { asyncRoute, fail, ok, rateLimit } from "../lib/respond.js";

const r = Router();

r.post(
  "/help/ask",
  rateLimit(config.rateLimitAsk),
  asyncRoute(async (req, res) => {
    const started = Date.now();
    const query = String(req.body?.query || "").trim().slice(0, 280);
    if (!query) return fail(res, 400, "invalid", "Enter a help question.");
    const previous = String(req.body?.previous || "").trim().slice(0, 280);
    const [articles, enabled] = await Promise.all([
      prisma.helpArticle.findMany({ where: { published: true }, orderBy: { updatedAt: "desc" }, take: 100 }),
      prisma.platformSetting.findUnique({ where: { key: "supportEnabled" } }),
    ]);
    if (enabled?.value === "false") return fail(res, 503, "support_unavailable", "Ori Help is currently unavailable.");
    const result = await answerHelp(query, previous, articles.map((article) => ({
      id: article.slug,
      title: article.title,
      body: article.body,
      tags: [article.category, article.slug, article.title],
    })));
    await prisma.aiRequest.create({
      data: {
        surface: "help",
        provider: result.mode === "llm" ? "openai-compatible" : "",
        model: result.mode === "llm" ? (process.env.USER_LLM_MODEL || "default") : "",
        latencyMs: Date.now() - started,
        status: result.mode === "llm" ? "success" : "fallback",
      },
    }).catch(() => {});
    ok(res, result);
  })
);

export default r;
