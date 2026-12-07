-- Group C: User model consent timestamp + versioned TailorCache prompt tracking
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "modelConsentAt" TIMESTAMP(3);

ALTER TABLE "TailorCache"
  ADD COLUMN IF NOT EXISTS "promptVersion" TEXT NOT NULL DEFAULT 'tailor.v1';
