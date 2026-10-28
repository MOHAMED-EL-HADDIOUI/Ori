ALTER TABLE "Team" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active';
ALTER TABLE "Team" ADD COLUMN "archivedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'active';
ALTER TABLE "User" ADD COLUMN "platformAdmin" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "lastLoginAt" DATETIME;
ALTER TABLE "Session" ADD COLUMN "revokedAt" DATETIME;
ALTER TABLE "Subscription" ADD COLUMN "planCode" TEXT NOT NULL DEFAULT 'ori-team';

CREATE TABLE "SyncJob" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "teamId" TEXT NOT NULL,
  "connectorId" TEXT NOT NULL,
  "operation" TEXT NOT NULL DEFAULT 'sync',
  "status" TEXT NOT NULL DEFAULT 'queued',
  "progress" INTEGER NOT NULL DEFAULT 0,
  "retryCount" INTEGER NOT NULL DEFAULT 0,
  "maxRetries" INTEGER NOT NULL DEFAULT 3,
  "nextRetryAt" DATETIME,
  "checkpoint" TEXT NOT NULL DEFAULT '',
  "imported" INTEGER NOT NULL DEFAULT 0,
  "updated" INTEGER NOT NULL DEFAULT 0,
  "skipped" INTEGER NOT NULL DEFAULT 0,
  "deleted" INTEGER NOT NULL DEFAULT 0,
  "error" TEXT NOT NULL DEFAULT '',
  "startedAt" DATETIME,
  "finishedAt" DATETIME,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SyncJob_connectorId_fkey" FOREIGN KEY ("connectorId") REFERENCES "Connector" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "Plan" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "monthlyPriceCents" INTEGER NOT NULL,
  "annualPriceCents" INTEGER NOT NULL,
  "minSeats" INTEGER NOT NULL DEFAULT 5,
  "maxSeats" INTEGER NOT NULL DEFAULT 30,
  "trialDays" INTEGER NOT NULL DEFAULT 14,
  "features" TEXT NOT NULL DEFAULT '[]',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "WorkspaceSetting" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "teamId" TEXT NOT NULL,
  "inviteExpiryDays" INTEGER NOT NULL DEFAULT 7,
  "seatLimit" INTEGER NOT NULL DEFAULT 30,
  "syncIntervalM" INTEGER NOT NULL DEFAULT 0,
  "aiEnabled" BOOLEAN NOT NULL DEFAULT true,
  "supportEnabled" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "WorkspaceSetting_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "HelpArticle" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "slug" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'General',
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "version" INTEGER NOT NULL DEFAULT 1,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "HelpArticleRevision" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "articleId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "authorId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HelpArticleRevision_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "HelpArticle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "PlatformSetting" (
  "key" TEXT NOT NULL PRIMARY KEY,
  "value" TEXT NOT NULL,
  "updatedAt" DATETIME NOT NULL,
  "updatedBy" TEXT NOT NULL DEFAULT ''
);

CREATE TABLE "AiRequest" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "teamId" TEXT,
  "surface" TEXT NOT NULL,
  "provider" TEXT NOT NULL DEFAULT '',
  "model" TEXT NOT NULL DEFAULT '',
  "latencyMs" INTEGER NOT NULL DEFAULT 0,
  "inputTokens" INTEGER NOT NULL DEFAULT 0,
  "outputTokens" INTEGER NOT NULL DEFAULT 0,
  "estimatedCostCents" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'success',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE INDEX "SyncJob_teamId_status_createdAt_idx" ON "SyncJob"("teamId", "status", "createdAt");
CREATE INDEX "SyncJob_connectorId_status_idx" ON "SyncJob"("connectorId", "status");
CREATE UNIQUE INDEX "Plan_code_key" ON "Plan"("code");
CREATE UNIQUE INDEX "WorkspaceSetting_teamId_key" ON "WorkspaceSetting"("teamId");
CREATE UNIQUE INDEX "HelpArticle_slug_key" ON "HelpArticle"("slug");
CREATE INDEX "HelpArticle_published_category_updatedAt_idx" ON "HelpArticle"("published", "category", "updatedAt");
CREATE UNIQUE INDEX "HelpArticleRevision_articleId_version_key" ON "HelpArticleRevision"("articleId", "version");
CREATE INDEX "HelpArticleRevision_articleId_createdAt_idx" ON "HelpArticleRevision"("articleId", "createdAt");
CREATE INDEX "AiRequest_teamId_createdAt_idx" ON "AiRequest"("teamId", "createdAt");
CREATE INDEX "AiRequest_surface_status_createdAt_idx" ON "AiRequest"("surface", "status", "createdAt");
