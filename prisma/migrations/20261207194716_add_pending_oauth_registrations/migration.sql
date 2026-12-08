-- CreateTable
CREATE TABLE "pending_oauth_registrations" (
    "id" UUID NOT NULL,
    "provider" "OAuthProvider" NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "firstName" TEXT,
    "lastName" TEXT,
    "avatarUrl" TEXT,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pending_oauth_registrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "pending_oauth_registrations_tokenHash_key" ON "pending_oauth_registrations"("tokenHash");

-- CreateIndex
CREATE INDEX "pending_oauth_registrations_expiresAt_idx" ON "pending_oauth_registrations"("expiresAt");

-- CreateIndex
CREATE INDEX "pending_oauth_registrations_email_idx" ON "pending_oauth_registrations"("email");

-- CreateIndex
CREATE UNIQUE INDEX "pending_oauth_registrations_provider_providerAccountId_key" ON "pending_oauth_registrations"("provider", "providerAccountId");
