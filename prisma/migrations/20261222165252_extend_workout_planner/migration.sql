/*
  Warnings:

  - A unique constraint covering the columns `[programEnrollmentId,programWorkoutId]` on the table `planner_tasks` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "PlannerNoteScope" AS ENUM ('DAY', 'WEEK');

-- CreateEnum
CREATE TYPE "PlannerReminderStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'CANCELLED', 'FAILED');

-- CreateEnum
CREATE TYPE "TrainingProgramStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "TrainingProgramEnrollmentStatus" AS ENUM ('ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "TrainingProgramDifficulty" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');

-- AlterEnum
ALTER TYPE "PlannerTaskType" ADD VALUE 'REST_DAY';

-- AlterTable
ALTER TABLE "planner_recurrences" ADD COLUMN     "estimatedDurationMinutes" INTEGER,
ADD COLUMN     "generationStartDate" DATE,
ADD COLUMN     "reminderMinutes" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "scheduledTime" VARCHAR(5),
ADD COLUMN     "timezone" VARCHAR(100);

-- AlterTable
ALTER TABLE "planner_tasks" ADD COLUMN     "estimatedDurationMinutes" INTEGER,
ADD COLUMN     "programEnrollmentId" UUID,
ADD COLUMN     "programWorkoutId" UUID,
ADD COLUMN     "scheduledTime" VARCHAR(5),
ADD COLUMN     "timezone" VARCHAR(100);

-- CreateTable
CREATE TABLE "planner_reminders" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "minutesBefore" INTEGER NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" "PlannerReminderStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sentAt" TIMESTAMP(3),
    "lastAttemptAt" TIMESTAMP(3),
    "lockedUntil" TIMESTAMP(3),
    "lastError" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planner_notes" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "scope" "PlannerNoteScope" NOT NULL,
    "date" DATE NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_notes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planner_settings" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "timezone" VARCHAR(100) NOT NULL DEFAULT 'UTC',
    "defaultWorkoutDuration" INTEGER NOT NULL DEFAULT 60,
    "defaultReminderMinutes" INTEGER[] DEFAULT ARRAY[30]::INTEGER[],
    "remindersEnabled" BOOLEAN NOT NULL DEFAULT true,
    "showMuscleLoad" BOOLEAN NOT NULL DEFAULT true,
    "showInsights" BOOLEAN NOT NULL DEFAULT true,
    "showRecovery" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "planner_readiness" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "date" DATE NOT NULL,
    "energy" INTEGER NOT NULL,
    "sleepQuality" INTEGER NOT NULL,
    "soreness" INTEGER NOT NULL,
    "stress" INTEGER NOT NULL,
    "sleepHours" DOUBLE PRECISION,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_readiness_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_programs" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "difficulty" "TrainingProgramDifficulty" NOT NULL DEFAULT 'BEGINNER',
    "status" "TrainingProgramStatus" NOT NULL DEFAULT 'DRAFT',
    "durationWeeks" INTEGER NOT NULL,
    "goal" "FitnessGoal",
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_programs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_program_phases" (
    "id" UUID NOT NULL,
    "programId" UUID NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "startWeek" INTEGER NOT NULL,
    "endWeek" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isDeload" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_program_phases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_program_workouts" (
    "id" UUID NOT NULL,
    "programId" UUID NOT NULL,
    "phaseId" UUID,
    "routineId" UUID,
    "type" "PlannerTaskType" NOT NULL DEFAULT 'WORKOUT',
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "weekNumber" INTEGER NOT NULL,
    "weekday" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "scheduledTime" VARCHAR(5),
    "estimatedDurationMinutes" INTEGER,
    "reminderMinutes" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_program_workouts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "training_program_enrollments" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "programId" UUID NOT NULL,
    "status" "TrainingProgramEnrollmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "timezone" VARCHAR(100) NOT NULL DEFAULT 'UTC',
    "pausedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "training_program_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "planner_reminders_status_scheduledAt_idx" ON "planner_reminders"("status", "scheduledAt");

-- CreateIndex
CREATE INDEX "planner_reminders_status_lockedUntil_idx" ON "planner_reminders"("status", "lockedUntil");

-- CreateIndex
CREATE UNIQUE INDEX "planner_reminders_taskId_minutesBefore_key" ON "planner_reminders"("taskId", "minutesBefore");

-- CreateIndex
CREATE INDEX "planner_notes_userId_date_idx" ON "planner_notes"("userId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "planner_notes_userId_scope_date_key" ON "planner_notes"("userId", "scope", "date");

-- CreateIndex
CREATE UNIQUE INDEX "planner_settings_userId_key" ON "planner_settings"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "planner_readiness_userId_date_key" ON "planner_readiness"("userId", "date");

-- CreateIndex
CREATE INDEX "training_programs_userId_status_idx" ON "training_programs"("userId", "status");

-- CreateIndex
CREATE INDEX "training_programs_userId_isTemplate_idx" ON "training_programs"("userId", "isTemplate");

-- CreateIndex
CREATE INDEX "training_program_phases_programId_sortOrder_idx" ON "training_program_phases"("programId", "sortOrder");

-- CreateIndex
CREATE INDEX "training_program_workouts_programId_weekNumber_weekday_sort_idx" ON "training_program_workouts"("programId", "weekNumber", "weekday", "sortOrder");

-- CreateIndex
CREATE INDEX "training_program_workouts_phaseId_idx" ON "training_program_workouts"("phaseId");

-- CreateIndex
CREATE INDEX "training_program_workouts_routineId_idx" ON "training_program_workouts"("routineId");

-- CreateIndex
CREATE INDEX "training_program_enrollments_userId_status_idx" ON "training_program_enrollments"("userId", "status");

-- CreateIndex
CREATE INDEX "training_program_enrollments_programId_idx" ON "training_program_enrollments"("programId");

-- CreateIndex
CREATE INDEX "planner_tasks_programWorkoutId_idx" ON "planner_tasks"("programWorkoutId");

-- CreateIndex
CREATE UNIQUE INDEX "planner_tasks_programEnrollmentId_programWorkoutId_key" ON "planner_tasks"("programEnrollmentId", "programWorkoutId");

-- AddForeignKey
ALTER TABLE "planner_tasks" ADD CONSTRAINT "planner_tasks_programEnrollmentId_fkey" FOREIGN KEY ("programEnrollmentId") REFERENCES "training_program_enrollments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_tasks" ADD CONSTRAINT "planner_tasks_programWorkoutId_fkey" FOREIGN KEY ("programWorkoutId") REFERENCES "training_program_workouts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_reminders" ADD CONSTRAINT "planner_reminders_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "planner_tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_notes" ADD CONSTRAINT "planner_notes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_settings" ADD CONSTRAINT "planner_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_readiness" ADD CONSTRAINT "planner_readiness_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_programs" ADD CONSTRAINT "training_programs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_phases" ADD CONSTRAINT "training_program_phases_programId_fkey" FOREIGN KEY ("programId") REFERENCES "training_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_workouts" ADD CONSTRAINT "training_program_workouts_programId_fkey" FOREIGN KEY ("programId") REFERENCES "training_programs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_workouts" ADD CONSTRAINT "training_program_workouts_phaseId_fkey" FOREIGN KEY ("phaseId") REFERENCES "training_program_phases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_workouts" ADD CONSTRAINT "training_program_workouts_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "workout_routines"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_enrollments" ADD CONSTRAINT "training_program_enrollments_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "training_program_enrollments" ADD CONSTRAINT "training_program_enrollments_programId_fkey" FOREIGN KEY ("programId") REFERENCES "training_programs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
