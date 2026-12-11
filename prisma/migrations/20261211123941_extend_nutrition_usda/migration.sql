/*
  Warnings:

  - A unique constraint covering the columns `[usdaId]` on the table `nutrients` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "FoodDataType" AS ENUM ('FOUNDATION', 'SR_LEGACY', 'SURVEY', 'BRANDED', 'CUSTOM', 'OTHER');

-- AlterEnum
ALTER TYPE "FoodPreparation" ADD VALUE 'UNKNOWN';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NutrientGroup" ADD VALUE 'AMINO_ACID';
ALTER TYPE "NutrientGroup" ADD VALUE 'FATTY_ACID';
ALTER TYPE "NutrientGroup" ADD VALUE 'CARBOHYDRATE';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NutrientUnit" ADD VALUE 'IU';
ALTER TYPE "NutrientUnit" ADD VALUE 'MCG_RE';
ALTER TYPE "NutrientUnit" ADD VALUE 'MG_ATE';
ALTER TYPE "NutrientUnit" ADD VALUE 'MG_GAE';
ALTER TYPE "NutrientUnit" ADD VALUE 'UMOL_TE';
ALTER TYPE "NutrientUnit" ADD VALUE 'PH';
ALTER TYPE "NutrientUnit" ADD VALUE 'SP_GR';
ALTER TYPE "NutrientUnit" ADD VALUE 'OTHER';

-- AlterTable
ALTER TABLE "food_categories" ADD COLUMN     "icon" TEXT;

-- AlterTable
ALTER TABLE "food_translations" ADD COLUMN     "ingredients" TEXT;

-- AlterTable
ALTER TABLE "foods" ADD COLUMN     "dataType" "FoodDataType" NOT NULL DEFAULT 'OTHER',
ADD COLUMN     "discontinuedAt" TIMESTAMP(3),
ADD COLUMN     "marketCountry" TEXT,
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ALTER COLUMN "preparation" SET DEFAULT 'UNKNOWN';

-- AlterTable
ALTER TABLE "nutrients" ADD COLUMN     "originalUnit" TEXT,
ADD COLUMN     "usdaId" INTEGER,
ADD COLUMN     "usdaNumber" TEXT;

-- CreateIndex
CREATE INDEX "foods_source_dataType_idx" ON "foods"("source", "dataType");

-- CreateIndex
CREATE UNIQUE INDEX "nutrients_usdaId_key" ON "nutrients"("usdaId");
