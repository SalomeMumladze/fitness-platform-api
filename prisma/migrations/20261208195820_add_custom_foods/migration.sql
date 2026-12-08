-- AlterTable
ALTER TABLE "foods" ADD COLUMN     "ownerId" UUID;

-- CreateIndex
CREATE INDEX "foods_ownerId_isActive_idx" ON "foods"("ownerId", "isActive");

-- AddForeignKey
ALTER TABLE "foods" ADD CONSTRAINT "foods_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
