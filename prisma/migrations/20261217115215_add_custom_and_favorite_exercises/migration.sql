-- DropIndex
DROP INDEX "exercises_isActive_idx";

-- AlterTable
ALTER TABLE "exercises" ADD COLUMN     "ownerId" UUID;

-- CreateTable
CREATE TABLE "favorite_exercises" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "exerciseId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "favorite_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "favorite_exercises_exerciseId_idx" ON "favorite_exercises"("exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "favorite_exercises_userId_exerciseId_key" ON "favorite_exercises"("userId", "exerciseId");

-- CreateIndex
CREATE INDEX "exercises_ownerId_isActive_idx" ON "exercises"("ownerId", "isActive");

-- AddForeignKey
ALTER TABLE "favorite_exercises" ADD CONSTRAINT "favorite_exercises_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "favorite_exercises" ADD CONSTRAINT "favorite_exercises_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
