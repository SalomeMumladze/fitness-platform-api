-- CreateTable
CREATE TABLE "translation_cache" (
    "id" UUID NOT NULL,
    "sourceHash" TEXT NOT NULL,
    "sourceText" TEXT NOT NULL,
    "translatedText" TEXT NOT NULL,
    "sourceLanguage" "Language" NOT NULL,
    "targetLanguage" "Language" NOT NULL,
    "provider" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "translation_cache_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "translation_cache_sourceHash_sourceLanguage_targetLanguage_key" ON "translation_cache"("sourceHash", "sourceLanguage", "targetLanguage");
