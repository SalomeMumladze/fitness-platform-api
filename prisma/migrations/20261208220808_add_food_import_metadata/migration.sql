-- CreateEnum
CREATE TYPE "FoodImageSource" AS ENUM ('UPLOAD', 'OPEN_FOOD_FACTS', 'WIKIMEDIA');

-- AlterTable
ALTER TABLE "foods" ADD COLUMN     "imageAttribution" TEXT,
ADD COLUMN     "imageLicense" TEXT,
ADD COLUMN     "imageSource" "FoodImageSource",
ADD COLUMN     "imageSourceUrl" TEXT,
ADD COLUMN     "importedAt" TIMESTAMP(3),
ADD COLUMN     "sourceUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "thumbnailUrl" TEXT;
-- CreateEnum
CREATE TYPE "public"."TranslationSource" AS ENUM ('ORIGINAL', 'AUTOMATIC', 'MANUAL');

-- CreateEnum
CREATE TYPE "public"."TranslationStatus" AS ENUM ('PENDING', 'TRANSLATED', 'VERIFIED', 'FAILED');

-- AlterEnum
ALTER TYPE "public"."FoodSource" ADD VALUE 'GEORGIAN';

-- AlterTable
ALTER TABLE "public"."food_translations" ADD COLUMN     "source" "public"."TranslationSource" NOT NULL DEFAULT 'ORIGINAL',
ADD COLUMN     "status" "public"."TranslationStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "translatedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "food_translations_language_status_idx" ON "public"."food_translations"("language" ASC, "status" ASC);

