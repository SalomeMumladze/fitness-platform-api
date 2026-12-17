-- DropIndex
DROP INDEX "exercises_ownerId_isActive_idx";

-- AlterTable
ALTER TABLE "exercises" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "exercises_ownerId_isActive_deletedAt_idx" ON "exercises"("ownerId", "isActive", "deletedAt");
