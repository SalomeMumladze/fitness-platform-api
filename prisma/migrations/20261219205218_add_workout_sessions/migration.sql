-- CreateEnum
CREATE TYPE "WorkoutSessionStatus" AS ENUM ('IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "workout_sessions" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "routineId" UUID,
    "name" VARCHAR(100) NOT NULL,
    "routineName" VARCHAR(100),
    "notes" TEXT,
    "status" "WorkoutSessionStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "durationSeconds" INTEGER,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_session_exercises" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "exerciseId" UUID,
    "exerciseName" TEXT NOT NULL,
    "exerciseSlug" TEXT NOT NULL,
    "trackingType" "ExerciseTrackingType" NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "restSeconds" INTEGER NOT NULL DEFAULT 90,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_session_exercises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workout_session_sets" (
    "id" UUID NOT NULL,
    "sessionExerciseId" UUID NOT NULL,
    "sortOrder" INTEGER NOT NULL,
    "type" "WorkoutSetType" NOT NULL DEFAULT 'NORMAL',
    "plannedWeight" DECIMAL(8,3),
    "plannedReps" INTEGER,
    "plannedMaxReps" INTEGER,
    "plannedDurationSeconds" INTEGER,
    "plannedDistanceMeters" DECIMAL(12,3),
    "weight" DECIMAL(8,3),
    "reps" INTEGER,
    "durationSeconds" INTEGER,
    "distanceMeters" DECIMAL(12,3),
    "isCompleted" BOOLEAN NOT NULL DEFAULT false,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workout_session_sets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "workout_sessions_userId_status_deletedAt_completedAt_idx" ON "workout_sessions"("userId", "status", "deletedAt", "completedAt");

-- CreateIndex
CREATE INDEX "workout_sessions_userId_startedAt_idx" ON "workout_sessions"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "workout_sessions_routineId_idx" ON "workout_sessions"("routineId");

-- CreateIndex
CREATE INDEX "workout_session_exercises_exerciseId_sessionId_idx" ON "workout_session_exercises"("exerciseId", "sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "workout_session_exercises_sessionId_sortOrder_key" ON "workout_session_exercises"("sessionId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "workout_session_sets_sessionExerciseId_sortOrder_key" ON "workout_session_sets"("sessionExerciseId", "sortOrder");

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_sessions" ADD CONSTRAINT "workout_sessions_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "workout_routines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_session_exercises" ADD CONSTRAINT "workout_session_exercises_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "workout_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_session_exercises" ADD CONSTRAINT "workout_session_exercises_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "exercises"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workout_session_sets" ADD CONSTRAINT "workout_session_sets_sessionExerciseId_fkey" FOREIGN KEY ("sessionExerciseId") REFERENCES "workout_session_exercises"("id") ON DELETE CASCADE ON UPDATE CASCADE;
