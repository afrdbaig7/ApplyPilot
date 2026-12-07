-- Group B: Richer User.extensionProfile, ExtensionToken.expiresAt, and AnswerBank table
ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "extensionProfile" JSONB;

ALTER TABLE "ExtensionToken"
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "AnswerBank" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "normalizedQ" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerBank_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AnswerBank_userId_normalizedQ_key" ON "AnswerBank"("userId", "normalizedQ");
CREATE INDEX IF NOT EXISTS "AnswerBank_userId_idx" ON "AnswerBank"("userId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'AnswerBank_userId_fkey'
  ) THEN
    ALTER TABLE "AnswerBank"
      ADD CONSTRAINT "AnswerBank_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
