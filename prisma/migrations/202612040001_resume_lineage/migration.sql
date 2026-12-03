-- AlterTable
ALTER TABLE "Resume" ADD COLUMN     "sourceVersionId" TEXT,
ADD COLUMN     "tailoredForId" TEXT;

-- CreateIndex
CREATE INDEX "Resume_userId_tailoredForId_idx" ON "Resume"("userId", "tailoredForId");
