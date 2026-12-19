-- CreateEnum
CREATE TYPE "ExerciseTrackingType" AS ENUM ('WEIGHT_REPS', 'REPS', 'DURATION', 'DISTANCE_DURATION', 'WEIGHT_DURATION', 'WEIGHT_DISTANCE', 'ASSISTED_WEIGHT_REPS', 'WEIGHTED_BODYWEIGHT');

-- CreateEnum
CREATE TYPE "WorkoutSetType" AS ENUM ('NORMAL', 'WARMUP', 'DROP', 'FAILURE');

-- AlterTable
ALTER TABLE "exercises" ADD COLUMN     "trackingType" "ExerciseTrackingType" NOT NULL DEFAULT 'WEIGHT_REPS';

-- CreateTable
CREATE TABLE "workout_routines" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_routines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routine_exercises" (
    "id" UUID NOT NULL,
    "routineId" UUID NOT NULL,
    "exerciseId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "restSeconds" INTEGER NOT NULL DEFAULT 90,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routine_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routine_sets" (
    "id" UUID NOT NULL,
    "routineExerciseId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "type" "WorkoutSetType" NOT NULL DEFAULT 'NORMAL',
    "weight" DECIMAL(8,3),
    "reps" INTEGER,
    "maxReps" INTEGER,
    "durationSeconds" INTEGER,
    "distanceMeters" DECIMAL(12,3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routine_sets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workout_routines_userId_deletedAt_idx" ON "workout_routines"("userId", "deletedAt");

-- CreateIndex
CREATE INDEX "routine_exercises_exerciseId_idx" ON "routine_exercises"("exerciseId");

-- CreateIndex
CREATE UNIQUE INDEX "routine_exercises_routineId_sortOrder_key" ON "routine_exercises"("routineId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "routine_sets_routineExerciseId_sortOrder_key" ON "routine_sets"("routineExerciseId", "sortOrder");

-- AddForeignKey
ALTER TABLE "workout_routines" ADD CONSTRAINT "workout_routines_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routine_exercises" ADD CONSTRAINT "routine_exercises_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "workout_routines"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routine_exercises" ADD CONSTRAINT "routine_exercises_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "exercises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routine_sets" ADD CONSTRAINT "routine_sets_routineExerciseId_fkey" FOREIGN KEY ("routineExerciseId") REFERENCES "routine_exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
