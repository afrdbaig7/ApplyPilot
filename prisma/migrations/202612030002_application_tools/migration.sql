-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "checkedAt" TIMESTAMP(3),
ADD COLUMN     "followUp" TEXT,
ADD COLUMN     "letter" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "listingState" TEXT NOT NULL DEFAULT 'Unchecked';

-- AlterTable
ALTER TABLE "Resume" ADD COLUMN     "template" TEXT NOT NULL DEFAULT 'Classic';

-- CreateTable
CREATE TABLE "StageEvent" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "stage" TEXT NOT NULL,
    "resumeId" TEXT,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StageEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeDraft" (
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "ResumeDraft_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "Achievement" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "statement" TEXT NOT NULL,

    CONSTRAINT "Achievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PracticeAnswer" (
    "applicationId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "feedback" TEXT NOT NULL,

    CONSTRAINT "PracticeAnswer_pkey" PRIMARY KEY ("applicationId","question")
);

-- CreateIndex
CREATE INDEX "StageEvent_applicationId_at_idx" ON "StageEvent"("applicationId", "at");

-- CreateIndex
CREATE UNIQUE INDEX "Achievement_userId_statement_key" ON "Achievement"("userId", "statement");

-- AddForeignKey
ALTER TABLE "StageEvent" ADD CONSTRAINT "StageEvent_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeDraft" ADD CONSTRAINT "ResumeDraft_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Achievement" ADD CONSTRAINT "Achievement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PracticeAnswer" ADD CONSTRAINT "PracticeAnswer_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Existing rows establish the first known stage at migration time.
INSERT INTO "StageEvent" (id, "applicationId", stage, "resumeId")
SELECT gen_random_uuid()::text, id, status, "resumeId" FROM "Application";

CREATE FUNCTION record_application_stage() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO "StageEvent" (id, "applicationId", stage, "resumeId")
    VALUES (gen_random_uuid()::text, NEW.id, NEW.status, NEW."resumeId");
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER application_stage_history AFTER INSERT OR UPDATE OF status ON "Application"
FOR EACH ROW EXECUTE FUNCTION record_application_stage();
