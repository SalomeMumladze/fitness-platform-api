-- CreateEnum
CREATE TYPE "BiologicalSex" AS ENUM ('MALE', 'FEMALE', 'UNDISCLOSED');

-- CreateEnum
CREATE TYPE "MeasurementSystem" AS ENUM ('METRIC', 'IMPERIAL');

-- CreateEnum
CREATE TYPE "FitnessGoal" AS ENUM ('LOSE_WEIGHT', 'GAIN_WEIGHT', 'MAINTAIN_WEIGHT', 'BUILD_MUSCLE', 'BODY_RECOMPOSITION', 'IMPROVE_FITNESS', 'HEALTHY_LIFESTYLE');

-- CreateEnum
CREATE TYPE "ActivityLevel" AS ENUM ('SEDENTARY', 'LIGHTLY_ACTIVE', 'MODERATELY_ACTIVE', 'VERY_ACTIVE', 'EXTRA_ACTIVE');

-- CreateEnum
CREATE TYPE "FitnessExperience" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- CreateEnum
CREATE TYPE "WorkoutLocation" AS ENUM ('HOME', 'GYM', 'OUTDOORS');

-- CreateEnum
CREATE TYPE "DietType" AS ENUM ('BALANCED', 'VEGETARIAN', 'VEGAN', 'PESCATARIAN', 'MEDITERRANEAN', 'KETO', 'OTHER');

-- CreateEnum
CREATE TYPE "HealthAnswer" AS ENUM ('YES', 'NO', 'UNDISCLOSED');

-- CreateEnum
CREATE TYPE "Weekday" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "onboardingCompletedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "health_profiles" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "hasLimitations" "HealthAnswer" NOT NULL,
    "limitations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sleepHours" DOUBLE PRECISION,
    "waterIntakeLiters" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "health_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrition_preferences" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "wantsNutritionPlan" BOOLEAN NOT NULL,
    "dietType" "DietType",
    "mealsPerDay" INTEGER,
    "allergies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "intolerances" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "dislikedFoods" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nutrition_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nutrition_targets" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "bmr" DOUBLE PRECISION NOT NULL,
    "tdee" DOUBLE PRECISION NOT NULL,
    "dailyCalories" INTEGER NOT NULL,
    "proteinGrams" DOUBLE PRECISION NOT NULL,
    "carbsGrams" DOUBLE PRECISION NOT NULL,
    "fatsGrams" DOUBLE PRECISION NOT NULL,
    "waterTargetLiters" DOUBLE PRECISION,
    "calculatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nutrition_targets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "dateOfBirth" DATE NOT NULL,
    "biologicalSex" "BiologicalSex" NOT NULL,
    "measurementSystem" "MeasurementSystem" NOT NULL DEFAULT 'METRIC',
    "heightCm" DOUBLE PRECISION NOT NULL,
    "weightKg" DOUBLE PRECISION NOT NULL,
    "bodyFatPercentage" DOUBLE PRECISION,
    "goal" "FitnessGoal" NOT NULL,
    "targetWeightKg" DOUBLE PRECISION,
    "targetDate" DATE,
    "focusAreas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "activityLevel" "ActivityLevel" NOT NULL,
    "dailySteps" INTEGER,
    "currentWorkoutsPerWeek" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_preferences" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "wantsWorkoutPlan" BOOLEAN NOT NULL,
    "experience" "FitnessExperience",
    "preferredTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "location" "WorkoutLocation",
    "daysPerWeek" INTEGER,
    "durationMinutes" INTEGER,
    "preferredDays" "Weekday"[] DEFAULT ARRAY[]::"Weekday"[],
    "equipment" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "health_profiles_profileId_key" ON "health_profiles"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_preferences_profileId_key" ON "nutrition_preferences"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "nutrition_targets_profileId_key" ON "nutrition_targets"("profileId");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_userId_key" ON "user_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "workout_preferences_profileId_key" ON "workout_preferences"("profileId");

-- AddForeignKey
ALTER TABLE "health_profiles" ADD CONSTRAINT "health_profiles_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_preferences" ADD CONSTRAINT "nutrition_preferences_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nutrition_targets" ADD CONSTRAINT "nutrition_targets_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_preferences" ADD CONSTRAINT "workout_preferences_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
