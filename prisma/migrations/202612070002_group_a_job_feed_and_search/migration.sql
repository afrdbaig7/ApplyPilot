-- Group A: Search-ready Job fields, generated tsvector + GIN index, JobSource registry, IngestRun logs, and SavedSearch
ALTER TABLE "Job"
  ADD COLUMN IF NOT EXISTS "companySlug" TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS "country" TEXT NOT NULL DEFAULT 'Global',
  ADD COLUMN IF NOT EXISTS "remote" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "seniority" TEXT NOT NULL DEFAULT 'mid',
  ADD COLUMN IF NOT EXISTS "isFresher" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "employmentType" TEXT NOT NULL DEFAULT 'full-time',
  ADD COLUMN IF NOT EXISTS "postedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "skills" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "descriptionHtml" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Job"
  ADD COLUMN IF NOT EXISTS "searchVector" tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce("title", '')), 'A') ||
    setweight(to_tsvector('english', coalesce("company", '')), 'B') ||
    setweight(to_tsvector('english', coalesce("location", '')), 'C') ||
    setweight(to_tsvector('english', coalesce("description", '')), 'D')
  ) STORED;

CREATE INDEX IF NOT EXISTS "Job_searchVector_idx" ON "Job" USING GIN ("searchVector");
CREATE INDEX IF NOT EXISTS "Job_closedAt_postedAt_idx" ON "Job"("closedAt", "postedAt");
CREATE INDEX IF NOT EXISTS "Job_country_closedAt_idx" ON "Job"("country", "closedAt");
CREATE INDEX IF NOT EXISTS "Job_companySlug_closedAt_idx" ON "Job"("companySlug", "closedAt");

CREATE TABLE IF NOT EXISTS "JobSource" (
    "id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" TEXT NOT NULL DEFAULT 'Global',
    "active" BOOLEAN NOT NULL DEFAULT true,
    "consecutiveFailures" INTEGER NOT NULL DEFAULT 0,
    "lastOkAt" TIMESTAMP(3),
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JobSource_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "JobSource_source_slug_key" ON "JobSource"("source", "slug");
CREATE INDEX IF NOT EXISTS "JobSource_active_idx" ON "JobSource"("active");

CREATE TABLE IF NOT EXISTS "IngestRun" (
    "id" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),
    "sourceSlug" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT '',
    "fetched" INTEGER NOT NULL DEFAULT 0,
    "upserted" INTEGER NOT NULL DEFAULT 0,
    "closed" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,

    CONSTRAINT "IngestRun_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "IngestRun_sourceSlug_startedAt_idx" ON "IngestRun"("sourceSlug", "startedAt");
CREATE INDEX IF NOT EXISTS "IngestRun_startedAt_idx" ON "IngestRun"("startedAt");

CREATE TABLE IF NOT EXISTS "SavedSearch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "query" TEXT NOT NULL DEFAULT '',
    "country" TEXT NOT NULL DEFAULT '',
    "remote" BOOLEAN NOT NULL DEFAULT false,
    "fresher" BOOLEAN NOT NULL DEFAULT false,
    "frequency" TEXT NOT NULL DEFAULT 'weekly',
    "unsubToken" TEXT NOT NULL,
    "lastSentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SavedSearch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SavedSearch_unsubToken_key" ON "SavedSearch"("unsubToken");
CREATE INDEX IF NOT EXISTS "SavedSearch_userId_idx" ON "SavedSearch"("userId");
CREATE INDEX IF NOT EXISTS "SavedSearch_frequency_lastSentAt_idx" ON "SavedSearch"("frequency", "lastSentAt");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'SavedSearch_userId_fkey'
  ) THEN
    ALTER TABLE "SavedSearch"
      ADD CONSTRAINT "SavedSearch_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
