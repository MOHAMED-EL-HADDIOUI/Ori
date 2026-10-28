import "../lib/loadEnv.js";
import { PrismaClient } from "@prisma/client";
import { randomBytes, scryptSync } from "node:crypto";
import { docs, people, team as teamMeta } from "../corpus.js";
import { HELP_ARTICLES } from "../lib/helpCorpus.js";

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = scryptSync(password, salt, 32).toString("hex");
  return `${salt}:${key}`;
}

function redact(text) {
  return String(text || "")
    .replace(/\b(wifi|wi-fi).{0,40}(password|passwd).{0,20}[:\s]+\S+/gi, "[redacted:wifi]")
    .replace(/\b(door\s*code).{0,20}[:\s]+\S+/gi, "[redacted:door]");
}

async function main() {
  if (String(process.env.DEMO_MODE || "true") === "false") {
    console.log("Demo seed skipped because DEMO_MODE=false.");
    return;
  }
  const team = await prisma.team.upsert({
    where: { slug: "northwind-labs" },
    update: { name: teamMeta.name, industry: teamMeta.industry, workspace: teamMeta.workspace, setupStep: 4, setupDone: true },
    create: {
      slug: "northwind-labs",
      name: teamMeta.name,
      industry: teamMeta.industry,
      workspace: teamMeta.workspace,
      setupStep: 4,
      setupDone: true,
    },
  });

  const users = [];
  for (const p of people) {
    const email = p.email.toLowerCase();
    const user = await prisma.user.upsert({
      where: { email },
      update: { name: p.name, slack: p.slack },
      create: {
        email,
        name: p.name,
        slack: p.slack,
        passwordHash: hashPassword("ori-demo-14"),
      },
    });
    users.push(user);
    const role = p.name.startsWith("Maya") ? "owner" : p.name.startsWith("Jules") ? "admin" : "member";
    await prisma.membership.upsert({
      where: { teamId_userId: { teamId: team.id, userId: user.id } },
      update: { role, status: "active" },
      create: { teamId: team.id, userId: user.id, role, status: "active" },
    });
  }

  await prisma.user.updateMany({ where: { email: "maya@northwindlabs.com" }, data: { platformAdmin: true } });

  for (const source of ["drive", "notion", "slack"]) {
    const count = docs.filter((d) => d.source === source).length;
    await prisma.connector.upsert({
      where: { teamId_source: { teamId: team.id, source } },
      update: {
        status: "connected",
        mode: "demo",
        items: count,
        lastSyncAt: new Date(),
        account: source === "drive" ? "docs@northwindlabs.com" : source === "notion" ? "Northwind Labs workspace" : "northwind-labs",
      },
      create: {
        teamId: team.id,
        source,
        status: "connected",
        mode: "demo",
        items: count,
        lastSyncAt: new Date(),
        account: source === "drive" ? "docs@northwindlabs.com" : source === "notion" ? "Northwind Labs workspace" : "northwind-labs",
      },
    });
  }

  for (const d of docs) {
    const body = redact(d.body);
    await prisma.document.upsert({
      where: { id: d.id },
      update: {
        teamId: team.id,
        source: d.source,
        externalId: d.id,
        type: d.type,
        title: d.title,
        path: d.path,
        url: d.url,
        owner: d.owner,
        snippet: redact(d.snippet),
        body,
        tags: d.tags.join(","),
        createdOn: d.updated,
        updatedOn: d.updated,
        deleted: false,
      },
      create: {
        id: d.id,
        teamId: team.id,
        source: d.source,
        externalId: d.id,
        type: d.type,
        title: d.title,
        path: d.path,
        url: d.url,
        owner: d.owner,
        snippet: redact(d.snippet),
        body,
        tags: d.tags.join(","),
        createdOn: d.updated,
        updatedOn: d.updated,
      },
    });
  }

  await prisma.subscription.upsert({
    where: { teamId: team.id },
    update: { seats: people.length, status: "trial" },
    create: { teamId: team.id, seats: people.length, status: "trial", annual: false },
  });

  await prisma.plan.upsert({
    where: { code: "ori-team" },
    update: {},
    create: {
      code: "ori-team",
      name: "Ori Team",
      monthlyPriceCents: 1200,
      annualPriceCents: 11520,
      minSeats: 5,
      maxSeats: 30,
      trialDays: 14,
      features: JSON.stringify(["Google Drive, Notion, and Slack connectors", "Cited answers", "Slack preview", "Admin query log"]),
    },
  });

  await prisma.workspaceSetting.upsert({
    where: { teamId: team.id },
    update: {},
    create: { teamId: team.id, inviteExpiryDays: 7, seatLimit: 30, syncIntervalM: 0, aiEnabled: true, supportEnabled: true },
  });

  for (const article of HELP_ARTICLES) {
    const existing = await prisma.helpArticle.findUnique({ where: { slug: article.id } });
    const row = existing
      ? existing
      : await prisma.helpArticle.create({
          data: { slug: article.id, category: "Getting started", title: article.title, body: article.body, published: true },
        });
    if (!existing) {
      await prisma.helpArticleRevision.create({
        data: { articleId: row.id, version: 1, title: row.title, body: row.body, category: row.category, authorId: users[0]?.id },
      });
    }
  }

  for (const [key, value] of Object.entries({
    supportEnabled: "true",
    platformName: "Ori",
    aiProviderEnabled: "true",
  })) {
    await prisma.platformSetting.upsert({ where: { key }, update: {}, create: { key, value, updatedBy: "seed" } });
  }

  await prisma.searchConfig.upsert({
    where: { teamId: team.id },
    update: {},
    create: { teamId: team.id },
  });

  const { DEFAULT_RULES } = await import("../lib/redact.js");
  for (const rule of DEFAULT_RULES) {
    await prisma.sensitiveRule.upsert({
      where: { label: rule.label },
      update: { pattern: rule.pattern, active: true },
      create: { label: rule.label, pattern: rule.pattern, active: true },
    });
  }

  console.log(`seeded team ${team.slug} users=${users.length} docs=${docs.length}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
