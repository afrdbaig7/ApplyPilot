-- Drop removed Word original-design storage columns
ALTER TABLE "Resume"
DROP COLUMN IF EXISTS "originalDocx",
DROP COLUMN IF EXISTS "originalName";

-- Deduplicate webhook events across billing providers
CREATE TABLE "BillingEvent" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "BillingEvent_createdAt_idx" ON "BillingEvent"("createdAt");
CREATE INDEX "Subscription_externalId_idx" ON "Subscription"("externalId");
