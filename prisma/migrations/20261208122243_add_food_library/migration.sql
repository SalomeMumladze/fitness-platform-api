-- CreateEnum
CREATE TYPE "AllergenPresence" AS ENUM ('CONTAINS', 'MAY_CONTAIN', 'FREE_FROM', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "FoodPreparation" AS ENUM ('RAW', 'BOILED', 'STEAMED', 'GRILLED', 'BAKED', 'FRIED', 'DRIED', 'PROCESSED', 'OTHER');

-- CreateEnum
CREATE TYPE "NutrientGroup" AS ENUM ('ENERGY', 'MACRONUTRIENT', 'VITAMIN', 'MINERAL', 'OTHER');

-- CreateEnum
CREATE TYPE "NutrientUnit" AS ENUM ('KCAL', 'KJ', 'G', 'MG', 'MCG');

-- CreateEnum
CREATE TYPE "FoodSource" AS ENUM ('USDA', 'OPEN_FOOD_FACTS', 'CUSTOM', 'VERIFIED_RECIPE');

-- CreateTable
CREATE TABLE "allergen_translations" (
    "id" UUID NOT NULL,
    "allergenId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "allergen_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "allergens" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "allergens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_category_translations" (
    "id" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "food_category_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_allergens" (
    "id" UUID NOT NULL,
    "foodId" UUID NOT NULL,
    "allergenId" UUID NOT NULL,
    "presence" "AllergenPresence" NOT NULL DEFAULT 'UNKNOWN',

    CONSTRAINT "food_allergens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_categories" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "food_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_nutrients" (
    "id" UUID NOT NULL,
    "foodId" UUID NOT NULL,
    "nutrientId" UUID NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "food_nutrients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_serving_translations" (
    "id" UUID NOT NULL,
    "servingId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "food_serving_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_servings" (
    "id" UUID NOT NULL,
    "foodId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "grams" DOUBLE PRECISION NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "food_servings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "food_translations" (
    "id" UUID NOT NULL,
    "foodId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "food_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "foods" (
    "id" UUID NOT NULL,
    "categoryId" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "imageUrl" TEXT,
    "brand" TEXT,
    "barcode" TEXT,
    "preparation" "FoodPreparation" NOT NULL DEFAULT 'RAW',
    "calories" DOUBLE PRECISION,
    "protein" DOUBLE PRECISION,
    "carbohydrates" DOUBLE PRECISION,
    "fat" DOUBLE PRECISION,
    "fiber" DOUBLE PRECISION,
    "sugar" DOUBLE PRECISION,
    "source" "FoodSource" NOT NULL,
    "externalId" TEXT,
    "sourceUrl" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "foods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrient_translations" (
    "id" UUID NOT NULL,
    "nutrientId" UUID NOT NULL,
    "language" "Language" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "nutrient_translations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrients" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "group" "NutrientGroup" NOT NULL,
    "unit" "NutrientUnit" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "nutrients_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "allergen_translations_allergenId_language_key" ON "allergen_translations"("allergenId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "allergens_code_key" ON "allergens"("code");

-- CreateIndex
CREATE INDEX "food_category_translations_language_name_idx" ON "food_category_translations"("language", "name");

-- CreateIndex
CREATE UNIQUE INDEX "food_category_translations_categoryId_language_key" ON "food_category_translations"("categoryId", "language");

-- CreateIndex
CREATE INDEX "food_allergens_allergenId_idx" ON "food_allergens"("allergenId");

-- CreateIndex
CREATE UNIQUE INDEX "food_allergens_foodId_allergenId_key" ON "food_allergens"("foodId", "allergenId");

-- CreateIndex
CREATE UNIQUE INDEX "food_categories_slug_key" ON "food_categories"("slug");

-- CreateIndex
CREATE INDEX "food_nutrients_nutrientId_idx" ON "food_nutrients"("nutrientId");

-- CreateIndex
CREATE UNIQUE INDEX "food_nutrients_foodId_nutrientId_key" ON "food_nutrients"("foodId", "nutrientId");

-- CreateIndex
CREATE UNIQUE INDEX "food_serving_translations_servingId_language_key" ON "food_serving_translations"("servingId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "food_servings_foodId_code_key" ON "food_servings"("foodId", "code");

-- CreateIndex
CREATE INDEX "food_translations_language_name_idx" ON "food_translations"("language", "name");

-- CreateIndex
CREATE UNIQUE INDEX "food_translations_foodId_language_key" ON "food_translations"("foodId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "foods_slug_key" ON "foods"("slug");

-- CreateIndex
CREATE INDEX "foods_categoryId_idx" ON "foods"("categoryId");

-- CreateIndex
CREATE INDEX "foods_barcode_idx" ON "foods"("barcode");

-- CreateIndex
CREATE INDEX "foods_calories_idx" ON "foods"("calories");

-- CreateIndex
CREATE INDEX "foods_protein_idx" ON "foods"("protein");

-- CreateIndex
CREATE INDEX "foods_isActive_categoryId_idx" ON "foods"("isActive", "categoryId");

-- CreateIndex
CREATE UNIQUE INDEX "foods_source_externalId_key" ON "foods"("source", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "nutrient_translations_nutrientId_language_key" ON "nutrient_translations"("nutrientId", "language");

-- CreateIndex
CREATE UNIQUE INDEX "nutrients_code_key" ON "nutrients"("code");

-- CreateIndex
CREATE INDEX "nutrients_group_idx" ON "nutrients"("group");

-- AddForeignKey
ALTER TABLE "allergen_translations" ADD CONSTRAINT "allergen_translations_allergenId_fkey" FOREIGN KEY ("allergenId") REFERENCES "allergens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_category_translations" ADD CONSTRAINT "food_category_translations_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "food_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_allergens" ADD CONSTRAINT "food_allergens_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_allergens" ADD CONSTRAINT "food_allergens_allergenId_fkey" FOREIGN KEY ("allergenId") REFERENCES "allergens"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_nutrients" ADD CONSTRAINT "food_nutrients_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_nutrients" ADD CONSTRAINT "food_nutrients_nutrientId_fkey" FOREIGN KEY ("nutrientId") REFERENCES "nutrients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_serving_translations" ADD CONSTRAINT "food_serving_translations_servingId_fkey" FOREIGN KEY ("servingId") REFERENCES "food_servings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_servings" ADD CONSTRAINT "food_servings_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "food_translations" ADD CONSTRAINT "food_translations_foodId_fkey" FOREIGN KEY ("foodId") REFERENCES "foods"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "foods" ADD CONSTRAINT "foods_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "food_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrient_translations" ADD CONSTRAINT "nutrient_translations_nutrientId_fkey" FOREIGN KEY ("nutrientId") REFERENCES "nutrients"("id") ON DELETE CASCADE ON UPDATE CASCADE;
