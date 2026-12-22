/*
  Warnings:

  - A unique constraint covering the columns `[recurrenceId,occurrenceDate]` on the table `planner_tasks` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "planner_tasks" ADD COLUMN     "occurrenceDate" DATE,
ADD COLUMN     "recurrenceId" UUID;

-- CreateTable
CREATE TABLE "planner_recurrences" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "routineId" UUID,
    "type" "PlannerTaskType" NOT NULL DEFAULT 'WORKOUT',
    "title" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "weekdays" INTEGER[],
    "interval" INTEGER NOT NULL DEFAULT 1,
    "startDate" DATE NOT NULL,
    "endDate" DATE,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "planner_recurrences_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "planner_recurrences_userId_isActive_idx" ON "planner_recurrences"("userId", "isActive");

-- CreateIndex
CREATE INDEX "planner_recurrences_routineId_idx" ON "planner_recurrences"("routineId");

-- CreateIndex
CREATE INDEX "planner_tasks_recurrenceId_scheduledDate_idx" ON "planner_tasks"("recurrenceId", "scheduledDate");

-- CreateIndex
CREATE UNIQUE INDEX "planner_tasks_recurrenceId_occurrenceDate_key" ON "planner_tasks"("recurrenceId", "occurrenceDate");

-- AddForeignKey
ALTER TABLE "planner_tasks" ADD CONSTRAINT "planner_tasks_recurrenceId_fkey" FOREIGN KEY ("recurrenceId") REFERENCES "planner_recurrences"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_recurrences" ADD CONSTRAINT "planner_recurrences_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planner_recurrences" ADD CONSTRAINT "planner_recurrences_routineId_fkey" FOREIGN KEY ("routineId") REFERENCES "workout_routines"("id") ON DELETE SET NULL ON UPDATE CASCADE;
